# Security Specification — Ledgerline Freelance Invoice Studio

## 1. Data Invariants

1. **Strict Ownership & PII Isolation**: Business profiles (`/users/{userId}/profile/{profileId}`), invoices (`/users/{userId}/invoices/{invoiceId}`), and line items (`/users/{userId}/invoices/{invoiceId}/items/{itemId}`) contain private client and billing PII (emails, street addresses, tax IDs). Only the authenticated, email-verified user whose `request.auth.uid == userId` and `resource.data.ownerId == request.auth.uid` may read, list, create, update, or delete their own records.
2. **Master Gate Relational Sync**: An `InvoiceItem` cannot exist without a valid parent `Invoice` document at `/users/{userId}/invoices/{invoiceId}` owned by `request.auth.uid`. Reads, updates, and deletes verify the parent via `get()`; atomic batch creates verify the parent via `getAfter()`.
3. **Terminal State Locking**: Once an invoice reaches `status == 'paid'`, it is finalized. Neither the invoice document nor its child line items can be mutated after payment (users may still view, export PDF, duplicate into a new draft, or delete).
4. **Temporal & Identity Immutability**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on every write. `ownerId` and `invoiceId` are immutable after creation.
5. **Path & Payload Hardening**: Every document ID path variable is guarded by `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). Every string enforces explicit `.size()` caps synced with `firebase-blueprint.json`. Strict key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly()` on update) eliminate shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Malicious Payload / Operation | Expected Result |
| :- | :------------ | :---------- | :---------------------------- | :-------------- |
| 1 | **Identity Spoofing on Create** | `/users/alice/invoices/inv_1` | Signed in as `alice`, payload sets `ownerId: "bob"` | `PERMISSION_DENIED` |
| 2 | **Cross-Tenant PII Read** | `/users/alice/invoices/inv_1` | Signed in as `bob`, attempts `get` on Alice's invoice | `PERMISSION_DENIED` |
| 3 | **Cross-Tenant Query Scraping** | `/users/alice/invoices` | Signed in as `bob`, attempts `list` on Alice's invoices | `PERMISSION_DENIED` |
| 4 | **Unverified Email Write** | `/users/alice/invoices/inv_1` | Signed in as `alice` with `email_verified: false` | `PERMISSION_DENIED` |
| 5 | **Shadow Field Injection** | `/users/alice/invoices/inv_1` | Valid invoice payload + extra key `isAdmin: true` | `PERMISSION_DENIED` |
| 6 | **Terminal Paid Invoice Tampering** | `/users/alice/invoices/inv_paid` | Update `total: 1` or `status: "draft"` on an invoice whose existing `status == "paid"` | `PERMISSION_DENIED` |
| 7 | **Paid Invoice Line-Item Tampering** | `/users/alice/invoices/inv_paid/items/it_1` | Update `rate: 99999` on an item whose parent invoice has `status == "paid"` | `PERMISSION_DENIED` |
| 8 | **Orphaned Line Item Create** | `/users/alice/invoices/nonexistent/items/it_1` | Create item referencing an invoice that does not exist | `PERMISSION_DENIED` |
| 9 | **Resource Poisoning (Oversized ID)** | `/users/alice/invoices/<200-char-id>` | Create invoice with 200-character document ID | `PERMISSION_DENIED` |
| 10 | **Value Poisoning (Oversized String / Invalid Type)** | `/users/alice/invoices/inv_1` | Update `notes` with 2000-char string or `taxRate: "50"` (string instead of number) | `PERMISSION_DENIED` |
| 11 | **Timestamp Backdating** | `/users/alice/invoices/inv_1` | Create invoice with client-forged `createdAt` instead of `serverTimestamp()` | `PERMISSION_DENIED` |
| 12 | **Immutable Field Mutation** | `/users/alice/invoices/inv_1` | Update existing invoice attempting to change `createdAt` or `ownerId` | `PERMISSION_DENIED` |
