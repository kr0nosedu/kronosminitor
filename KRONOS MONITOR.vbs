' abre o servidor escondido e a janela do KRONOS MONITOR (sem barra de navegador)
Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
sh.Run "cmd /c node server.js", 0, False
WScript.Sleep 1200
sh.Run "cmd /c start msedge --app=http://localhost:8090/pc", 0, False
