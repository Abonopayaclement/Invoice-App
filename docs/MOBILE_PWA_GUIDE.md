# Offline PWA & Mobile Packaging Guide

**Invoice App** is built as a standalone Progressive Web App (PWA) so users can install it on phones and computers and use it completely offline without creating an account.

---

## 1. How Offline Support Works

Offline caching is configured in `vite.config.ts` via `vite-plugin-pwa` and Workbox:

- **App Shell Precaching**: All compiled JavaScript, CSS, HTML, icons, and fonts matching `**/*.{js,css,html,ico,png,svg,woff,woff2}` are precached automatically on first visit.
- **Google Fonts Runtime Caching**: Font stylesheets and `.woff2` files are cached with a `CacheFirst` policy (1-year TTL) so typography remains crisp offline.
- **Auto-Update Service Worker**: Registered in `src/main.tsx` via `registerSW({ immediate: true })` so updates download silently whenever the user reconnects.
- **Offline Network Banner**: `src/hooks/useOnlineStatus.ts` listens to browser `online`/`offline` events and displays a subtle `Offline mode` indicator in the top header when disconnected.

---

## 2. Installing on a Phone or Desktop (No App Store Needed)

### Android (Chrome / Edge / Brave)
1. Open the deployed **Invoice App** URL in Chrome.
2. Tap the **Install App** button in the top-right header (or tap Chrome's menu `⋮` -> **Install app** / **Add to Home screen**).
3. **Invoice App** appears on the home screen with its custom icon and launches full-screen offline like a native app.

### iPhone & iPad (Safari)
1. Open **Invoice App** in Safari.
2. Tap the **Share** button (square with upward arrow).
3. Scroll down and tap **Add to Home Screen** -> **Add**.

### Desktop (Chrome / Edge)
1. Click **Install App** in the top header or click the install icon in the browser address bar.

---

## 3. Packaging as an Android APK / Google Play Store App (TWA)

Because **Invoice App** already includes a complete Web App Manifest, Workbox service worker, and 192px / 512px / maskable icons, you can wrap the live HTTPS deployment into an official Android `.apk` (direct install) or `.aab` (Google Play Store upload) using a **Trusted Web Activity (TWA)**.

### Option A: PWABuilder (Easiest — No Android Studio Needed)
1. Deploy your built app (`npm run build`) to any HTTPS host.
2. Visit [https://www.pwabuilder.com](https://www.pwabuilder.com) and enter your live HTTPS URL.
3. Click **Package for Stores** -> **Android** -> **Generate Package**.
4. Download the generated bundle containing:
   - Signed `.aab` for Google Play Console
   - `.apk` for direct testing on Android phones
   - `assetlinks.json` (place at `public/.well-known/assetlinks.json` and redeploy so the browser address bar is hidden inside the Android app)

### Option B: Bubblewrap CLI (Google's Official TWA Tool)
```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://<your-live-domain>/manifest.webmanifest
bubblewrap build
```

This generates `app-release-signed.apk` and `app-release-bundle.aab` ready for local installation or Google Play Store publishing.

---

## 4. App Icons Included

All icons are generated from the centered Invoice App logo and live in `public/`:

| File | Dimensions | Purpose |
| --- | --- | --- |
| `public/favicon.png` | `64×64` | Browser tab icon |
| `public/apple-touch-icon.png` | `180×180` | iOS Home Screen icon |
| `public/pwa-192x192.png` | `192×192` | Standard Android / PWA icon |
| `public/pwa-512x512.png` | `512×512` | High-res splash screen & Play Store reference icon |
| `public/pwa-maskable-512x512.png` | `512×512` | Android adaptive maskable icon (with safe-zone padding) |
