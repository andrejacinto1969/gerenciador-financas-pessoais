$WshShell = New-Object -comObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$PSScriptRoot\FinancasApp.lnk")
$Shortcut.TargetPath = "$PSScriptRoot\Iniciar-FinancasApp.bat"
$Shortcut.WorkingDirectory = "$PSScriptRoot"
$Shortcut.WindowStyle = 1
$Shortcut.Description = "Sistema Gerenciador de Finanças Pessoais"
$Shortcut.Save()
Write-Host "✅ Atalho FinancasApp.lnk criado com sucesso!"
