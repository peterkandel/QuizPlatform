# Run only in a disposable GitHub-hosted account. Never replace an existing installation.
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'QuizPlatform'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\QuizPlatform'
$menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'QuizPlatform.lnk'
$desktop = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'QuizPlatform.lnk'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or (Test-Path $root) -or (Test-Path $key) -or (Test-Path $menu) -or (Test-Path $desktop)) {
    throw 'Expected a clean hosted account'
}
$exe = (Resolve-Path 'dist/release/QuizPlatform-Setup.exe').Path
function Install-QuizRelease {
    $proc = Start-Process -FilePath $exe -ArgumentList '/quiet','/desktop' -Wait -PassThru -WindowStyle Hidden
    if ($proc.ExitCode) { throw 'Installer failed' }
    if (!(Test-Path $menu) -or !(Test-Path $desktop)) { throw 'Missing shortcuts' }
    if ((Get-ItemProperty $key).DisplayVersion -ne (Get-Item $exe).VersionInfo.ProductVersion) { throw 'Version mismatch' }
}
Install-QuizRelease
$sentinel = Join-Path $root 'Data\test.txt'
New-Item -ItemType Directory (Join-Path $root 'Data') | Out-Null
Set-Content $sentinel 'keep'
Install-QuizRelease
$uninstaller = (Get-ItemProperty $key).UninstallString.Trim('"')
if ($uninstaller -ne (Join-Path $root 'Program\Uninstall.exe')) { throw 'Unexpected uninstaller' }
$proc = Start-Process -FilePath $uninstaller -ArgumentList '/quiet' -PassThru -Wait -WindowStyle Hidden
if ($proc.ExitCode -or (Test-Path $key) -or (Test-Path $menu) -or (Test-Path $desktop) -or (Test-Path (Join-Path $root 'Program'))) { throw 'Incomplete uninstall' }
if ((Get-Content $sentinel) -ne 'keep') { throw 'Lost user data' }
