# Generates RevCheck's monochrome app icons from code (no external artwork).
# Mark: a tachometer arc with tick marks and a needle, white on black.
# Usage: powershell -File tools/brand/make-icons.ps1
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\..\assets\images' | Resolve-Path

function Draw-Mark([System.Drawing.Graphics]$g, [single]$cx, [single]$cy, [single]$r, [System.Drawing.Color]$color) {
  $g.SmoothingMode = 'AntiAlias'
  $w = [single]($r * 0.11)
  $pen = New-Object System.Drawing.Pen($color, $w)
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
  # 270-degree arc, open at the bottom.
  $g.DrawArc($pen, [single]($cx - $r), [single]($cy - $r), [single](2 * $r), [single](2 * $r), [single]135, [single]270)
  # Tick marks inside the arc.
  $tick = New-Object System.Drawing.Pen($color, [single]($w * 0.45))
  $tick.StartCap = 'Round'; $tick.EndCap = 'Round'
  for ($i = 0; $i -le 6; $i++) {
    $a = (135 + 45 * $i) * [Math]::PI / 180
    $r1 = $r * 0.74; $r2 = $r * 0.86
    $g.DrawLine($tick, [single]($cx + $r1 * [Math]::Cos($a)), [single]($cy + $r1 * [Math]::Sin($a)), [single]($cx + $r2 * [Math]::Cos($a)), [single]($cy + $r2 * [Math]::Sin($a)))
  }
  # Needle pointing up-right, with a hub.
  $na = -55 * [Math]::PI / 180
  $needle = New-Object System.Drawing.Pen($color, [single]($w * 0.8))
  $needle.StartCap = 'Round'; $needle.EndCap = 'Round'
  $g.DrawLine($needle, $cx, $cy, [single]($cx + $r * 0.66 * [Math]::Cos($na)), [single]($cy + $r * 0.66 * [Math]::Sin($na)))
  $hub = $r * 0.13
  $g.FillEllipse((New-Object System.Drawing.SolidBrush($color)), [single]($cx - $hub), [single]($cy - $hub), [single](2 * $hub), [single](2 * $hub))
}

function New-Icon([string]$name, [int]$size, [double]$scale, [bool]$opaque, [System.Drawing.Color]$fg) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  if ($opaque) { $g.Clear([System.Drawing.Color]::Black) } else { $g.Clear([System.Drawing.Color]::Transparent) }
  Draw-Mark $g ([single]($size / 2)) ([single]($size / 2)) ([single]($size * $scale / 2)) $fg
  if ($opaque) {
    # iOS rejects app icons that have an alpha channel, so save opaque icons as 24-bit RGB.
    $rgb = $bmp.Clone((New-Object System.Drawing.Rectangle(0, 0, $size, $size)), [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $rgb.Save((Join-Path $out $name), [System.Drawing.Imaging.ImageFormat]::Png)
    $rgb.Dispose()
  } else {
    $bmp.Save((Join-Path $out $name), [System.Drawing.Imaging.ImageFormat]::Png)
  }
  $g.Dispose(); $bmp.Dispose()
}

$white = [System.Drawing.Color]::White
New-Icon 'icon.png' 1024 0.56 $true $white                        # iOS / store icon
New-Icon 'android-icon-foreground.png' 512 0.42 $false $white     # inside the adaptive-icon safe zone
New-Icon 'android-icon-monochrome.png' 432 0.42 $false $white     # themed icons
New-Icon 'splash-icon.png' 400 0.9 $false $white                  # on a black splash
New-Icon 'favicon.png' 48 0.8 $true $white

$bg = New-Object System.Drawing.Bitmap(512, 512)
$g = [System.Drawing.Graphics]::FromImage($bg); $g.Clear([System.Drawing.Color]::Black); $g.Dispose()
$bg.Save((Join-Path $out 'android-icon-background.png'), [System.Drawing.Imaging.ImageFormat]::Png); $bg.Dispose()
'Icons written to ' + $out
