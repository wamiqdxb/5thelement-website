# Transcodes extracted campaign videos into web loops + poster frames.
# Output: public/assets/reel/<name>.mp4 (H.264, muted, <=12s, 960w) + <name>.jpg poster
# Run: powershell -File scripts/transcode-videos.ps1

$ffmpeg = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Recurse -Filter "ffmpeg.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (-not $ffmpeg) { $ffmpeg = (Get-Command ffmpeg -ErrorAction Stop).Source }

$src = "assets-src\5th-element-creds-brand-activation-global\media"
$out = "public\assets\reel"
New-Item -ItemType Directory -Force $out | Out-Null

$clips = @(
    @{ name = "tumi";      file = "1c40632ec4.mp4"; dur = 12 },
    @{ name = "payoneer";  file = "48a6f1f321.mp4"; dur = 12 },
    @{ name = "g20";       file = "1102227aad.mp4"; dur = 12 },
    @{ name = "icc";       file = "54748e3b75.mp4"; dur = 12 },
    @{ name = "christmas"; file = "719c23a5f5.mp4"; dur = 12 },
    @{ name = "fiveguys";  file = "b2ea8573a6.mp4"; dur = 12 },
    @{ name = "talabat";   file = "c89a2e3085.mp4"; dur = 12 },
    @{ name = "sensodyne"; file = "9f243d6963.mp4"; dur = 12 },
    @{ name = "showreel";  file = "ee440c6b81.mp4"; dur = 14 }
)

foreach ($c in $clips) {
    $in = Join-Path $src $c.file
    $mp4 = Join-Path $out "$($c.name).mp4"
    $jpg = Join-Path $out "$($c.name).jpg"
    & $ffmpeg -y -loglevel error -i $in -t $c.dur -an `
        -vf "scale=960:-2:flags=lanczos" `
        -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart $mp4
    & $ffmpeg -y -loglevel error -ss 1 -i $mp4 -frames:v 1 -q:v 4 $jpg
    $size = [math]::Round((Get-Item $mp4).Length / 1MB, 1)
    Write-Output "$($c.name): $size MB"
}
