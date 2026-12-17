import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FilePlus2,
  Palette,
  Plus,
  Printer,
  Save,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  addDaysISO,
  calculateInvoiceTotals,
  CURRENCY_META,
  CurrencyCode,
  DiscountType,
  FIELD_LIMITS,
  formatCurrency,
  generateSafeId,
  getInvoiceFileName,
  getTodayISO,
  InvoiceRecord,
  InvoiceStatus,
  LineItem,
  PAYMENT_TERMS_OPTIONS,
  VALID_CURRENCIES,
} from '../types/invoice';
import { resolveInvoiceTheme } from '../types/theme';
import { InvoicePreview } from './InvoicePreview';

interface InvoiceEditorProps {
  invoice: InvoiceRecord;
  logoDataUrl: string | null;
  isDirty: boolean;
  onChange: (updated: InvoiceRecord) => void;
  onSave: () => void;
  onNewBlank: () => void;
  onOpenShare: () => void;
  onOpenThemes: () => void;
  onUploadLogo: (file: File) => void;
  onRemoveLogo: () => void;
}

const STATUS_OPTIONS: { id: InvoiceStatus; label: string }[] = [
  { id: 'draft', label: 'Draft' },
  { id: 'sent', label: 'Sent' },
  { id: 'paid', label: 'Paid' },
];

export const InvoiceEditor: React.FC<InvoiceEditorProps> = ({
  invoice,
  logoDataUrl,
  isDirty,
  onChange,
  onSave,
  onNewBlank,
  onOpenShare,
  onOpenThemes,
  onUploadLogo,
  onRemoveLogo,
}) => {
  const [senderExpanded, setSenderExpanded] = useState(false);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const activeTheme = resolveInvoiceTheme(invoice);

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const fileNamePreview = getInvoiceFileName(invoice, 'pdf');

  const patchInvoice = (partial: Partial<InvoiceRecord>) => {
    const next: InvoiceRecord = {
      ...invoice,
      ...partial,
    };
    const nextTotals = calculateInvoiceTotals(
      next.items,
      next.discountType,
      next.discountValue,
      next.taxRate
    );
    onChange({
      ...next,
      subtotal: nextTotals.subtotal,
      discountAmount: nextTotals.discountAmount,
      taxAmount: nextTotals.taxAmount,
      total: nextTotals.total,
      itemCount: next.items.length,
    });
  };

  const handleTermsChange = (termsLabel: string) => {
    const matched = PAYMENT_TERMS_OPTIONS.find((t) => t.label === termsLabel);
    if (matched) {
      patchInvoice({
        paymentTerms: termsLabel,
        dueDate: addDaysISO(invoice.issueDate, matched.days),
      });
    } else {
      patchInvoice({ paymentTerms: termsLabel });
    }
  };

  const handleStatusChange = (status: InvoiceStatus) => {
    patchInvoice({
      status,
      paidAt: status === 'paid' ? invoice.paidAt || getTodayISO() : '',
    });
  };

  const handleItemChange = (itemId: string, field: keyof LineItem, value: string | number) => {
    const updatedItems = invoice.items.map((item) => {
      if (item.id !== itemId) return item;
      if (field === 'description') {
        return { ...item, description: String(value).slice(0, FIELD_LIMITS.itemDescription) };
      }
      const numVal = typeof value === 'number' ? value : parseFloat(value);
      const safeNum = Number.isFinite(numVal) && numVal >= 0 ? numVal : 0;
      return { ...item, [field]: safeNum };
    });
    patchInvoice({ items: updatedItems });
  };

  const handleAddItem = () => {
    if (invoice.items.length >= FIELD_LIMITS.maxItems) return;
    const newItem: LineItem = {
      id: generateSafeId('item'),
      description: '',
      quantity: 1,
      rate: 0,
    };
    patchInvoice({ items: [...invoice.items, newItem] });
  };

  const handleDuplicateItem = (item: LineItem) => {
    if (invoice.items.length >= FIELD_LIMITS.maxItems) return;
    const idx = invoice.items.findIndex((i) => i.id === item.id);
    const clone: LineItem = { ...item, id: generateSafeId('item') };
    const next = [...invoice.items];
    next.splice(idx + 1, 0, clone);
    patchInvoice({ items: next });
  };

  const handleDeleteItem = (itemId: string) => {
    patchInvoice({ items: invoice.items.filter((i) => i.id !== itemId) });
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= invoice.items.length) return;
    const next = [...invoice.items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    patchInvoice({ items: next });
  };

  const inputBase =
    'w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Contextual Editor Action Bar */}
      <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile Edit / Preview toggle */}
          <div className="lg:hidden inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mobileTab === 'edit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mobileTab === 'preview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Preview
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="truncate">
              File: <strong className="font-mono font-medium text-slate-800">{fileNamePreview}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-500 whitespace-nowrap">
              {invoice.invoiceNumber}
            </span>
          </div>
        </div>

        {/* Themes, New, Save, and Share */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenThemes}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
              style={{ backgroundColor: activeTheme.accentColor }}
            />
            <Palette className="w-3.5 h-3.5 text-slate-500" />
            <span>Themes</span>
          </button>

          <button
            type="button"
            onClick={onNewBlank}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New
          </button>

          <button
            type="button"
            onClick={onSave}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isDirty
                ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isDirty ? (
              <>
                <Save className="w-3.5 h-3.5" />
                Save
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Saved
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>
        </div>
      </div>

      {/* Main Split Pane: Left Editor / Right Live Preview */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANE: Form */}
        <section
          aria-label="Invoice form editor"
          className={`no-print lg:col-span-5 xl:col-span-5 bg-white lg:border-r border-slate-200 overflow-y-auto ${
            mobileTab === 'edit' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="px-5 py-6 sm:px-7 space-y-7 max-w-2xl pb-28 md:pb-10">
            {/* 1. Customer Details FIRST (since invoices are saved by customer name!) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Customer details</h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Your invoice &amp; PDF will be saved under the customer&apos;s name.
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Invoice status"
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleStatusChange(opt.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        invoice.status === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Customer name
                  </label>
                  <input
                    type="text"
                    value={invoice.clientName}
                    maxLength={FIELD_LIMITS.name}
                    onChange={(e) => patchInvoice({ clientName: e.target.value })}
                    placeholder="e.g. Ama Mensah"
                    className={inputBase}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Company (optional)
                  </label>
                  <input
                    type="text"
                    value={invoice.clientCompany}
                    maxLength={FIELD_LIMITS.company}
                    onChange={(e) => patchInvoice({ clientCompany: e.target.value })}
                    placeholder="Company or studio"
                    className={inputBase}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Phone (optional)
                  </label>
                  <input
                    type="tel"
                    value={invoice.clientPhone}
                    maxLength={FIELD_LIMITS.phone}
                    onChange={(e) => patchInvoice({ clientPhone: e.target.value })}
                    placeholder="+233 24 000 0000"
                    className={`${inputBase} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={invoice.clientEmail}
                    maxLength={FIELD_LIMITS.email}
                    onChange={(e) => patchInvoice({ clientEmail: e.target.value })}
                    placeholder="customer@email.com"
                    className={inputBase}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Billing address
                  </label>
                  <textarea
                    rows={2}
                    value={invoice.clientAddress}
                    maxLength={FIELD_LIMITS.address}
                    onChange={(e) => patchInvoice({ clientAddress: e.target.value })}
                    placeholder="Street address, city, postal code"
                    className={`${inputBase} resize-y`}
                  />
                </div>
              </div>
            </div>

            {/* 2. Invoice Reference, Currency & Dates */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900">Invoice details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Invoice number
                  </label>
                  <input
                    type="text"
                    value={invoice.invoiceNumber}
                    maxLength={FIELD_LIMITS.invoiceNumber}
                    onChange={(e) => patchInvoice({ invoiceNumber: e.target.value })}
                    placeholder="INV-2026-001"
                    className={`${inputBase} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Currency
                  </label>
                  <select
                    value={invoice.currency}
                    onChange={(e) => patchInvoice({ currency: e.target.value as CurrencyCode })}
                    className={inputBase}
                  >
                    {VALID_CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {CURRENCY_META[code].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Issue date
                  </label>
                  <input
                    type="date"
                    value={invoice.issueDate}
                    onChange={(e) => {
                      const nextIssue = e.target.value;
                      const matched = PAYMENT_TERMS_OPTIONS.find(
                        (t) => t.label === invoice.paymentTerms
                      );
                      patchInvoice({
                        issueDate: nextIssue,
                        dueDate: matched ? addDaysISO(nextIssue, matched.days) : invoice.dueDate,
                      });
                    }}
                    className={`${inputBase} font-mono`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-medium text-slate-600">
                      Due date
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={invoice.includeDueDate !== false}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          const matched = PAYMENT_TERMS_OPTIONS.find(
                            (t) => t.label === invoice.paymentTerms
                          );
                          patchInvoice({
                            includeDueDate: enabled,
                            dueDate:
                              enabled && !invoice.dueDate
                                ? addDaysISO(invoice.issueDate, matched ? matched.days : 15)
                                : invoice.dueDate,
                          });
                        }}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span>Include</span>
                    </label>
                  </div>
                  {invoice.includeDueDate !== false ? (
                    <input
                      type="date"
                      value={invoice.dueDate}
                      onChange={(e) => patchInvoice({ dueDate: e.target.value })}
                      className={`${inputBase} font-mono`}
                    />
                  ) : (
                    <div className="min-h-[40px] px-3 py-2 rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500 flex items-center">
                      No due date on this invoice
                    </div>
                  )}
                </div>

                {invoice.includeDueDate !== false && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Payment terms
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PAYMENT_TERMS_OPTIONS.map((term) => {
                        const active = invoice.paymentTerms === term.label;
                        return (
                          <button
                            key={term.label}
                            type="button"
                            onClick={() => handleTermsChange(term.label)}
                            className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                            }`}
                          >
                            {term.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Line Items */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Line items</h2>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {invoice.items.length} {invoice.items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="space-y-3">
                {invoice.items.map((item, idx) => {
                  const lineTotal =
                    Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.rate) || 0);
                  return (
                    <div
                      key={item.id}
                      className="pb-3 border-b border-slate-100 last:border-b-0 space-y-2"
                    >
                      <div className="flex items-start gap-2">
                        <input
                          type="text"
                          value={item.description}
                          maxLength={FIELD_LIMITS.itemDescription}
                          onChange={(e) =>
                            handleItemChange(item.id, 'description', e.target.value)
                          }
                          placeholder="Service or item description"
                          aria-label={`Line item ${idx + 1} description`}
                          className={inputBase}
                        />
                        <div className="flex items-center gap-0.5 pt-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveItem(idx, -1)}
                            disabled={idx === 0}
                            title="Move up"
                            className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(idx, 1)}
                            disabled={idx === invoice.items.length - 1}
                            title="Move down"
                            className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateItem(item)}
                            title="Duplicate line"
                            className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            title="Remove line"
                            className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2.5 items-center">
                        <div className="col-span-3">
                          <label className="block text-[11px] text-slate-500 mb-1">Qty</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={item.quantity === 0 ? '' : item.quantity}
                            onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                            placeholder="0"
                            aria-label={`Line item ${idx + 1} quantity`}
                            className={`${inputBase} font-mono text-right tabular-nums`}
                          />
                        </div>

                        <div className="col-span-5">
                          <label className="block text-[11px] text-slate-500 mb-1">
                            Rate ({CURRENCY_META[invoice.currency].symbol})
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={item.rate === 0 ? '' : item.rate}
                            onChange={(e) => handleItemChange(item.id, 'rate', e.target.value)}
                            placeholder="0.00"
                            aria-label={`Line item ${idx + 1} rate`}
                            className={`${inputBase} font-mono text-right tabular-nums`}
                          />
                        </div>

                        <div className="col-span-4 text-right pt-4">
                          <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(lineTotal, invoice.currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleAddItem}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50/70 hover:bg-blue-100/70 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add line item
              </button>
            </div>

            {/* 4. Discount & Tax */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900">Discounts &amp; tax</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-600">Discount</label>
                    <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-md">
                      {(['percent', 'fixed'] as DiscountType[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => patchInvoice({ discountType: mode })}
                          className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                            invoice.discountType === mode
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {mode === 'percent' ? '%' : CURRENCY_META[invoice.currency].symbol}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={invoice.discountType === 'percent' ? 100 : FIELD_LIMITS.maxRate}
                    step="any"
                    value={invoice.discountValue === 0 ? '' : invoice.discountValue}
                    onChange={(e) => {
                      const parsed = parseFloat(e.target.value);
                      patchInvoice({
                        discountValue: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                      });
                    }}
                    placeholder="0"
                    className={`${inputBase} font-mono text-right tabular-nums`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-medium text-slate-600">Tax rate (%)</label>
                    <input
                      type="text"
                      value={invoice.taxLabel}
                      maxLength={FIELD_LIMITS.taxLabel}
                      onChange={(e) => patchInvoice({ taxLabel: e.target.value })}
                      aria-label="Tax label"
                      placeholder="Tax / VAT"
                      className="w-24 text-right text-[11px] font-medium text-slate-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={100}
                    step="any"
                    value={invoice.taxRate === 0 ? '' : invoice.taxRate}
                    onChange={(e) => {
                      const parsed = parseFloat(e.target.value);
                      patchInvoice({
                        taxRate:
                          Number.isFinite(parsed) && parsed >= 0 ? Math.min(100, parsed) : 0,
                      });
                    }}
                    placeholder="0"
                    className={`${inputBase} font-mono text-right tabular-nums`}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-slate-700">
                    {formatCurrency(totals.subtotal, invoice.currency)}
                  </span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums text-slate-700">
                      -{formatCurrency(totals.discountAmount, invoice.currency)}
                    </span>
                  </div>
                )}
                {invoice.taxRate > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>
                      {invoice.taxLabel || 'Tax'} ({invoice.taxRate}%)
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {formatCurrency(totals.taxAmount, invoice.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-semibold text-slate-900">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.total, invoice.currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* 5. Sender Details (Collapsible) */}
            <div className="pt-6 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSenderExpanded((v) => !v)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
              >
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900">Your business details</h2>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {invoice.fromName || 'Add your business name'} · {invoice.fromEmail || 'No email'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-slate-900 whitespace-nowrap shrink-0">
                  {senderExpanded ? 'Hide' : 'Edit'}
                  {senderExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {senderExpanded && (
                <div className="mt-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-3 py-1">
                    <div className="flex items-center gap-3">
                      {logoDataUrl ? (
                        <img
                          src={logoDataUrl}
                          alt="Uploaded studio logo"
                          referrerPolicy="no-referrer"
                          className="h-9 w-auto max-w-[110px] object-contain border border-slate-200 rounded p-1 bg-white"
                        />
                      ) : (
                        <span className="text-xs text-slate-500">No logo uploaded</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" />
                        {logoDataUrl ? 'Replace logo' : 'Upload logo'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onUploadLogo(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {logoDataUrl && (
                        <button
                          type="button"
                          onClick={onRemoveLogo}
                          aria-label="Remove logo"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Your name / Studio
                      </label>
                      <input
                        type="text"
                        value={invoice.fromName}
                        maxLength={FIELD_LIMITS.name}
                        onChange={(e) => patchInvoice({ fromName: e.target.value })}
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        value={invoice.fromEmail}
                        maxLength={FIELD_LIMITS.email}
                        onChange={(e) => patchInvoice({ fromEmail: e.target.value })}
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Phone
                      </label>
                      <input
                        type="text"
                        value={invoice.fromPhone}
                        maxLength={FIELD_LIMITS.phone}
                        onChange={(e) => patchInvoice({ fromPhone: e.target.value })}
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Tax ID / EIN / VAT
                      </label>
                      <input
                        type="text"
                        value={invoice.fromTaxId}
                        maxLength={FIELD_LIMITS.taxId}
                        onChange={(e) => patchInvoice({ fromTaxId: e.target.value })}
                        className={inputBase}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Address
                      </label>
                      <textarea
                        rows={2}
                        value={invoice.fromAddress}
                        maxLength={FIELD_LIMITS.address}
                        onChange={(e) => patchInvoice({ fromAddress: e.target.value })}
                        className={`${inputBase} resize-y`}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Notes */}
            <div className="pt-6 border-t border-slate-200 space-y-2.5">
              <label className="block text-sm font-semibold text-slate-900">
                Notes &amp; payment instructions
              </label>
              <textarea
                rows={3}
                value={invoice.notes}
                maxLength={FIELD_LIMITS.notes}
                onChange={(e) => patchInvoice({ notes: e.target.value })}
                placeholder="Bank transfer instructions, mobile money number, or a thank-you note..."
                className={`${inputBase} resize-y`}
              />
            </div>
          </div>
        </section>

        {/* RIGHT PANE: Live Print-Ready Invoice Preview */}
        <section
          aria-label="Live print preview canvas"
          className={`lg:col-span-7 xl:col-span-7 bg-[#EFF1F5] overflow-y-auto flex flex-col ${
            mobileTab === 'preview' ? 'block' : 'hidden lg:flex'
          }`}
        >
          <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-[#EFF1F5]/95 backdrop-blur-xs border-b border-slate-200/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Theme
              </span>
              <button
                type="button"
                onClick={onOpenThemes}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                  style={{ backgroundColor: activeTheme.accentColor }}
                />
                <span className="truncate max-w-[160px]">{activeTheme.name}</span>
                <span className="text-[11px] font-medium text-blue-600 pl-1 border-l border-slate-200">
                  Change
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          </div>

          <div className="flex-1 p-4 sm:p-8 pb-28 md:pb-10">
            <InvoicePreview invoice={invoice} logoDataUrl={logoDataUrl} />
          </div>
        </section>
      </div>
    </div>
  );
};
