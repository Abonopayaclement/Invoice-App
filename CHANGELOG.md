# Changelog

All notable changes to **Invoice App** are documented in this file.

## [1.0.0] - 2026-12-15

### Added
- **Offline-First Progressive Web App (PWA)**: Configured `vite-plugin-pwa` with Workbox precaching, font caching, standalone mobile display mode, offline indicator, and an in-app install button with Android/iOS guidance.
- **Zero-Account On-Device Storage**: Automatic persistence in `localStorage` for invoices, business defaults, and custom business logos, plus offline JSON backup and restore.
- **3-Tab Navigation**:
  - **Create Invoice**: Split-screen invoice builder with live print-ready preview, 3 templates (`Swiss`, `Editorial`, `Mono`), line items, percentage/fixed discounts, and tax calculations.
  - **Tracker**: Revenue and status metrics with filters for All, Draft, Sent, Overdue, and Paid invoices.
  - **Saved Invoices**: Searchable archive of all drafts, sent, and paid invoices with edit, duplicate, share, download, and delete actions.
- **Customer-Name-First Filing**: Saved list entries, downloaded PDFs, and exported PNG images automatically use the customer's name (e.g., `Ama Mensah.pdf`, `Ama Mensah.png`) while keeping the invoice number visible as reference.
- **Native Share & Dual Export Engines**:
  - **Share as Image (PNG)** and **Share as PDF** using the device Web Share API so WhatsApp, Bluetooth, Facebook, email, and other installed apps appear natively.
  - **Save as Image (PNG)** via pure HTML5 Canvas 2D rendering.
  - **Save as PDF** via offline vector `jsPDF` generation.
- **Focused Currency Support**: Ghana Cedi (`GHS` / `GH₵`), US Dollar (`USD` / `$`), Nigerian Naira (`NGN` / `₦`), Euro (`EUR` / `€`), and British Pound (`GBP` / `£`).
- **Optional Due Date**: Checkbox toggle to include or omit the due date and payment terms on any invoice, reflected across the live preview, PDF export, PNG image export, and overdue tracker.
- **Custom Branding & Icons**: Custom mint-to-aqua invoice icon with dollar sign (`$`) and checkmark (`✓`) applied to the header, browser favicon, Apple touch icon, and PWA home-screen/maskable icons.
- **Project Documentation**: Added `README.md`, `CHANGELOG.md`, `docs/USER_GUIDE.md`, `docs/ARCHITECTURE.md`, and `docs/MOBILE_PWA_GUIDE.md`.
