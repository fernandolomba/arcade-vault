# Hook de Claude Code: reproduce references/claudecode-finished.mp3.
# -SkipIfRecent: no suena si ya sono en los ultimos 15 segundos.
param([switch]$SkipIfRecent)

$ErrorActionPreference = 'Stop'

$mp3 = Join-Path $PSScriptRoot '..\..\references\claudecode-finished.mp3'
$stamp = Join-Path $PSScriptRoot '.last-sound'

if (-not (Test-Path -LiteralPath $mp3)) {
    [Console]::Error.WriteLine("No se encuentra el audio: $mp3")
    exit 1
}
$mp3 = (Resolve-Path -LiteralPath $mp3).Path

if ($SkipIfRecent -and (Test-Path -LiteralPath $stamp)) {
    $age = (Get-Date) - (Get-Item -LiteralPath $stamp -Force).LastWriteTime
    if ($age.TotalSeconds -lt 15) { exit 0 }
}
Set-Content -LiteralPath $stamp -Value (Get-Date -Format o) -Encoding ascii

Add-Type -Namespace Win32 -Name Mci -MemberDefinition @'
[DllImport("winmm.dll", CharSet = CharSet.Unicode)]
public static extern int mciSendString(string command, System.Text.StringBuilder buffer, int bufferSize, System.IntPtr callback);
'@

function Invoke-Mci([string]$command) {
    $code = [Win32.Mci]::mciSendString($command, $null, 0, [IntPtr]::Zero)
    if ($code -ne 0) {
        [Console]::Error.WriteLine("Error MCI $code en: $command")
        exit 1
    }
}

$alias = "claudesound$PID"
Invoke-Mci "open `"$mp3`" type mpegvideo alias $alias"
Invoke-Mci "play $alias wait"
Invoke-Mci "close $alias"
