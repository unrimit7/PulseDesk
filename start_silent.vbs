' PulseDesk 백그라운드 시작 — 콘솔 창 없이 실행합니다.
' 종료하려면 stop.cmd 를 실행하세요.
Set objFSO   = CreateObject("Scripting.FileSystemObject")
Set objShell = CreateObject("WScript.Shell")

strDir = objFSO.GetParentFolderName(WScript.ScriptFullName)
strLog = objShell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\PulseDesk\startup.log"

' 0 = 창 완전 숨김, False = 비동기(기다리지 않음)
objShell.Run "cmd /c cd /d """ & strDir & """ && call start.cmd >> """ & strLog & """ 2>&1", 0, False
