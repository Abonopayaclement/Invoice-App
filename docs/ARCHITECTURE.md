# Invoice App — Technical Architecture

This document describes the application architecture, state persistence, calculation logic, and offline export engines powering **Invoice App**.

---

## 1. High-Level Architecture

Invoice App is a **client-side, offline-first Single Page Application (SPA)** built with React 19, TypeScript, Vite 8, and Tailwind CSS v4. It requires no backend server or user authentication at runtime—every operation (state updates, totals math, PDF rendering, PNG canvas rendering, and JSON backups) executes locally on the user's device.

```text
main.tsx
 ├── Registers Service Worker via virtual:pwa-register (registerSW({ immediate: true }))
 └── Renders <ErrorBoundary> -> <App />
       ├── Top Header (App Logo, Offline Badge, Business Info, PWAInstallButton)
       ├── Navigation Tabs (Desktop bar below header + Fixed Mobile bottom bar)
       │    ├── Tab 1: <InvoiceEditor />  ──> Split pane with live <InvoicePreview />
       │    ├── Tab 2: <InvoiceTracker /> ──> Revenue KPIs + status filtering
       │    └── Tab 3: <SavedInvoicesView /> ──> Customer-name-first archive
       └── Modals
            ├── <ShareInvoiceModal />     ──> Web Share API + imageExport + pdfExport + window.print
            └── <BusinessProfileModal />  ──> Defaults + Studio Logo + JSON Backup/Restore
```

---

## 2. State & Local Persistence

All application state lives in `src/App.tsx` and synchronizes automatically to `window.localStorage`:

| Storage Key | Purpose |
| --- | --- |
| `ledgerline_offline_invoices_v2` | Array of `InvoiceRecord` objects sorted by `updatedAtMs` descending |
| `ledgerline_offline_profile_v2` | `BusinessProfile` default sender details, currency, tax, and notes |
| `ledgerline_studio_logo_v1` | Optional user-uploaded business logo stored as a base64 Data URL (max 1.5 MB) |

### Startup Initialization
On initial mount, `App.tsx` computes initial state inside a single `useState(() => ...)` initializer so that starter sample invoices (created only on a fresh device with no saved data) share identical IDs between `invoices` and `activeInvoice`.

---

## 3. Core Data Model (`src/types/invoice.ts`)

### `InvoiceRecord`
Key fields:
- **Identifiers & Metadata**: `id`, `invoiceNumber`, `status` (`'draft' | 'sent' | 'paid'`), `currency` (`'GHS' | 'USD' | 'NGN' | 'EUR' | 'GBP'`), `template` (`'swiss' | 'editorial' | 'mono'`)
- **Dates**: `issueDate` (`YYYY-MM-DD`), `includeDueDate` (`boolean`), `dueDate` (`YYYY-MM-DD`), `paymentTerms`, `paidAt`
- **Sender & Customer**: `from*` fields and `client*` fields (`clientName`, `clientCompany`, `clientEmail`, `clientPhone`, `clientAddress`)
- **Pricing & Totals**: `items: LineItem[]`, `discountType` (`'percent' | 'fixed'`), `discountValue`, `taxLabel`, `taxRate`, `subtotal`, `discountAmount`, `taxAmount`, `total`, `itemCount`

### Totals Formula (`calculateInvoiceTotals`)
1. `subtotal = roundMoney(sum(max(0, quantity) * max(0, rate)))`
2. `discountAmount`:
   - If `discountType === 'percent'`: `subtotal * (clamp(discountValue, 0, 100) / 100)`
   - If `discountType === 'fixed'`: `min(subtotal, max(0, discountValue))`
3. `taxableAmount = max(0, subtotal - discountAmount)`
4. `taxAmount = roundMoney(taxableAmount * (clamp(taxRate, 0, 100) / 100))`
5. `total = roundMoney(taxableAmount + taxAmount)`

### Customer-Name-First Naming
- `getInvoiceDisplayName(invoice)` resolves `clientName` -> `clientCompany` -> `'Untitled Customer'`.
- `getInvoiceFileName(invoice, extension)` sanitizes filesystem-unsafe characters (`<>:"/\|?*` and control characters) and returns `{Customer Name}.{extension}` (e.g., `Ama Mensah.pdf` or `Ama Mensah.png`).

---

## 4. Offline Export Engines

### Vector PDF Export (`src/lib/pdfExport.ts`)
- Built directly with `jsPDF` (`A4`, `pt` units) for crisp vector text and tiny file sizes offline.
- Supports all 3 visual templates (`swiss`, `editorial`, `mono`), optional studio logo embedding, multi-page line-item pagination, and conditional omission of Due Date / Terms when `includeDueDate === false`.
- **Currency Glyph Compatibility**: Because standard PDF Type1 fonts (`Helvetica`, `Times`, `Courier`) do not include Unicode `₵` or `₦` glyphs, `formatCurrencyForPdf()` intentionally outputs clean ASCII prefixes (`GHS `, `NGN `, `EUR `, `GBP `, `$`) while the web UI and PNG export use full Unicode (`GH₵`, `₦`, `€`, `£`, `$`).

### High-DPI Image Export (`src/lib/imageExport.ts`)
- Built directly on the native **HTML5 Canvas 2D API** (`1240 × 1754` crisp A4-proportioned bitmap).
- Avoids `html2canvas`, which fails to parse Tailwind CSS v4 `oklch()` color functions.
- Renders full Unicode currency symbols (`GH₵`, `₦`, `$`, `€`, `£`), wrapped multi-line descriptions, notes, studio logo, and all 3 template themes completely offline.
- Exposes both `exportInvoiceToPngBlob()` (for native Web Share API file sharing) and `exportInvoiceToPng()` (for direct file download).

### Native Device Sharing (`src/components/ShareInvoiceModal.tsx`)
- Uses `navigator.share({ files: [file], title, text })` with `navigator.canShare({ files: [file] })` feature detection.
- On supported mobile and desktop browsers, this launches the OS share sheet containing WhatsApp, Bluetooth, Nearby Share, Facebook, email clients, and any other installed target app.
- Automatically falls back to downloading the generated PNG or PDF file if the host browser does not support Web Share Level 2 file sharing.
