# Builds the fast-cut agency montage + an HD tier for full-bleed placements.
#   public/assets/reel/montage.mp4   ~18s, 1.5s cuts from every campaign
#   public/assets/reel/<name>-xl.mp4 CRF 21 @ 1600w for full-viewport acts
# Run: powershell -File scripts/cut-montage.ps1

$ffmpeg = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Recurse -Filter "ffmpeg.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (-not $ffmpeg) { $ffmpeg = (Get-Command ffmpeg -ErrorAction Stop).Source }

$src = "assets-src\5th-element-creds-brand-activation-global\media"
$out = "public\assets\reel"
$tmp = "$env:TEMP\5e-montage"
New-Item -ItemType Directory -Force $out, $tmp | Out-Null

# clip, in-point (skip slates), for the montage
$cuts = @(
    @{ f = "1c40632ec4.mp4"; ss = 2 },   # TUMI
    @{ f = "48a6f1f321.mp4"; ss = 3 },   # Payoneer forum
    @{ f = "1102227aad.mp4"; ss = 2 },   # G-20
    @{ f = "54748e3b75.mp4"; ss = 1 },   # ICC
    @{ f = "719c23a5f5.mp4"; ss = 1 },   # Dubai Harbour build
    @{ f = "b2ea8573a6.mp4"; ss = 1 },   # Five Guys DXB
    @{ f = "c89a2e3085.mp4"; ss = 1 },   # Talabat
    @{ f = "9f243d6963.mp4"; ss = 1 },   # Sensodyne
    @{ f = "ee440c6b81.mp4"; ss = 1 },   # showreel
    @{ f = "d26439915b.mp4"; ss = 2 },   # ICC alt
    @{ f = "ce94762ce5.mp4"; ss = 2 },   # ICC alt
    @{ f = "3a5cfd96ea.mp4"; ss = 2 }    # ICC alt
)

$list = "$tmp\list.txt"
Remove-Item $list -ErrorAction SilentlyContinue
$i = 0
foreach ($c in $cuts) {
    $i++
    $seg = "$tmp\seg$i.mp4"
    & $ffmpeg -y -loglevel error -ss $c.ss -i (Join-Path $src $c.f) -t 1.5 -an `
        -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fps=30" `
        -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p $seg
    if (Test-Path $seg) { Add-Content $list "file '$seg'" }
}
& $ffmpeg -y -loglevel error -f concat -safe 0 -i $list -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart "$out\montage.mp4"
& $ffmpeg -y -loglevel error -ss 1 -i "$out\montage.mp4" -frames:v 1 -q:v 3 "$out\montage.jpg"
"montage: {0:n1} MB" -f ((Get-Item "$out\montage.mp4").Length / 1MB)

# HD tier for full-bleed acts
$xl = @{ "tumi" = "1c40632ec4.mp4"; "g20" = "1102227aad.mp4"; "icc" = "54748e3b75.mp4"; "fiveguys" = "b2ea8573a6.mp4"; "christmas" = "719c23a5f5.mp4"; "talabat" = "c89a2e3085.mp4" }
foreach ($n in $xl.Keys) {
    & $ffmpeg -y -loglevel error -i (Join-Path $src $xl[$n]) -t 14 -an `
        -vf "scale=1600:-2:flags=lanczos" -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -movflags +faststart "$out\$n-xl.mp4"
    & $ffmpeg -y -loglevel error -ss 1 -i "$out\$n-xl.mp4" -frames:v 1 -q:v 2 "$out\$n-xl.jpg"
    "{0}-xl: {1:n1} MB" -f $n, ((Get-Item "$out\$n-xl.mp4").Length / 1MB)
}
Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
