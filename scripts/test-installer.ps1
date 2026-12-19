# CI-only installer lifecycle test. Never run against a user's workstation.
$ErrorActionPreference='Stop'
if($env:GITHUB_ACTIONS -ne 'true' -or $env:CI -ne 'true'){throw 'Installer lifecycle tests run only on disposable GitHub Actions runners'}
$taskRoot=Split-Path $PSScriptRoot -Parent
$taskVersion=(Get-Content (Join-Path $taskRoot 'package.json') -Raw|ConvertFrom-Json).version
$taskInstaller=Join-Path $taskRoot "dist/StarPanel-Bridge-Setup-$taskVersion.exe"
$taskInstall=Join-Path $env:RUNNER_TEMP 'StarPanel-Installer-Test'
$taskProfile=Join-Path $env:APPDATA 'StarCitizenHardwareBridge'
New-Item -ItemType Directory -Force -Path $taskProfile|Out-Null
$taskSettings=Join-Path $taskProfile 'settings.json'
'{"demo":true,"ports":[],"ciPreservationMarker":"synthetic-settings"}' | Set-Content $taskSettings
$taskHash=(Get-FileHash -LiteralPath $taskSettings).Hash
function Install-TestBuild {
 $taskProcess=Start-Process -FilePath $taskInstaller -ArgumentList @('/S',('/D='+$taskInstall)) -WindowStyle Hidden -Wait -PassThru
 if($taskProcess.ExitCode -ne 0){throw "Installer failed: $($taskProcess.ExitCode)"}
 if(!(Test-Path -LiteralPath (Join-Path $taskInstall 'StarPanel Bridge.exe'))){throw 'Installed entry point missing'}
 if((Get-FileHash -LiteralPath $taskSettings).Hash -ne $taskHash){throw 'Installer changed user settings'}
}
Install-TestBuild
& (Join-Path $PSScriptRoot 'smoke-desktop.ps1') -Executable (Join-Path $taskInstall 'StarPanel Bridge.exe')
# A same-version reinstall checks preservation; this is not a cross-version upgrade test.
Install-TestBuild
$taskUninstaller=Join-Path $taskInstall 'Uninstall StarPanel Bridge.exe'
if(!(Test-Path -LiteralPath $taskUninstaller)){throw 'Uninstaller missing'}
$taskUninstall=Start-Process -FilePath $taskUninstaller -ArgumentList '/S' -Wait -PassThru
if($taskUninstall.ExitCode -ne 0){throw 'Uninstaller failed'}
$taskDeadline=(Get-Date).AddSeconds(30)
while((Test-Path -LiteralPath (Join-Path $taskInstall 'StarPanel Bridge.exe')) -and (Get-Date) -lt $taskDeadline){Start-Sleep -Milliseconds 250}
if(Test-Path -LiteralPath (Join-Path $taskInstall 'StarPanel Bridge.exe')){throw 'Installed executable remained after uninstall'}
if((Get-FileHash -LiteralPath $taskSettings).Hash -ne $taskHash){throw 'Uninstall removed or changed preserved user settings'}
@{installedEntryPointSmoke=$true;silentInstall=$true;sameVersionReinstall=$true;settingsPreserved=$true;silentUninstall=$true;crossVersionUpgradeTested=$false}|ConvertTo-Json|Set-Content (Join-Path $taskRoot 'validation/installer-lifecycle.json')
Write-Host 'CI installer lifecycle passed.'
