# Run only in a disposable GitHub-hosted account. Never replace an existing installation.
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'QuizPlatform'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\QuizPlatform'
$menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'QuizPlatform.lnk'
$desktop = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'QuizPlatform.lnk'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or (Test-Path $root) -or (Test-Path $key) -or (Test-Path $menu) -or (Test-Path $desktop)) {
    throw 'Expected a clean hosted account'
}
$exe = (Resolve-Path 'dist/windows/QuizPlatform-Windows-Setup.exe').Path
function Install-QuizRelease {
    $proc = Start-Process -FilePath $exe -ArgumentList '/quiet','/desktop' -Wait -PassThru -WindowStyle Hidden
    if ($proc.ExitCode) { throw 'Installer failed' }
    if (!(Test-Path $menu) -or !(Test-Path $desktop)) { throw 'Missing shortcuts' }
    if ((Get-ItemProperty $key).DisplayVersion -ne (Get-Item $exe).VersionInfo.ProductVersion) { throw 'Version mismatch' }
}
Install-QuizRelease
$msi = (Resolve-Path 'dist/windows/QuizPlatform-Windows-Setup.msi').Path
function Invoke-QuizMsi([string]$action, [int]$expected=0) {
    $proc = Start-Process msiexec.exe -ArgumentList "$action `"$msi`" /qn /norestart /L*v `"$pwd\dist\setup.log`"" -WindowStyle Hidden -Wait -PassThru
    if ($proc.ExitCode -ne $expected) {
        Get-Content dist/setup.log | Select-String 'Return value 3' -Context 10,1
        throw "Unexpected exit $($proc.ExitCode) during $action"
    }
}
Invoke-QuizMsi '/i' 1603
$sentinel = Join-Path $root 'Data\test.txt'
New-Item -ItemType Directory (Join-Path $root 'Data') | Out-Null
Set-Content $sentinel 'keep'
Install-QuizRelease
$uninstaller = (Get-ItemProperty $key).UninstallString.Trim('"')
if ($uninstaller -ne (Join-Path $root 'Program\Uninstall.exe')) { throw 'Unexpected uninstaller' }
$proc = Start-Process -FilePath $uninstaller -ArgumentList '/quiet' -PassThru -Wait -WindowStyle Hidden
if ($proc.ExitCode -or (Test-Path $key) -or (Test-Path $menu) -or (Test-Path $desktop) -or (Test-Path (Join-Path $root 'Program'))) { throw 'Incomplete uninstall' }
if ((Get-Content $sentinel) -ne 'keep') { throw 'Lost user data' }
Invoke-QuizMsi '/i'
$marker = Join-Path $root 'Program\managed.version'
if (!(Test-Path $marker) -or !(Test-Path $menu)) { throw 'Missing MSI marker or shortcut' }
$blocked = Start-Process $exe -ArgumentList '/quiet' -Wait -PassThru -WindowStyle Hidden
if (!$blocked.ExitCode -or (Test-Path $key)) { throw 'EXE failed to detect MSI' }
node -e "require('./distribution/exercise')(process.argv[1],'--installed',()=>{})" (Join-Path $root 'Program\App')
if ($LASTEXITCODE) { throw 'MSI runtime failed' }
Invoke-QuizMsi '/fa'
Invoke-QuizMsi '/x'
if ((Test-Path $marker) -or (Test-Path $menu) -or (Get-Content $sentinel) -ne 'keep') { throw 'MSI removal failed' }
