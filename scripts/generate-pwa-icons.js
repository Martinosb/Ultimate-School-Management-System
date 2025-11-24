#!/usr/bin/env node

/**
 * PWA Icon Generator
 * Generates placeholder icons for PWA using Node.js Canvas
 * Run: node scripts/generate-pwa-icons.js
 */

const fs = require('fs');
const path = require('path');

// Icon sizes to generate
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const iconDir = path.join(__dirname, '../public/icons');

// Create icons directory if it doesn't exist
if (!fs.existsSync(iconDir)) {
  fs.mkdirSync(iconDir, { recursive: true });
}

console.log('🎨 Generating PWA Icons...\n');

// Create SVG template for icons
function generateSVG(size, color = '#3B82F6', text = 'SRS') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
      <stop offset="100%" style="stop-color:#1E40AF;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.15}" fill="url(#grad)"/>
  <text 
    x="50%" 
    y="50%" 
    dominant-baseline="middle" 
    text-anchor="middle" 
    fill="white" 
    font-family="Arial, sans-serif" 
    font-weight="bold" 
    font-size="${size * 0.35}">
    ${text}
  </text>
  <circle cx="${size * 0.85}" cy="${size * 0.15}" r="${size * 0.05}" fill="white" opacity="0.3"/>
</svg>`;
}

// Try to use sharp for PNG conversion, fallback to SVG if not available
let useSharp = false;
try {
  const sharp = require('sharp');
  useSharp = true;
  console.log('✅ Using sharp for high-quality PNG generation\n');
} catch (e) {
  console.log('⚠️  Sharp not installed. Generating SVG files instead.');
  console.log('   For PNG files, install sharp: npm install sharp --save-dev\n');
}

// Generate icons
async function generateIcons() {
  for (const size of sizes) {
    const svg = generateSVG(size);
    
    if (useSharp) {
      const sharp = require('sharp');
      const filename = `icon-${size}x${size}.png`;
      const filepath = path.join(iconDir, filename);
      
      try {
        await sharp(Buffer.from(svg))
          .png()
          .toFile(filepath);
        console.log(`✅ Generated: ${filename}`);
      } catch (error) {
        console.error(`❌ Error generating ${filename}:`, error.message);
      }
    } else {
      // Fallback to SVG
      const filename = `icon-${size}x${size}.svg`;
      const filepath = path.join(iconDir, filename);
      fs.writeFileSync(filepath, svg);
      console.log(`✅ Generated: ${filename} (SVG)`);
    }
  }

  // Generate shortcut icons
  const shortcuts = [
    { name: 'admin', color: '#3B82F6', text: 'A' },
    { name: 'teacher', color: '#10B981', text: 'T' },
    { name: 'parent', color: '#8B5CF6', text: 'P' }
  ];

  console.log('\n🎯 Generating shortcut icons...\n');

  for (const shortcut of shortcuts) {
    const svg = generateSVG(192, shortcut.color, shortcut.text);
    
    if (useSharp) {
      const sharp = require('sharp');
      const filename = `${shortcut.name}-icon.png`;
      const filepath = path.join(iconDir, filename);
      
      try {
        await sharp(Buffer.from(svg))
          .png()
          .toFile(filepath);
        console.log(`✅ Generated: ${filename}`);
      } catch (error) {
        console.error(`❌ Error generating ${filename}:`, error.message);
      }
    } else {
      const filename = `${shortcut.name}-icon.svg`;
      const filepath = path.join(iconDir, filename);
      fs.writeFileSync(filepath, svg);
      console.log(`✅ Generated: ${filename} (SVG)`);
    }
  }

  console.log('\n✨ Icon generation complete!');
  
  if (!useSharp) {
    console.log('\n💡 Tip: Install sharp for PNG icons:');
    console.log('   npm install sharp --save-dev');
    console.log('\n⚠️  Note: SVG icons may not work on all platforms.');
    console.log('   Consider converting to PNG using an online tool.');
  }
}

// Run the generator
generateIcons().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
