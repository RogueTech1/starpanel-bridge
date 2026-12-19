param([string]$Executable, [int]$TimeoutSeconds=120)
$ErrorActionPreference='Stop'
$taskRoot=Split-Path $PSScriptRoot -Parent
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
if(!$Executable){$Executable=Join-Path $taskRoot 'node_modules/electron/dist/electron.exe';$taskArguments=@((Join-Path $taskRoot 'desktop/main.cjs'),'--smoke-test')}
else{$Executable=(Resolve-Path -LiteralPath $Executable).Path;$taskArguments=@('--smoke-test')}
if(!(Test-Path -LiteralPath $Executable)){throw 'Electron runtime missing. Run npm run runtime:prepare first.'}
$taskProcess=Start-Process -FilePath $Executable -ArgumentList ($taskArguments | ForEach-Object {'"'+$_+'"'}) -WindowStyle Hidden -PassThru
if(!$taskProcess.WaitForExit($TimeoutSeconds*1000)){$taskProcess.Kill();throw 'Desktop smoke timed out'}
if($taskProcess.ExitCode -ne 0){throw "Desktop smoke failed: $($taskProcess.ExitCode)"}
$taskPackaged=$taskArguments.Count -eq 1
$taskReport=if($taskPackaged){Join-Path $env:APPDATA 'StarCitizenHardwareBridge-Smoke/validation/desktop-smoke.json'}else{Join-Path $taskRoot 'validation/desktop-smoke.json'}
$taskResult=Get-Content -LiteralPath $taskReport -Raw|ConvertFrom-Json
if($taskResult.errors.Count -gt 0 -or $taskResult.packaged -ne $taskPackaged){throw 'Desktop smoke report did not validate'}
if($taskPackaged){$taskOutput=Join-Path $taskRoot 'validation/packaged';New-Item -ItemType Directory -Force -Path $taskOutput|Out-Null;Copy-Item -Path (Join-Path (Split-Path $taskReport) '*') -Destination $taskOutput -Force}
Write-Host 'Desktop smoke passed.'
