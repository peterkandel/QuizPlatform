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
function Invoke-QuizInstaller([string]$label, [string]$file, [string[]]$arguments) {
    Write-Host "Starting $label"
    $process = Start-Process -FilePath $file -ArgumentList $arguments -PassThru -WindowStyle Hidden
    if (!$process.WaitForExit(120000)) {
        throw "$label timed out after 120 seconds"
    }
    Write-Host "$label exited with $($process.ExitCode)"
    return $process
}
function Install-QuizRelease {
    $proc = Invoke-QuizInstaller 'EXE setup' $exe @('/quiet','/desktop')
    if ($proc.ExitCode) { throw 'Installer failed' }
    if (!(Test-Path $menu) -or !(Test-Path $desktop)) { throw 'Missing shortcuts' }
    if ((Get-ItemProperty $key).DisplayVersion -ne (Get-Item $exe).VersionInfo.ProductVersion) { throw 'Version mismatch' }
}
Install-QuizRelease
$msi = (Resolve-Path 'dist/windows/QuizPlatform-Windows-Setup.msi').Path
function Invoke-QuizMsi([string]$action, [int]$expected=0) {
    $proc = Invoke-QuizInstaller "MSI $action (expected $expected)" 'msiexec.exe' "$action `"$msi`" /qn /norestart /L*v `"$pwd\dist\setup.log`""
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
$proc = Invoke-QuizInstaller 'EXE removal' $uninstaller '/quiet'
# Removal finishes in a temporary helper after the original executable exits.
for ($i=0; $i -lt 120; $i++) {
    if (!(Test-Path $key) -and !(Test-Path $menu) -and !(Test-Path $desktop) -and !(Test-Path (Join-Path $root 'Program'))) { break }
    Start-Sleep -Milliseconds 250
}
if ($proc.ExitCode -or (Test-Path $key) -or (Test-Path $menu) -or (Test-Path $desktop) -or (Test-Path (Join-Path $root 'Program'))) { throw 'Incomplete uninstall' }
if ((Get-Content $sentinel) -ne 'keep') { throw 'Lost user data' }
Invoke-QuizMsi '/i'
$marker = Join-Path $root 'Program\managed.version'
if (!(Test-Path $marker) -or !(Test-Path $menu)) { throw 'Missing MSI marker or shortcut' }
$blocked = Invoke-QuizInstaller 'EXE conflict check' $exe '/quiet'
if (!$blocked.ExitCode -or (Test-Path $key)) { throw 'EXE failed to detect MSI' }
node -e "require('./distribution/exercise')(process.argv[1],'--installed',()=>{})" (Join-Path $root 'Program\App')
if ($LASTEXITCODE) { throw 'MSI runtime failed' }
Invoke-QuizMsi '/fa'
Invoke-QuizMsi '/x'
if ((Test-Path $marker) -or (Test-Path $menu) -or (Get-Content $sentinel) -ne 'keep') { throw 'MSI removal failed' }
