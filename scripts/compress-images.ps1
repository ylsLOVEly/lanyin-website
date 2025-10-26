# Image compression script for Windows PowerShell
# Requires ImageMagick (magick) and cwebp (from libwebp) on PATH.
# Usage: In repository root, run: .\scripts\compress-images.ps1

$srcDir = "images"
$backupDir = "images_backup"

Write-Host "Compressing images in $srcDir ..."

if (-not (Test-Path $srcDir)) {
    Write-Error "Directory $srcDir not found. Run this script from the project root where images/ exists."
    exit 1
}

# Create backup if not exists
if (-not (Test-Path $backupDir)) {
    Write-Host "Creating backup directory $backupDir"
    New-Item -ItemType Directory -Path $backupDir | Out-Null
    Get-ChildItem -Path $srcDir -File | ForEach-Object { Copy-Item $_.FullName -Destination $backupDir }
}

# Process PNG and JPG/JPEG
Get-ChildItem -Path $srcDir -Include *.png,*.jpg,*.jpeg -File -Recurse | ForEach-Object {
    $file = $_.FullName
    $name = $_.BaseName
    $ext = $_.Extension.ToLower()
    $outWebP = Join-Path -Path $srcDir -ChildPath "$name.webp"

    Write-Host "Processing $file ..."

    # Resize max width to 1600 if larger and recompress original
    magick "$file" -strip -resize 1600x -quality 85 "$file"

    # Create a WebP version (lossy) - good browser support
    & cwebp -q 80 "$file" -o "$outWebP" | Out-Null

    Write-Host " -> Recompressed and created $outWebP"
}

Write-Host "Done. Backups are in $backupDir. Review images and test site."