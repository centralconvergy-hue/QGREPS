$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$env:USERPROFILE\Desktop\Convergy Rep Center.lnk")
$Shortcut.TargetPath = "$env:USERPROFILE\.gemini\antigravity\scratch\convergy-reps\start.bat"
$Shortcut.WorkingDirectory = "$env:USERPROFILE\.gemini\antigravity\scratch\convergy-reps"
$Shortcut.Description = "Convergy Rep Command Center"
$Shortcut.WindowStyle = 7
$Shortcut.Save()
Write-Host "Atalho criado no Desktop: Convergy Rep Center"
