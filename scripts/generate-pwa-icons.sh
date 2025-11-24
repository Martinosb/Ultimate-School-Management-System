#!/bin/bash

# PWA Icon Generator Script
# This script generates placeholder icons for PWA
# Replace with your actual school logo later

echo "Generating PWA icons..."

# Colors for different icons
BLUE="#3B82F6"
GREEN="#10B981"
PURPLE="#A855F7"

# Create icons directory if it doesn't exist
mkdir -p public/icons

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "ImageMagick is not installed. Please install it first:"
    echo "  Ubuntu/Debian: sudo apt-get install imagemagick"
    echo "  macOS: brew install imagemagick"
    exit 1
fi

# Generate main icons (square with school color)
for size in 72 96 128 144 152 192 384 512; do
    echo "Generating icon-${size}x${size}.png..."
    convert -size ${size}x${size} xc:"$BLUE" \
        -gravity center \
        -pointsize $((size/4)) \
        -fill white \
        -font Arial-Bold \
        -annotate +0+0 "S" \
        "public/icons/icon-${size}x${size}.png" 2>/dev/null || \
    echo "Note: icon-${size}x${size}.png needs to be created manually"
done

# Generate shortcut icons
echo "Generating shortcut icons..."
for type in admin teacher parent; do
    case $type in
        admin) COLOR=$BLUE ;;
        teacher) COLOR=$GREEN ;;
        parent) COLOR=$PURPLE ;;
    esac
    
    convert -size 192x192 xc:"$COLOR" \
        -gravity center \
        -pointsize 48 \
        -fill white \
        -font Arial-Bold \
        -annotate +0+0 "${type:0:1}" \
        "public/icons/${type}-icon.png" 2>/dev/null || \
    echo "Note: ${type}-icon.png needs to be created manually"
done

echo "Icon generation complete!"
echo "NOTE: These are placeholder icons. Replace with your actual school logo/icon."
echo "See public/icons/README.md for instructions."

