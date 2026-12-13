# KRONOS MONITOR - recebe comandos por stdin e move o mouse no Windows
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Name U -Namespace K -MemberDefinition @'
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
[DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, int data, System.UIntPtr extra);
[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint f, System.UIntPtr extra);
'@
[void][K.U]::SetProcessDPIAware()
$screens = [System.Windows.Forms.Screen]::AllScreens
$list = @($screens | ForEach-Object { @{ w = $_.Bounds.Width; h = $_.Bounds.Height; primary = $_.Primary } })
[Console]::Out.WriteLine((ConvertTo-Json -Compress -InputObject $list))
$flags = @{ down = 2; up = 4; rdown = 8; rup = 16; wheel = 2048 }
$keys = @{ enter = [byte[]]@(13); backspace = [byte[]]@(8); tab = [byte[]]@(9); esc = [byte[]]@(27); left = [byte[]]@(37); up = [byte[]]@(38); right = [byte[]]@(39); down = [byte[]]@(40)
  win = [byte[]]@(91); alttab = [byte[]]@(18,9); copy = [byte[]]@(17,67); paste = [byte[]]@(17,86); undo = [byte[]]@(17,90); showdesktop = [byte[]]@(91,68); taskview = [byte[]]@(91,9)
  volup = [byte[]]@(175); voldown = [byte[]]@(174); mute = [byte[]]@(173); play = [byte[]]@(179) }
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $p = $line.Split(' ')
  if ($p[0] -eq 'key') { if ($keys.ContainsKey($p[2])) { $k = $keys[$p[2]]; foreach ($c in $k) { [K.U]::keybd_event($c, 0, 0, [UIntPtr]::Zero) }; [array]::Reverse(($r = [byte[]]$k.Clone())); foreach ($c in $r) { [K.U]::keybd_event($c, 0, 2, [UIntPtr]::Zero) } }; continue }
  if ($p[0] -eq 'text') { $t = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p[2])); [System.Windows.Forms.SendKeys]::SendWait(($t -replace '([+^%~(){}\[\]])', '{$1}')); continue }
  $b = $screens[[int]$p[1]].Bounds
  if ($p[0] -ne 'wheel') { [void][K.U]::SetCursorPos($b.X + [int]([double]::Parse($p[2], [cultureinfo]::InvariantCulture) * ($b.Width - 1)), $b.Y + [int]([double]::Parse($p[3], [cultureinfo]::InvariantCulture) * ($b.Height - 1))) }
  if ($flags.ContainsKey($p[0])) { [K.U]::mouse_event($flags[$p[0]], 0, 0, $(if ($p[0] -eq 'wheel') { [int]$p[2] } else { 0 }), [UIntPtr]::Zero) }
}
