@echo off
echo PulseDesk를 종료합니다...
wmic process where "name='python.exe' and commandline like '%%run_local%%'" call terminate >nul 2>&1
wmic process where "name='pythonw.exe' and commandline like '%%run_local%%'" call terminate >nul 2>&1
echo 완료.
