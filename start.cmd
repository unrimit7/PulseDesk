@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "NoDefaultCurrentDirectoryInExePath=1"
title PulseDesk
pushd "%~dp0" || goto folder_error

if not exist "run_local.py" goto incomplete
if not exist "requirements.txt" goto incomplete
if not exist "dist\index.html" goto incomplete
if not exist "dist\assets\" goto incomplete
set "CHECK_PY=import sys, sysconfig; raise SystemExit(not (sys.version_info[:2] in ((3,11),(3,12)) and sysconfig.get_platform() == 'win-amd64'))"
set "VENV=.venv\Scripts\python.exe"
if exist "%VENV%" goto check_venv

rem Verify the architecture as well as the version. The PATH fallback works without py.exe.
set "BOOT=py -3.12-64"
%BOOT% -I -c "%CHECK_PY%" >nul 2>&1
if not errorlevel 1 goto make_venv
set "BOOT=py -3.11-64"
%BOOT% -I -c "%CHECK_PY%" >nul 2>&1
if not errorlevel 1 goto make_venv
set "BOOT=python.exe"
%BOOT% -I -c "%CHECK_PY%" >nul 2>&1
if errorlevel 1 goto no_python

:make_venv
echo [PulseDesk] Preparing the Python environment...
%BOOT% -I -m venv ".venv"
if errorlevel 1 goto venv_error

:check_venv
"%VENV%" -I -c "%CHECK_PY%" >nul 2>&1
if errorlevel 1 goto venv_error
set "REQ_KEY=import hashlib; from pathlib import Path; key = hashlib.sha256(Path('requirements.txt').read_bytes()).digest(); stamp = Path('.venv/.pulsedesk-requirements')"
"%VENV%" -I -c "%REQ_KEY%; raise SystemExit(not (stamp.is_file() and stamp.read_bytes() == key))" >nul 2>&1
if not errorlevel 1 goto run_app
echo [PulseDesk] Installing dependencies. The first setup needs internet access.
"%VENV%" -I -m pip install --disable-pip-version-check --no-input --only-binary=:all: -r "requirements.txt"
if errorlevel 1 goto pip_error
"%VENV%" -I -m pip check
if errorlevel 1 goto pip_error
"%VENV%" -I -c "%REQ_KEY%; stamp.write_bytes(key)"
if errorlevel 1 goto venv_error

:run_app
"%VENV%" -E -s -X utf8 -u "run_local.py"
if errorlevel 1 goto app_error
popd
exit /b 0

:no_python
echo [PulseDesk] Install Python 3.11 or 3.12 for Windows x64 from python.org.
echo Enable the Python launcher or the Add Python to PATH option, then reopen start.cmd.
goto error
:incomplete
echo [PulseDesk] The source package is incomplete. Extract all files, including dist, before starting.
goto error
:venv_error
echo [PulseDesk] Could not prepare the environment. Use a writable local folder and a supported Python.
echo If Python or the folder was moved, rename this folder's .venv and retry.
goto error
:pip_error
echo [PulseDesk] Dependency installation failed. Check internet access and the output above, then retry.
goto error
:app_error
echo [PulseDesk] The app stopped with an error. Check the message above and README.md.
:error
popd
pause
exit /b 1
:folder_error
echo [PulseDesk] Cannot open the package folder. Extract it to a writable local folder first.
pause
exit /b 1
