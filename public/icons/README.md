# PWA Icons Directory

This directory contains icons for the Progressive Web App (PWA).

## Required Icons

The following icons are required for the PWA manifest:

- `icon-72x72.png` (72x72 pixels)
- `icon-96x96.png` (96x96 pixels)
- `icon-128x128.png` (128x128 pixels)
- `icon-144x144.png` (144x144 pixels)
- `icon-152x152.png` (152x152 pixels)
- `icon-192x192.png` (192x192 pixels)
- `icon-384x384.png` (384x384 pixels)
- `icon-512x512.png` (512x512 pixels)

## Shortcut Icons

The following icons are for app shortcuts:

- `admin-icon.png` (192x192 pixels) - Blue theme
- `teacher-icon.png` (192x192 pixels) - Green theme
- `parent-icon.png` (192x192 pixels) - Purple/Pink theme

## How to Generate Icons

### Option 1: Use PWA Asset Generator (Recommended)
1. Visit https://www.pwabuilder.com/imageGenerator
2. Upload your school logo or icon (preferably 512x512 or larger)
3. Download the generated icons
4. Place them in this directory

### Option 2: Use ImageMagick
```bash
# If you have a source image (logo.png)
for size in 72 96 128 144 152 192 384 512; do
  convert logo.png -resize ${size}x${size} icon-${size}x${size}.png
done
```

### Option 3: Create Manually
- Use any image editor (GIMP, Photoshop, Figma, etc.)
- Create square icons with the required dimensions
- Ensure they work well in both light and dark backgrounds
- Use maskable icons for better compatibility

## Icon Requirements

- **Format**: PNG with transparency
- **Shape**: Square (1:1 aspect ratio)
- **Background**: Transparent or solid color
- **Quality**: High resolution for clarity
- **Design**: Should be recognizable at small sizes

## Placeholder Icons

For development/testing purposes, you can create simple colored squares:

```bash
# Create a simple blue square icon (example)
# Replace with your actual school logo/icon
```

## Notes

- The main icon should represent your school
- Shortcut icons can have different colors (admin=blue, teacher=green, parent=purple)
- Icons should work in both light and dark modes
- Test icons on actual devices to ensure clarity

