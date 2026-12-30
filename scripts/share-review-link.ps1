# Restarts the review-portal public link after a reboot.
# Right-click this file -> "Run with PowerShell" (or use share-review-link.bat).
#
# 1. starts the production server (if not already running) with env from .env.local
# 2. opens a Cloudflare quick tunnel and prints the public URL to share
#
# Note: the trycloudflare.com URL is different every time the tunnel restarts —
# re-send the new link to the team. The link only works while this PC is on.

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$standalone = Join-Path $projectRoot ".next\standalone"
$cloudflared = Join-Path $env:LOCALAPPDATA "cloudflared\cloudflared.exe"
$tunnelLog = Join-Path $env:TEMP "5e-review-tunnel.log"

if (-not (Test-Path (Join-Path $standalone "server.js"))) {
    Write-Host "No production build found. Run 'npm run build' in $projectRoot first." -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $cloudflared)) {
    Write-Host "cloudflared.exe not found at $cloudflared" -ForegroundColor Red
    Write-Host "Download it from https://github.com/cloudflare/cloudflared/releases (cloudflared-windows-amd64.exe) and save it there."
    exit 1
}

# load .env.local into this process so the server inherits it
$envFile = Join-Path $projectRoot ".env.local"
if (Test-Path $envFile) {
    Get-Content $envFile | Where-Object { $_ -match "^\s*[^#].*=" } | ForEach-Object {
        $name, $value = $_ -split "=", 2
        [Environment]::SetEnvironmentVariable($name.Trim(), $value.Trim(), "Process")
    }
}

# start the site server only if port 3000 is free
$listening = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($null -eq $listening) {
    Write-Host "Starting website server..." -ForegroundColor Cyan
    Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $standalone -WindowStyle Hidden
    Start-Sleep -Seconds 4
} else {
    Write-Host "Website server already running on port 3000." -ForegroundColor Green
}

# start the tunnel and wait for its public URL
Write-Host "Opening public tunnel..." -ForegroundColor Cyan
if (Test-Path $tunnelLog) { Remove-Item $tunnelLog -Force -Confirm:$false }
Start-Process -FilePath $cloudflared -ArgumentList "tunnel", "--url", "http://localhost:3000" `
    -WindowStyle Hidden -RedirectStandardError $tunnelLog

$url = $null
foreach ($i in 1..30) {
    Start-Sleep -Seconds 1
    if (Test-Path $tunnelLog) {
        $m = Select-String -Path $tunnelLog -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" | Select-Object -First 1
        if ($m) { $url = $m.Matches[0].Value; break }
    }
}

if ($null -eq $url) {
    Write-Host "Tunnel did not report a URL after 30s - check $tunnelLog" -ForegroundColor Red
    exit 1
}

$share = "$url/review"
try { Set-Clipboard -Value $share } catch {}
Write-Host ""
Write-Host "==============================================================" -ForegroundColor Green
Write-Host "  Share this link with the team (already copied to clipboard):" -ForegroundColor Green
Write-Host "  $share" -ForegroundColor Yellow
Write-Host "==============================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Just paste (Ctrl+V) into WhatsApp/email and send."
Write-Host "Keep this PC on while the team is reviewing."
Write-Host "Press Enter to close this window (the link stays up)."
try { Read-Host | Out-Null } catch {}
