# Invoice App — User Guide

This guide explains how every feature in **Invoice App** works in plain language.

---

## 1. The 3 Main Tabs

- **Create Invoice** — Where you type your customer's details, add items/services and prices, preview the finished invoice live, save it, or share it.
- **Tracker** — Shows how much money you have collected, how much is still waiting to be paid, and lets you filter invoices by status (`Draft`, `Sent`, `Overdue`, `Paid`).
- **Saved Invoices** — Your complete list of every invoice you have saved (drafts, sent, and paid), organized by **customer name** so you can search, reopen, duplicate, share, or delete anytime.

---

## 2. Understanding Invoice Statuses

Every invoice moves through simple stages so you always know where your money is:

| Status | What It Means | When to Use It |
| --- | --- | --- |
| **Draft** | A work-in-progress invoice that you have **not** sent to the customer yet. | When you are still typing items, waiting to confirm a price, or preparing it ahead of time. |
| **Sent** | You have shared/sent the invoice to the customer and are **waiting for payment**. | As soon as you send the invoice on WhatsApp, Bluetooth, email, or print it for the customer. |
| **Overdue** | An automatic alert shown on **Sent** invoices whose Due Date has already passed without being marked Paid. | Helps you spot customers you need to follow up with. (Only applies when Due Date is turned on.) |
| **Paid** | The customer has paid you in full. | Click **Mark Paid** in the Tracker (or select **Paid** in the editor) once you receive the money. |

---

## 3. Issue Date vs. Optional Due Date

- **Issue Date** — The date you created/issued the invoice (defaults to today).
- **Due Date (Optional)** — The deadline for when the customer should pay you.
  - Check **Include** if you want a payment deadline shown on the invoice (for example, `Net 15` means 15 days from today, `Due on receipt` means pay immediately).
  - Uncheck **Include** if you do **not** want a due date on the invoice. When unchecked, the due date and payment terms are hidden from the invoice preview, PDF, and PNG image, and the invoice will never be flagged as overdue.

---

## 4. Supported Currencies

Select any of the 5 supported currencies right inside the **Create Invoice** tab (or set your default in **Business Info**):

- **Ghana Cedi** (`GHS` — `GH₵`)
- **US Dollar** (`USD` — `$`)
- **Nigerian Naira** (`NGN` — `₦`)
- **Euro** (`EUR` — `€`)
- **British Pound** (`GBP` — `£`)

---

## 5. Saving & Sharing Invoices

Every invoice is automatically named after the **Customer Name** (for example, `Ama Mensah.pdf` or `Ama Mensah.png`) while keeping the invoice number (such as `INV-2026-004`) inside the document for your records.

Click **Share** from the editor, Tracker, or Saved Invoices tab to choose how you want to deliver the invoice:

1. **Share as Image (PNG)** — Opens your phone or computer's native share menu so you can pick **WhatsApp, Bluetooth, Facebook, Gmail, Nearby Share**, or any other installed app and choose the contact directly.
2. **Share as PDF** — Shares a crisp, print-ready PDF file through your device's native share menu.
3. **Save as Image (PNG)** — Downloads the invoice straight to your device's gallery/downloads folder.
4. **Save as PDF** — Downloads the PDF file directly to your device.
5. **Print** — Prints the clean invoice sheet without any buttons or menus.

> **Tip:** Sharing an invoice automatically saves your latest edits first so your **Saved Invoices** and **Tracker** stay up to date.

---

## 6. Business Info & Offline Backup

Click **Business Info** in the top bar to:

- Set your default business name, phone number, email, address, Tax ID, currency, tax rate, and payment instructions (for example, Mobile Money or bank transfer details) so new invoices fill themselves in automatically.
- Upload your own business logo to appear at the top of every invoice.
- **Export Backup (.json)** — Download a single backup file containing all your saved invoices and business settings.
- **Restore Backup (.json)** — Load a previously saved backup file if you switch phones or clear browser storage.
