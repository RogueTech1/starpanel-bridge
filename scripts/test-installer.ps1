# CI-only installer lifecycle test. Never run against a user's workstation.
$ErrorActionPreference='Stop'
if($env:GITHUB_ACTIONS -ne 'true' -or $env:CI -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows'){throw 'Installer lifecycle tests require a GitHub-hosted Windows runner'}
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
if((Test-Path -LiteralPath $taskProfile) -or (Test-Path -LiteralPath $taskRegistry)){throw 'Expected an unused runner profile'}
$taskSettings=Join-Path $taskProfile 'settings.json'
$taskDesigns=Join-Path $taskProfile 'panels.json'
function Assert-PreservedProfile {
 if((Get-FileHash -LiteralPath $taskSettings).Hash -ne $taskHash){throw 'Changed or missing settings'}
 if((Get-FileHash -LiteralPath $taskDesigns).Hash -ne $taskDesignHash){throw 'Changed or missing panel designs'}
}
function Write-InstallerState([string]$phase){
 $registered=(Get-ItemProperty -LiteralPath $taskRegistry -Name InstallLocation -ErrorAction SilentlyContinue).InstallLocation
 $taskStates.Add(@{phase=$phase;registeredFolder=if($registered){Split-Path $registered -Leaf}else{$null};registryMatchesTarget=$registered -eq $script:taskInstall;payloadPresent=if($script:taskInstall){Test-Path -LiteralPath (Join-Path $script:taskInstall 'StarPanel Bridge.exe')}else{$false}})
 ConvertTo-Json -InputObject @($taskStates.ToArray()) -Depth 4|Set-Content (Join-Path $taskRoot 'validation/installer-diagnostics.json')
}
function Install-TestBuild([string]$installerPath,[string]$expectedVersion,[switch]$Baseline) {
 # Exercise the default one-click path users actually receive, not a custom /D layout.
 $taskProcess=Start-Process -FilePath $installerPath -ArgumentList '/S' -WindowStyle Hidden -Wait -PassThru
 if($taskProcess.ExitCode -ne 0){throw "Installer failed: $($taskProcess.ExitCode)"}
 $taskRegistered=(Get-ItemProperty -LiteralPath $taskRegistry -Name InstallLocation -ErrorAction Stop).InstallLocation
 $taskRegistered=[IO.Path]::GetFullPath($taskRegistered)
 # Electron Builder's one-click per-user folder uses package name, not display name.
 if(!$taskRegistered.StartsWith($taskProgramsRoot,[StringComparison]::OrdinalIgnoreCase) -or (Split-Path $taskRegistered -Leaf) -ne $taskPackage.name){throw 'Registered install target escaped the expected runner user-program folder'}
 if($script:taskInstall -and $script:taskInstall -ne $taskRegistered){throw 'Reinstall unexpectedly changed the install folder'}
 $script:taskInstall=$taskRegistered
 Write-InstallerState "installed-$expectedVersion"
 $entry=Join-Path $taskInstall 'StarPanel Bridge.exe'
 $actual=(Get-Item -LiteralPath $entry).VersionInfo.ProductVersion
 # Windows PE metadata may add a fourth zero revision to the package version.
 if($actual -notin @($expectedVersion,"$expectedVersion.0")){throw "Expected installed product $expectedVersion, got $actual"}
 if($Baseline){return}
 if(!(Test-Path -LiteralPath (Join-Path $taskInstall 'StarPanel Bridge.exe'))){throw 'Installed entry point missing'}
 foreach($taskPayload in @('StarPanel Bridge.exe','resources/app.asar')){if((Get-FileHash -LiteralPath (Join-Path $taskInstall $taskPayload)).Hash -ne (Get-FileHash -LiteralPath (Join-Path $taskRoot ('dist/win-unpacked/'+$taskPayload))).Hash){throw 'Installed payload differs from the packaged candidate'}}
 Assert-PreservedProfile
}
# Pin the published starting point independently of the release metadata.
$baselineHash='2887ed0101c541ff931b1fd9068e9d07d72a23c6871d4c8d4e3748c49b9ac777'
$baselineFile=Join-Path $env:RUNNER_TEMP 'StarPanel-Bridge-Setup-0.17.0.exe'
Invoke-WebRequest -Uri 'https://github.com/RogueTech1/starpanel-bridge/releases/download/v0.17.0/StarPanel-Bridge-Setup-0.17.0.exe' -OutFile $baselineFile -MaximumRetryCount 2 -TimeoutSec 180
if((Get-FileHash -LiteralPath $baselineFile -Algorithm SHA256).Hash -ne $baselineHash){throw 'Published installer digest mismatch'}
Install-TestBuild $baselineFile '0.17.0' -Baseline
& (Join-Path $PSScriptRoot 'smoke-desktop.ps1') -Executable (Join-Path $taskInstall 'StarPanel Bridge.exe')

# Smoke uses its own profile. Exercise NSIS preservation separately in the normal user directory.
New-Item -ItemType Directory -Path $taskProfile -Force|Out-Null
'{"demo":true,"ports":[],"ciPreservationMarker":"synthetic-settings"}' | Set-Content $taskSettings
$design=(Get-Content (Join-Path $taskRoot 'examples/esp32-flight-display.starpanel.json') -Raw|ConvertFrom-Json).panel
if(!$design.id){throw 'Missing synthetic panel'}
ConvertTo-Json -InputObject @($design) -Depth 32|Set-Content $taskDesigns
$taskHash=(Get-FileHash -LiteralPath $taskSettings).Hash
$taskDesignHash=(Get-FileHash -LiteralPath $taskDesigns).Hash
Install-TestBuild $taskInstaller $taskVersion
foreach($guide in @('SECURITY.md','docs/QUICKSTART.md')){
 $text=Get-Content -Raw -LiteralPath (Join-Path $taskInstall "resources/$guide")
 if($text -notmatch 'diagnostic only' -or $text -notmatch 'Radar ping requires one explicit player press' -or $text -notmatch 'no input emulation'){throw "Outdated installed guide $guide"}
}
& (Join-Path $PSScriptRoot 'smoke-desktop.ps1') -Executable (Join-Path $taskInstall 'StarPanel Bridge.exe')
$smokeReport=Get-Content (Join-Path $taskRoot 'validation/packaged/desktop-smoke.json') -Raw|ConvertFrom-Json
if($smokeReport.updaterUiVersion -ne $taskVersion){throw 'Missing installed updater UI evidence'}
Assert-PreservedProfile
Install-TestBuild $taskInstaller $taskVersion
# Check the actual interactive installer path. Silent Setup intentionally skips relaunch.
# The seeded profile selects Simulator, and the runner has no user hardware or game.
$entry=Join-Path $taskInstall 'StarPanel Bridge.exe'
$interactive=Start-Process -FilePath $taskInstaller -WindowStyle Hidden -PassThru
$deadline=(Get-Date).AddSeconds(120)
do {
 Start-Sleep -Milliseconds 500
 $opened=@(Get-Process -Name 'StarPanel Bridge' -ErrorAction SilentlyContinue | Where-Object {
   $_.Path -eq $entry -and $_.MainWindowHandle -ne 0 -and $_.StartTime -ge $interactive.StartTime
 })
} while(!$opened.Count -and (Get-Date) -lt $deadline)
if($opened.Count -ne 1){throw 'Interactive Setup did not reopen the installed window'}
if(!$interactive.WaitForExit(30000) -or $interactive.ExitCode -ne 0){throw 'Interactive Setup failed'}
$opened[0].Refresh()
if($opened[0].HasExited){throw 'Relaunched window closed unexpectedly'}
# End only the newly launched test instance on this disposable runner.
$opened[0].Kill($true)
$opened[0].WaitForExit()
$saved=Get-Content $taskSettings -Raw|ConvertFrom-Json
if(!$saved.demo -or $saved.ciPreservationMarker -ne 'synthetic-settings'){throw 'Lost simulator settings after launch'}
# First normal startup adds random pairing keys. Keep them private and check the new hash on uninstall.
$taskHash=(Get-FileHash -LiteralPath $taskSettings).Hash
Assert-PreservedProfile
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
Assert-PreservedProfile
@{
 installedEntryPointSmoke=$true;defaultPerUserLocation=$true;installedPayloadMatchesPackage=$true
 silentInstall=$true;sameVersionReinstall=$true;settingsPreserved=$true;silentUninstall=$true
 crossVersionUpgradeTested=$true;upgradeFrom='0.17.0';upgradeTo=$taskVersion;baselineSha256=$baselineHash
 baselineLaunch=$true;designsPreserved=$true;offlineGuidesChecked=$true;updaterUiSmoke=$true
 interactiveRelaunch=$true;customDirectoryValidated=$false;uninstallMode='controlled-temp-copy'
}|ConvertTo-Json|Set-Content (Join-Path $taskRoot 'validation/installer-lifecycle.json')
Write-Host 'CI installer lifecycle passed.'
