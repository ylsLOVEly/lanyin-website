Image compression instructions

This project includes large original images. To compress them locally (recommended) follow these steps:

Requirements:
- ImageMagick (magick) on PATH
- libwebp's cwebp on PATH

Quick steps (PowerShell):

1. Open PowerShell in the project root (where images/ folder is).
2. Run the provided script:
   .\scripts\compress-images.ps1

What the script does:
- Backs up the current images/ to images_backup/
- For each PNG/JPEG it:
  - Resizes to max width 1600px if larger
  - Recompresses with quality 85
  - Generates a WebP version (quality 80)

Notes:
- Adjust resize and quality values in the script if you want smaller sizes (e.g., resize to 1200, quality 75).
- After running, replace <img> with <picture> and srcset to take advantage of WebP versions (I can help change HTML accordingly once you run the script and confirm files exist).
