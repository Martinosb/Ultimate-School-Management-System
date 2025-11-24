# 📱 PWA Quick Reference Card

## 🚀 Deploy & Test

### Deploy to Production (HTTPS required for install icon)
```bash
# Vercel (Recommended)
npm install -g vercel
vercel --prod

# OR Netlify
npm install -g netlify-cli
netlify deploy --prod
```

### Test Locally with HTTPS
```bash
# Terminal 1
npm run build && npm start

# Terminal 2
ngrok http 3000
# Visit the HTTPS URL
```

---

## ✅ Where to Find Install Icon

### Desktop Browsers

**Chrome/Edge**
```
Address Bar → Right side → [+] Install Icon
```

**What to look for:**
- Small plus (+) or download icon
- Usually right of the star/bookmark icon
- Appears only on HTTPS sites

### Mobile Browsers

**Android Chrome**
```
1. Menu (⋮) → "Install app" or "Add to Home screen"
2. OR bottom banner: "Add to Home screen"
```

**iOS Safari**
```
Share button (box with arrow) → "Add to Home Screen"
```

---

## 🔍 Verify PWA is Working

### Chrome DevTools Check
```
1. F12 → Application tab
2. Manifest: ✅ Should show all icons
3. Service Workers: ✅ Should show "activated"
```

### Lighthouse Audit
```
1. F12 → Lighthouse tab
2. Select "Progressive Web App"
3. Click "Generate report"
4. Target Score: 90+
```

### Quick URL Tests
```
✅ https://yoursite.com/manifest.json
✅ https://yoursite.com/sw.js
✅ https://yoursite.com/icons/icon-192x192.png
✅ https://yoursite.com/icons/icon-512x512.png
```

---

## 🎯 Installation Criteria

Install icon appears when ALL are true:

- ✅ **HTTPS enabled** (required!)
- ✅ Valid manifest.json
- ✅ Service worker registered
- ✅ Icons exist (192x192, 512x512)
- ✅ App not already installed
- ✅ User hasn't dismissed prompt

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| No install icon | ✅ Check HTTPS<br>✅ Clear cache & reload<br>✅ Check console for errors |
| Service worker error | ✅ Rebuild: `npm run build`<br>✅ Check /sw.js is accessible |
| Icons not loading | ✅ Verify files exist in /public/icons/<br>✅ Check file permissions |
| Offline not working | ✅ Visit pages while online first<br>✅ Check SW is active in DevTools |

---

## 📁 Key Files Location

```
✅ /public/manifest.json         - App manifest
✅ /public/sw.js                 - Service worker (auto-generated)
✅ /public/icons/*.png           - PWA icons
✅ /public/register-sw.js        - SW registration
✅ /src/app/layout.tsx           - PWA meta tags
✅ /next.config.ts               - PWA configuration
```

---

## 🎨 Replace Icons

```bash
# Generate new icons with your logo
node scripts/generate-pwa-icons.js

# OR use online tool
# https://www.pwabuilder.com/imageGenerator

# Then rebuild
npm run build
```

---

## 📊 What Gets Cached

✅ **Static Assets:** CSS, JS, Fonts  
✅ **Images:** Including Next.js optimized  
✅ **Pages:** Recently visited pages  
✅ **Google Fonts:** For offline access  
✅ **API Data:** With network-first strategy  

---

## 🎉 Success Indicators

You'll know it's working when:

1. ✅ Install icon appears in address bar
2. ✅ Lighthouse PWA score is 90+
3. ✅ App can be installed on desktop/mobile
4. ✅ Works offline after initial visit
5. ✅ Launches in standalone mode (no browser UI)

---

## 📞 Testing on Real Devices

### Android
1. Deploy to HTTPS
2. Open in Chrome on Android
3. Look for "Add to Home screen" banner
4. Install and test

### iOS
1. Deploy to HTTPS
2. Open in Safari on iPhone/iPad
3. Share → "Add to Home Screen"
4. Install and test

---

## 💡 Pro Tips

- **Development:** Works on localhost (limited features)
- **Production:** REQUIRES HTTPS for full functionality
- **Cache:** Updates automatically on new builds
- **Shortcuts:** Long-press app icon on Android to see portals
- **Offline:** Cache populates on first visit

---

## 🔗 Important URLs

**After Deployment:**
- Main Site: `https://yourapp.com`
- Manifest: `https://yourapp.com/manifest.json`
- Service Worker: `https://yourapp.com/sw.js`
- Icons: `https://yourapp.com/icons/icon-512x512.png`

---

**🚀 Ready to Deploy!**

Deploy to any HTTPS platform (Vercel, Netlify, etc.) and the install icon will appear automatically in users' browsers!
