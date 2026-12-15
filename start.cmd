@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "NoDefaultCurrentDirectoryInExePath=1"
title PulseDesk
pushd "%~dp0" || goto folder_error

if not exist "run_local.py" goto incomplete
if not exist "requirements.txt" goto incomplete
if not exist "dist\index.html" goto incomplete
if not exist "dist\assets\" goto incomplete

rem --- 중복 실행 방지: 기존 인스턴스가 있으면 조용히 종료 ---
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name='python.exe' OR name='pythonw.exe'\" | Where-Object CommandLine -like '*run_local*' | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1
powershell -NoProfile -Command "Get-Process PulseDesk -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue" >nul 2>&1

set "CHECK_PY=import sys, sysconfig; raise SystemExit(not (sys.version_info[:2] >= (3,11) and sysconfig.get_platform() == 'win-amd64'))"
set "VENV=.venv\Scripts\python.exe"
if exist "%VENV%" goto check_venv

rem --- Python 탐색 (python.exe 우선, py 런처는 후순위) ---
rem python.exe: 가장 흔한 설치 방식, py 런처의 콘솔 출력 없음
python.exe -I -c "%CHECK_PY%" >nul 2>&1
if not errorlevel 1 (set "BOOT=python.exe" & goto make_venv)

rem py 런처: 새 런처(Windows App Installer)가 오류를 콘솔에 직접 출력하는 경우
rem          임시 파일로 흡수하여 화면에 나타나지 않게 함
py -3.12-64 -I -c "%CHECK_PY%" >".pulsedesk-pycheck" 2>&1
if not errorlevel 1 (set "BOOT=py -3.12-64" & del /f /q ".pulsedesk-pycheck" 2>nul & goto make_venv)
del /f /q ".pulsedesk-pycheck" 2>nul

py -3.11-64 -I -c "%CHECK_PY%" >".pulsedesk-pycheck" 2>&1
if not errorlevel 1 (set "BOOT=py -3.11-64" & del /f /q ".pulsedesk-pycheck" 2>nul & goto make_venv)
del /f /q ".pulsedesk-pycheck" 2>nul

py -I -c "%CHECK_PY%" >".pulsedesk-pycheck" 2>&1
if not errorlevel 1 (set "BOOT=py" & del /f /q ".pulsedesk-pycheck" 2>nul & goto make_venv)
del /f /q ".pulsedesk-pycheck" 2>nul

goto no_python

:make_venv
echo [PulseDesk] Python 환경을 준비합니다 (%BOOT%)...
%BOOT% -I -m venv ".venv"
if errorlevel 1 goto venv_error

:check_venv
"%VENV%" -I -c "%CHECK_PY%" >nul 2>&1
if errorlevel 1 goto venv_error
set "REQ_KEY=import hashlib; from pathlib import Path; key = hashlib.sha256(Path('requirements.txt').read_bytes()).digest(); stamp = Path('.venv/.pulsedesk-requirements')"
"%VENV%" -I -c "%REQ_KEY%; raise SystemExit(not (stamp.is_file() and stamp.read_bytes() == key))" >nul 2>&1
if not errorlevel 1 goto run_app
echo [PulseDesk] 필요한 패키지를 설치합니다. 최초 1회 인터넷이 필요합니다...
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

rem ============================================================
:no_python
echo.
echo ============================================================
echo   PulseDesk - Python 설치 필요
echo ============================================================
echo.
echo   Python 3.11 또는 3.12 (Windows x64) 가 설치되어 있지 않습니다.
echo.
echo   [방법 1] 새 py 런처로 자동 설치 (py.exe 있는 경우):
echo     py install 3.12-64
echo.
echo   [방법 2] winget으로 자동 설치 (Windows 10/11):
echo     winget install Python.Python.3.12
echo.
echo   [방법 3] python.org 에서 직접 다운로드:
echo     https://www.python.org/downloads/windows/
echo     * 설치 시 "Add python.exe to PATH" 를 반드시 체크하세요.
echo.
echo ============================================================
echo.
set /p TRY_INSTALL=  지금 자동으로 설치할까요? (Y = 예 / N = 취소):
if /i "%TRY_INSTALL%"=="Y" goto auto_install
goto error

:auto_install
echo.
echo [PulseDesk] Python 3.12 설치를 시도합니다. 1~2분 소요됩니다...
echo.

rem 새 py 런처의 install 명령 먼저 시도
py install 3.12-64 >nul 2>&1
if not errorlevel 1 goto install_ok

rem winget 시도
winget install --id Python.Python.3.12 --architecture x64 --source winget --silent --accept-package-agreements --accept-source-agreements
if not errorlevel 1 goto install_ok

echo.
echo [PulseDesk] 자동 설치에 실패했습니다.
echo   위의 방법 3 (python.org) 으로 직접 설치 후 start.cmd 를 다시 실행하세요.
goto error

:install_ok
echo.
echo [PulseDesk] Python 설치 완료. PulseDesk를 다시 시작합니다...
popd
start "" "%~f0"
exit /b 0

rem ============================================================
:incomplete
echo [PulseDesk] 소스 패키지가 불완전합니다. dist 폴더를 포함해 전체를 다시 압축 해제하세요.
goto error
:venv_error
echo [PulseDesk] Python 환경 준비에 실패했습니다. 쓰기 가능한 로컬 폴더를 사용하고 있는지 확인하세요.
echo             폴더나 Python을 이동했다면 .venv 폴더를 삭제하고 다시 시도하세요.
goto error
:pip_error
echo [PulseDesk] 패키지 설치에 실패했습니다. 인터넷 연결을 확인하고 위 메시지를 확인하세요.
goto error
:app_error
echo [PulseDesk] 앱이 오류로 종료됐습니다. 위 메시지와 README.md 를 확인하세요.
:error
popd
pause
exit /b 1
:folder_error
echo [PulseDesk] 폴더를 열 수 없습니다. 쓰기 가능한 로컬 폴더에 압축을 해제하세요.
pause
exit /b 1
