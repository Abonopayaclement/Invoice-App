# Invoice App

**Offline-first invoice generator, PDF & image exporter, and payment tracker — no account required.**

<p align="left">
  <img src="public/pwa-192x192.png" alt="Invoice App Logo" width="88" height="88" />
</p>

Invoice App is a fast, zero-account Progressive Web App (PWA) built for freelancers, designers, contractors, and small businesses. Open the app, enter your customer's details and line items, preview a live print-ready invoice, share it as an image or PDF through WhatsApp, Bluetooth, email, or any app on your device, and track every invoice from **Draft** to **Sent** to **Paid**—even completely offline.

---

## Key Features

- **100% Offline-First & Zero Account Required** — Works without an internet connection or sign-up. All invoices, business defaults, and uploaded studio logos stay stored privately on your device.
- **Installable Mobile & Desktop App (PWA)** — Install directly to your Android, iOS, Windows, or macOS home screen with offline caching powered by Workbox.
- **Clean 3-Tab Layout** — No hidden menus:
  - **Create Invoice** — Split-screen invoice editor with a live print-ready preview.
  - **Tracker** — Payment summary metrics and filtering by All, Draft, Sent, Overdue, and Paid.
  - **Saved Invoices** — Searchable archive of all drafts, sent invoices, and paid records.
- **Customer-Name-First Organization** — Every saved record, exported PDF (`Ama Mensah.pdf`), and exported image (`Ama Mensah.png`) is named after the customer while retaining the sequential invoice number (`INV-YYYY-001`) as reference metadata.
- **Focused Multi-Currency Support** — Built-in formatting for:
  - **GHS** — Ghana Cedi (`GH₵`)
  - **USD** — US Dollar (`$`)
  - **NGN** — Nigerian Naira (`₦`)
  - **EUR** — Euro (`€`)
  - **GBP** — British Pound (`£`)
- **Optional Due Date** — Toggle the Due Date on or off per invoice depending on whether you want to specify a payment deadline.
- **Native Share, PDF, Image & Print Export**:
  - **Share as Image (PNG)** or **Share as PDF** using the device's native share sheet (WhatsApp, Bluetooth, Facebook, Gmail, Nearby Share, etc.).
  - **Save as Image (PNG)** — High-DPI Canvas 2D renderer with full currency symbol support (`GH₵`, `₦`, `$`, `€`, `£`).
  - **Save as PDF** — Offline vector PDF generation via `jsPDF`.
  - **Print** — Dedicated `@media print` stylesheet isolating the clean invoice sheet.
- **3 Print-Ready Invoice Templates** — Switch between `Swiss`, `Editorial`, and `Mono` styles live.
- **Offline JSON Backup & Restore** — Export all invoices and business defaults as a `.json` backup file and restore anytime on a new device.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Offline PWA | `vite-plugin-pwa` (Workbox service worker + Web App Manifest) |
| PDF Export | `jsPDF` (client-side vector PDF) |
| Image Export | Native HTML5 Canvas 2D high-DPI renderer |
| Persistence | Browser `localStorage` + offline JSON export/import |

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (20+ recommended)
- **npm** (or `bun`)

### Install Dependencies

```bash
npm install
```

### Run Development Server

Starts Vite on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Type-Check & Lint

```bash
npm run lint
```

### Production Build

Generates the optimized static bundle, service worker, and web app manifest in `dist/`:

```bash
npm run build
```

### Preview Production Build Locally

```bash
npm run preview
```

---

## Project Structure

```text
.
├── docs/
│   ├── ARCHITECTURE.md           # Technical architecture, data model & export engines
│   ├── MOBILE_PWA_GUIDE.md       # Offline PWA install & Android APK / Play Store guide
│   └── USER_GUIDE.md             # Plain-English guide to statuses, due dates & sharing
├── public/
│   ├── apple-touch-icon.png      # iOS home screen icon (180x180)
│   ├── favicon.png               # Browser tab icon (64x64)
│   ├── pwa-192x192.png           # Standard PWA icon (192x192)
│   ├── pwa-512x512.png           # High-res PWA / splash icon (512x512)
│   └── pwa-maskable-512x512.png  # Android adaptive maskable icon (512x512)
├── src/
│   ├── assets/images/
│   │   └── invoice-app-logo.png  # Centered header logo asset
│   ├── components/
│   │   ├── BusinessProfileModal.tsx  # Business defaults, studio logo & JSON backup/restore
│   │   ├── ErrorBoundary.tsx         # Runtime fallback guard
│   │   ├── InvoiceEditor.tsx         # Invoice form + live preview split layout
│   │   ├── InvoicePreview.tsx        # Live print-ready invoice document (3 templates)
│   │   ├── InvoiceTracker.tsx        # Status metrics & payment tracker
│   │   ├── PWAInstallButton.tsx      # Native install trigger & iOS/Android install guide
│   │   ├── SavedInvoicesView.tsx     # Searchable saved invoices archive
│   │   └── ShareInvoiceModal.tsx     # Native Share (Image/PDF), Download & Print modal
│   ├── hooks/
│   │   ├── useOnlineStatus.ts        # Live online/offline network detection
│   │   └── usePWAInstall.ts          # beforeinstallprompt & standalone mode detection
│   ├── lib/
│   │   ├── imageExport.ts            # High-DPI Canvas 2D PNG generator
│   │   └── pdfExport.ts              # Offline vector PDF generator (jsPDF)
│   ├── types/
│   │   └── invoice.ts                # Data types, currency formatting & totals math
│   ├── App.tsx                       # App shell, 3-tab navigation & localStorage sync
│   ├── index.css                     # Tailwind CSS v4 entry & @media print rules
│   └── main.tsx                      # React root mount + Service Worker registration
├── index.html                        # HTML entry point, meta tags & Google Fonts
├── vite.config.ts                    # Vite + VitePWA manifest & Workbox configuration
├── tsconfig.json                     # TypeScript compiler configuration
├── package.json                      # Scripts and dependencies
├── CHANGELOG.md                      # Release history
└── README.md                         # This file
```

---

## Documentation

- **[User Guide](docs/USER_GUIDE.md)** — Plain-English explanation of Draft, Sent, Overdue, and Paid statuses, optional Due Dates, currencies, sharing via WhatsApp/Bluetooth, and backups.
- **[Architecture & Data Model](docs/ARCHITECTURE.md)** — Deep dive into components, `localStorage` keys, totals math, and offline PDF/PNG rendering engines.
- **[Mobile PWA & Android Packaging Guide](docs/MOBILE_PWA_GUIDE.md)** — How offline caching works, installing on Android/iOS, and packaging as an Android `.apk` / `.aab` for Google Play Store.
- **[Changelog](CHANGELOG.md)** — Version history and notable updates.
