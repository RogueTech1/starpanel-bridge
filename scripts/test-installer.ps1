# CI-only installer lifecycle test. Never run against a user's workstation.
$ErrorActionPreference='Stop'
if($env:GITHUB_ACTIONS -ne 'true' -or $env:CI -ne 'true'){throw 'Installer lifecycle tests run only on disposable GitHub Actions runners'}
$taskRoot=Split-Path $PSScriptRoot -Parent
$taskPackage=Get-Content (Join-Path $taskRoot 'package.json') -Raw|ConvertFrom-Json
$taskVersion=$taskPackage.version
$taskInstaller=Join-Path $taskRoot "dist/StarPanel-Bridge-Setup-$taskVersion.exe"
$taskGuid=& node -e "const fs=require('fs'),yaml=require('js-yaml'),{UUID}=require('builder-util-runtime');const c=yaml.load(fs.readFileSync('electron-builder.yml','utf8'));console.log(UUID.v5(c.appId,UUID.parse('50e065bc-3134-11e6-9bab-38c9862bdaf3')));"
if($LASTEXITCODE -ne 0 -or $taskGuid -notmatch '^[a-f0-9-]{36}$'){throw 'Could not identify installer registry key'}
$taskRegistry='HKCU:\Software\'+$taskGuid
$taskInstall=$null
$taskProgramsRoot=[IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs'))+[IO.Path]::DirectorySeparatorChar
$taskStates=New-Object System.Collections.Generic.List[object]
$taskProfile=Join-Path $env:APPDATA 'StarCitizenHardwareBridge'
New-Item -ItemType Directory -Force -Path $taskProfile|Out-Null
$taskSettings=Join-Path $taskProfile 'settings.json'
'{"demo":true,"ports":[],"ciPreservationMarker":"synthetic-settings"}' | Set-Content $taskSettings
$taskHash=(Get-FileHash -LiteralPath $taskSettings).Hash
function Write-InstallerState([string]$phase){
 $registered=(Get-ItemProperty -LiteralPath $taskRegistry -Name InstallLocation -ErrorAction SilentlyContinue).InstallLocation
 $taskStates.Add(@{phase=$phase;registeredFolder=if($registered){Split-Path $registered -Leaf}else{$null};registryMatchesTarget=$registered -eq $script:taskInstall;payloadPresent=if($script:taskInstall){Test-Path -LiteralPath (Join-Path $script:taskInstall 'StarPanel Bridge.exe')}else{$false}})
 ConvertTo-Json -InputObject @($taskStates.ToArray()) -Depth 4|Set-Content (Join-Path $taskRoot 'validation/installer-diagnostics.json')
}
function Install-TestBuild {
 # Exercise the default one-click path users actually receive, not a custom /D layout.
 $taskProcess=Start-Process -FilePath $taskInstaller -ArgumentList '/S' -WindowStyle Hidden -Wait -PassThru
 if($taskProcess.ExitCode -ne 0){throw "Installer failed: $($taskProcess.ExitCode)"}
 $taskRegistered=(Get-ItemProperty -LiteralPath $taskRegistry -Name InstallLocation -ErrorAction Stop).InstallLocation
 $taskRegistered=[IO.Path]::GetFullPath($taskRegistered)
 # Electron Builder's one-click per-user folder uses package name, not display name.
 if(!$taskRegistered.StartsWith($taskProgramsRoot,[StringComparison]::OrdinalIgnoreCase) -or (Split-Path $taskRegistered -Leaf) -ne $taskPackage.name){throw 'Registered install target escaped the expected runner user-program folder'}
 if($script:taskInstall -and $script:taskInstall -ne $taskRegistered){throw 'Reinstall unexpectedly changed the install folder'}
 $script:taskInstall=$taskRegistered
 Write-InstallerState 'installed'
 if(!(Test-Path -LiteralPath (Join-Path $taskInstall 'StarPanel Bridge.exe'))){throw 'Installed entry point missing'}
 foreach($taskPayload in @('StarPanel Bridge.exe','resources/app.asar')){if((Get-FileHash -LiteralPath (Join-Path $taskInstall $taskPayload)).Hash -ne (Get-FileHash -LiteralPath (Join-Path $taskRoot ('dist/win-unpacked/'+$taskPayload))).Hash){throw 'Installed payload differs from the packaged candidate'}}
 if((Get-FileHash -LiteralPath $taskSettings).Hash -ne $taskHash){throw 'Installer changed user settings'}
}
Install-TestBuild
& (Join-Path $PSScriptRoot 'smoke-desktop.ps1') -Executable (Join-Path $taskInstall 'StarPanel Bridge.exe')
# A same-version reinstall checks preservation; this is not a cross-version upgrade test.
Install-TestBuild
$taskUninstaller=Join-Path $taskInstall 'Uninstall StarPanel Bridge.exe'
if(!(Test-Path -LiteralPath $taskUninstaller)){throw 'Uninstaller missing'}
# NSIS normally launches a temporary child: its parent exit is not uninstall success.
# Use the documented controlled-copy/_?= pattern so we wait for the real result.
$taskDriver=Join-Path $env:RUNNER_TEMP 'StarPanel-Uninstaller-Driver.exe'
Copy-Item -LiteralPath $taskUninstaller -Destination $taskDriver -Force
if((Get-FileHash -LiteralPath $taskDriver).Hash -ne (Get-FileHash -LiteralPath $taskUninstaller).Hash){throw 'Uninstaller copy differs'}
$taskRemaining=@(Get-Process -Name 'StarPanel Bridge' -ErrorAction SilentlyContinue|Where-Object {$_.Path -eq (Join-Path $taskInstall 'StarPanel Bridge.exe')}|Select-Object Id,ProcessName)
ConvertTo-Json -InputObject $taskRemaining|Set-Content (Join-Path $taskRoot 'validation/installer-processes.json')
$taskUninstall=Start-Process -FilePath $taskDriver -ArgumentList @('/S',('_?='+$taskInstall)) -WindowStyle Hidden -PassThru
if(!$taskUninstall.WaitForExit(120000)){throw 'Uninstaller timed out'}
if($taskUninstall.ExitCode -ne 0){throw "Uninstaller failed: $($taskUninstall.ExitCode)"}
Write-InstallerState 'uninstaller-returned'
$taskDeadline=(Get-Date).AddSeconds(30)
while((Test-Path -LiteralPath (Join-Path $taskInstall 'StarPanel Bridge.exe')) -and (Get-Date) -lt $taskDeadline){Start-Sleep -Milliseconds 250}
if(Test-Path -LiteralPath (Join-Path $taskInstall 'StarPanel Bridge.exe')){throw 'Installed executable remained after uninstall'}
if(Test-Path -LiteralPath $taskRegistry){throw 'Uninstall left its install-location registration'}
if((Get-FileHash -LiteralPath $taskSettings).Hash -ne $taskHash){throw 'Uninstall removed or changed preserved user settings'}
@{installedEntryPointSmoke=$true;defaultPerUserLocation=$true;installedPayloadMatchesPackage=$true;silentInstall=$true;sameVersionReinstall=$true;settingsPreserved=$true;silentUninstall=$true;crossVersionUpgradeTested=$false;customDirectoryValidated=$false;uninstallMode='controlled-temp-copy'}|ConvertTo-Json|Set-Content (Join-Path $taskRoot 'validation/installer-lifecycle.json')
Write-Host 'CI installer lifecycle passed.'
