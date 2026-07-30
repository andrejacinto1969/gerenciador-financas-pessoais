$desktop = [Environment]::GetFolderPath('Desktop')
$wsh = New-Object -ComObject WScript.Shell

# 1. Atalho na Área de Trabalho para o Executável Direto (dist/win-unpacked/FinancasApp.exe)
$scDesktop = $wsh.CreateShortcut("$desktop\FinancasApp.lnk")
$scDesktop.TargetPath = "$PSScriptRoot\dist\win-unpacked\FinancasApp.exe"
$scDesktop.WorkingDirectory = "$PSScriptRoot\dist\win-unpacked"
$scDesktop.Description = "Sistema Gerenciador de Finanças Pessoais"
$scDesktop.Save()

# 2. Atalho na pasta do projeto
$scLocal = $wsh.CreateShortcut("$PSScriptRoot\FinancasApp.lnk")
$scLocal.TargetPath = "$PSScriptRoot\dist\win-unpacked\FinancasApp.exe"
$scLocal.WorkingDirectory = "$PSScriptRoot\dist\win-unpacked"
$scLocal.Description = "Sistema Gerenciador de Finanças Pessoais"
$scLocal.Save()

Write-Host "✅ Atalhos para o FinancasApp criados na Área de Trabalho e na pasta do projeto!"
