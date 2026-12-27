import type { InvoiceThemeConfig } from './theme';

export type InvoiceStatus = 'draft' | 'sent' | 'paid';
export type CurrencyCode = 'GHS' | 'USD' | 'NGN' | 'EUR' | 'GBP';
export type InvoiceTemplate = 'swiss' | 'editorial' | 'mono';
export type DiscountType = 'percent' | 'fixed';

export const APP_CREATOR_NAME = 'HOLYSTARTECH';
export const APP_BRAND_CREDIT = 'Powered by Invoice App · HOLYSTARTECH';

export const VALID_CURRENCIES: CurrencyCode[] = ['GHS', 'USD', 'NGN', 'EUR', 'GBP'];
export const VALID_STATUSES: InvoiceStatus[] = ['draft', 'sent', 'paid'];
export const VALID_TEMPLATES: InvoiceTemplate[] = ['swiss', 'editorial', 'mono'];
export const VALID_DISCOUNT_TYPES: DiscountType[] = ['percent', 'fixed'];

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; pdfPrefix: string; label: string; decimals: number }
> = {
  GHS: { symbol: 'GH₵', pdfPrefix: 'GHS ', label: 'Ghana Cedi (GH₵)', decimals: 2 },
  USD: { symbol: '$', pdfPrefix: '$', label: 'US Dollar ($)', decimals: 2 },
  NGN: { symbol: '₦', pdfPrefix: 'NGN ', label: 'Nigerian Naira (₦)', decimals: 2 },
  EUR: { symbol: '€', pdfPrefix: 'EUR ', label: 'Euro (€)', decimals: 2 },
  GBP: { symbol: '£', pdfPrefix: 'GBP ', label: 'British Pound (£)', decimals: 2 },
};

export function normalizeCurrency(code: unknown): CurrencyCode {
  if (typeof code === 'string' && (VALID_CURRENCIES as readonly string[]).includes(code)) {
    return code as CurrencyCode;
  }
  return 'GHS';
}

export const PAYMENT_TERMS_OPTIONS = [
  { label: 'Due on receipt', days: 0 },
  { label: 'Net 7', days: 7 },
  { label: 'Net 15', days: 15 },
  { label: 'Net 30', days: 30 },
  { label: 'Net 45', days: 45 },
  { label: 'Net 60', days: 60 },
];

export const FIELD_LIMITS = {
  id: 128,
  invoiceNumber: 40,
  paymentTerms: 40,
  name: 120,
  company: 120,
  email: 160,
  phone: 40,
  address: 300,
  taxId: 64,
  taxLabel: 32,
  notes: 1500,
  profileNotes: 1000,
  itemDescription: 240,
  paidAt: 32,
  maxItems: 200,
  maxRate: 100000000,
  maxQuantity: 1000000,
  maxTaxRate: 100,
} as const;

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

export interface BusinessProfile {
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  businessTaxId: string;
  defaultCurrency: CurrencyCode;
  defaultTaxLabel: string;
  defaultTaxRate: number;
  defaultPaymentTerms: string;
  defaultNotes: string;
  defaultTheme?: InvoiceThemeConfig;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  currency: CurrencyCode;
  template: InvoiceTemplate;
  theme?: InvoiceThemeConfig;
  issueDate: string;
  includeDueDate: boolean;
  dueDate: string;
  paymentTerms: string;
  fromName: string;
  fromEmail: string;
  fromPhone: string;
  fromAddress: string;
  fromTaxId: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  clientPhone: string;
  clientAddress: string;
  items: LineItem[];
  discountType: DiscountType;
  discountValue: number;
  taxLabel: string;
  taxRate: number;
  notes: string;
  paidAt: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  itemCount: number;
  updatedAtMs: number;
  createdAtMs: number;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateInvoiceTotals(
  items: LineItem[],
  discountType: DiscountType,
  discountValue: number,
  taxRate: number
): InvoiceTotals {
  const subtotal = roundMoney(
    items.reduce((sum, item) => {
      const qty = Math.max(0, Number(item.quantity) || 0);
      const rate = Math.max(0, Number(item.rate) || 0);
      return sum + qty * rate;
    }, 0)
  );

  const safeDiscountVal = Math.max(0, Number(discountValue) || 0);
  const rawDiscount =
    discountType === 'percent'
      ? subtotal * (Math.min(100, safeDiscountVal) / 100)
      : safeDiscountVal;
  const discountAmount = roundMoney(Math.min(subtotal, Math.max(0, rawDiscount)));

  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const safeTaxRate = clampNumber(Number(taxRate) || 0, 0, 100);
  const taxAmount = roundMoney(taxableAmount * (safeTaxRate / 100));
  const total = roundMoney(taxableAmount + taxAmount);

  return { subtotal, discountAmount, taxableAmount, taxAmount, total };
}

/**
 * Primary display name for an invoice — ALWAYS prioritizes Customer Name
 * while keeping the invoice number as reference metadata.
 */
export function getInvoiceDisplayName(
  invoice: Pick<InvoiceRecord, 'clientName' | 'clientCompany'>
): string {
  const name = invoice.clientName?.trim();
  if (name) return name;
  const company = invoice.clientCompany?.trim();
  if (company) return company;
  return 'Untitled Customer';
}

/**
 * Clean filesystem-safe filename named after the Customer (e.g. "Ama Mensah.pdf" or "Ama Mensah.png").
 */
export function getInvoiceFileName(
  invoice: Pick<InvoiceRecord, 'clientName' | 'clientCompany' | 'invoiceNumber'>,
  extension = 'pdf'
): string {
  const rawBase =
    invoice.clientName?.trim() ||
    invoice.clientCompany?.trim() ||
    invoice.invoiceNumber?.trim() ||
    'Invoice';

  const sanitized = rawBase
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);

  const finalBase = sanitized || 'Invoice';
  return extension ? `${finalBase}.${extension}` : finalBase;
}

/**
 * Formats currency for Web UI and PNG Image Canvas (full Unicode symbols: GH₵, $, ₦, €, £).
 */
export function formatCurrency(amount: number, currency: CurrencyCode = 'GHS'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const normalized = normalizeCurrency(currency);
  const meta = CURRENCY_META[normalized];
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(Math.abs(safeAmount));

  const sign = safeAmount < 0 ? '-' : '';
  const spacer = normalized === 'GHS' ? ' ' : '';
  return `${sign}${meta.symbol}${spacer}${formattedNumber}`;
}

/**
 * Formats plain numeric money value without currency symbol (e.g. "3,500.00")
 * used inside line-item rows when the currency symbol is shown in the column header.
 */
export function formatMoneyNumber(amount: number, currency: CurrencyCode = 'GHS'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const normalized = normalizeCurrency(currency);
  const meta = CURRENCY_META[normalized];
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(Math.abs(safeAmount));

  const sign = safeAmount < 0 ? '-' : '';
  return `${sign}${formattedNumber}`;
}

/**
 * Resolves the document heading: switches automatically to "Receipt" when Paid.
 */
export function getInvoiceDocumentTitle(
  status: InvoiceStatus,
  themeDocumentTitle?: string
): string {
  const base = (themeDocumentTitle || 'Invoice').trim() || 'Invoice';
  if (status === 'paid') {
    if (/receipt/i.test(base)) return base;
    if (/invoice/i.test(base)) return base.replace(/invoice/gi, 'Receipt');
    return 'Receipt';
  }
  return base;
}

/**
 * Formats currency specifically for jsPDF standard fonts so GHS and NGN never render garbled glyphs.
 */
export function formatCurrencyForPdf(amount: number, currency: CurrencyCode = 'GHS'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const normalized = normalizeCurrency(currency);
  const meta = CURRENCY_META[normalized];
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(Math.abs(safeAmount));

  const sign = safeAmount < 0 ? '-' : '';
  return `${sign}${meta.pdfPrefix}${formattedNumber}`;
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysISO(baseDateStr: string, days: number): string {
  const valid = DATE_REGEX.test(baseDateStr) ? baseDateStr : getTodayISO();
  const [y, m, d] = valid.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!DATE_REGEX.test(isoDate)) return isoDate || '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isInvoiceOverdue(
  invoice: Pick<InvoiceRecord, 'status' | 'dueDate' | 'includeDueDate'>
): boolean {
  if (invoice.status !== 'sent') return false;
  if (invoice.includeDueDate === false) return false;
  if (!DATE_REGEX.test(invoice.dueDate)) return false;
  return invoice.dueDate < getTodayISO();
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateNextInvoiceNumber(existingInvoices: InvoiceRecord[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const inv of existingInvoices) {
    const match = inv.invoiceNumber.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxSeq && n < 99999) {
        maxSeq = n;
      }
    }
  }
  const next = String(maxSeq + 1).padStart(3, '0');
  return `INV-${year}-${next}`;
}

export function buildInvoiceShareMessage(invoice: InvoiceRecord): string {
  const customer = getInvoiceDisplayName(invoice);
  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const isPaid = invoice.status === 'paid';
  const refLine =
    !isPaid && invoice.includeDueDate !== false && invoice.dueDate
      ? `Ref: ${invoice.invoiceNumber || 'INV-001'} | Due: ${formatDisplayDate(invoice.dueDate)}`
      : `Ref: ${invoice.invoiceNumber || 'INV-001'}`;

  const lines: string[] = [
    `${isPaid ? 'Receipt' : 'Invoice'} for ${customer}`,
    refLine,
    `${isPaid ? 'Total Paid' : 'Total Due'}: ${formatCurrency(totals.total, invoice.currency)}`,
  ];

  if (invoice.fromName.trim()) {
    lines.push(`From: ${invoice.fromName.trim()}`);
  }

  return lines.join('\n');
}

export const DEFAULT_PROFILE: BusinessProfile = {
  businessName: '',
  businessEmail: '',
  businessPhone: '',
  businessAddress: '',
  businessTaxId: '',
  defaultCurrency: 'GHS',
  defaultTaxLabel: 'VAT',
  defaultTaxRate: 0,
  defaultPaymentTerms: 'Net 15',
  defaultNotes: '',
};

export function createBlankInvoice(
  profile: BusinessProfile,
  existingInvoices: InvoiceRecord[]
): InvoiceRecord {
  const issueDate = getTodayISO();
  const matchedTerm = PAYMENT_TERMS_OPTIONS.find((t) => t.label === profile.defaultPaymentTerms);
  const dueDate = addDaysISO(issueDate, matchedTerm ? matchedTerm.days : 15);
  const items: LineItem[] = [
    {
      id: generateSafeId('item'),
      description: '',
      quantity: 1,
      rate: 0,
    },
  ];
  const totals = calculateInvoiceTotals(items, 'percent', 0, profile.defaultTaxRate);
  const now = Date.now();

  return {
    id: generateSafeId('inv'),
    invoiceNumber: generateNextInvoiceNumber(existingInvoices),
    status: 'draft',
    currency: normalizeCurrency(profile.defaultCurrency),
    template: 'swiss',
    theme: profile.defaultTheme,
    issueDate,
    includeDueDate: true,
    dueDate,
    paymentTerms: profile.defaultPaymentTerms,
    fromName: profile.businessName,
    fromEmail: profile.businessEmail,
    fromPhone: profile.businessPhone,
    fromAddress: profile.businessAddress,
    fromTaxId: profile.businessTaxId,
    clientName: '',
    clientCompany: '',
    clientEmail: '',
    clientPhone: '',
    clientAddress: '',
    items,
    discountType: 'percent',
    discountValue: 0,
    taxLabel: profile.defaultTaxLabel || 'Tax',
    taxRate: profile.defaultTaxRate,
    notes: profile.defaultNotes,
    paidAt: '',
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    taxAmount: totals.taxAmount,
    total: totals.total,
    itemCount: items.length,
    updatedAtMs: now,
    createdAtMs: now,
  };
}

