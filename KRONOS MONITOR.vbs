' abre o servidor escondido e a janela do KRONOS MONITOR (sem barra de navegador)
Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
sh.Run "cmd /c node server.js", 0, False
WScript.Sleep 1200
nav = "msedge"
On Error Resume Next
If sh.RegRead("HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe\") <> "" Then nav = "chrome"
If sh.RegRead("HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe\") <> "" Then nav = "chrome"
On Error GoTo 0
sh.Run "cmd /c start " & nav & " --app=http://localhost:8090/pc", 0, False
