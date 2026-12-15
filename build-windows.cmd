@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "NoDefaultCurrentDirectoryInExePath=1"
pushd "%~dp0" || goto folder_error
if not exist "PulseDesk.spec" goto incomplete
if not exist "dist\index.html" goto incomplete
if not exist "dist\assets\" goto incomplete

set "CHECK_PY=import sys, sysconfig; raise SystemExit(not (sys.version_info[:2] == (3,12) and sysconfig.get_platform() == 'win-amd64'))"
set "BOOT=py -3.12-64"
%BOOT% -I -c "%CHECK_PY%" >nul 2>&1
if not errorlevel 1 goto setup
set "BOOT=python.exe"
%BOOT% -I -c "%CHECK_PY%" >nul 2>&1
if errorlevel 1 goto no_python

:setup
set "OUT=build\windows"
set "VENV=%OUT%\venv\Scripts\python.exe"
set "LOCK=%OUT%\requirements.lock.txt"
set "PYINSTALLER_CONFIG_DIR=%CD%\%OUT%\cache"
set "PYTHONPATH="
set "PYTHONHOME="
set "PYTHONHASHSEED=0"
set "SOURCE_DATE_EPOCH=1735689600"
echo [PulseDesk] Preparing a clean Windows x64 build environment...
%BOOT% -I -m venv --clear "%OUT%\venv"
if errorlevel 1 goto build_error
if exist "%LOCK%" goto use_lock
"%VENV%" -I -m pip install --disable-pip-version-check --no-input --only-binary=:all: -r "requirements.txt" "PyInstaller==6.16.0"
if errorlevel 1 goto build_error
"%VENV%" -I -m pip freeze --all > "%LOCK%.tmp"
if errorlevel 1 goto build_error
move /y "%LOCK%.tmp" "%LOCK%" >nul
if errorlevel 1 goto build_error
goto package

:use_lock
echo [PulseDesk] Reusing the exact package versions in %LOCK%.
"%VENV%" -I -m pip install --disable-pip-version-check --no-input --only-binary=:all: -r "requirements.txt" -r "%LOCK%" "PyInstaller==6.16.0"
if errorlevel 1 goto build_error

:package
"%VENV%" -I -m pip check
if errorlevel 1 goto build_error
"%VENV%" -s -X utf8 -m PyInstaller --clean --noconfirm --distpath "%OUT%\dist" --workpath "%OUT%\work" "PulseDesk.spec"
if errorlevel 1 goto build_error
if not exist "%OUT%\dist\PulseDesk\PulseDesk.exe" goto build_error
copy /y "README.md" "%OUT%\dist\PulseDesk\README.md" >nul
if errorlevel 1 goto build_error
echo [PulseDesk] Build candidate: %OUT%\dist\PulseDesk
echo Keep PulseDesk.exe and _internal together. Verify the final ZIP on Windows before publishing it.
popd
exit /b 0

:incomplete
echo [PulseDesk] Missing build inputs. Use the complete source package with a frontend built for the root URL.
goto fail
:no_python
echo [PulseDesk] A Windows x64 installation of Python 3.12 is required for the executable build.
goto fail
:build_error
echo [PulseDesk] Windows build failed. Do not distribute previous output as this build.
:fail
popd
pause
exit /b 1
:folder_error
echo [PulseDesk] Cannot open the project folder.
pause
exit /b 1
