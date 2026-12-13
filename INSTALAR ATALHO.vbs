Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
Set lnk = sh.CreateShortcut(sh.SpecialFolders("Desktop") & "\KRONOS MONITOR.lnk")
lnk.TargetPath = "wscript.exe"
lnk.Arguments = """" & dir & "\KRONOS MONITOR.vbs"""
lnk.WorkingDirectory = dir
lnk.IconLocation = dir & "\icon.ico"
lnk.Save
MsgBox "Atalho KRONOS MONITOR criado na area de trabalho."
