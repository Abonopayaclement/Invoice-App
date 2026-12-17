import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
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
  getInvoiceDisplayName,
  getInvoiceFileName,
  getTodayISO,
  InvoiceRecord,
  InvoiceStatus,
  LineItem,
  PAYMENT_TERMS_OPTIONS,
  VALID_CURRENCIES,
} from '../types/invoice';
import { InvoicePreview } from './InvoicePreview';

interface InvoiceEditorProps {
  invoice: InvoiceRecord;
  logoDataUrl: string | null;
  isDirty: boolean;
  onChange: (updated: InvoiceRecord) => void;
  onSave: () => void;
  onOpenShare: () => void;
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
  onOpenShare,
  onUploadLogo,
  onRemoveLogo,
}) => {
  const [senderExpanded, setSenderExpanded] = useState(false);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const ledgerBodyRef = useRef<HTMLDivElement | null>(null);
  const itemInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const fileNamePreview = getInvoiceFileName(invoice, 'pdf');
  const customerDisplay = getInvoiceDisplayName(invoice);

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

  const handleAddItem = (focusNew = false) => {
    if (invoice.items.length >= FIELD_LIMITS.maxItems) return;
    const newItem: LineItem = {
      id: generateSafeId('item'),
      description: '',
      quantity: 1,
      rate: 0,
    };
    patchInvoice({ items: [...invoice.items, newItem] });
    window.requestAnimationFrame(() => {
      if (ledgerBodyRef.current) {
        ledgerBodyRef.current.scrollTop = ledgerBodyRef.current.scrollHeight;
      }
      if (focusNew) {
        itemInputRefs.current[newItem.id]?.focus();
      }
    });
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

  const inputBase =
    'w-full min-h-[42px] rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/12 transition-all';

  const sectionCard =
    'bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4';

  const renderBottomActions = (compact = false) => (
    <div
      className={
        compact
          ? 'no-print w-full max-w-[720px] mx-auto pt-1'
          : 'bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3.5'
      }
    >
      {!compact && (
        <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
          <span className="truncate">
            File name:{' '}
            <strong className="font-mono font-medium text-slate-800">{fileNamePreview}</strong>
          </span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
            {formatCurrency(totals.total, invoice.currency)}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onSave}
          className={`min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border transition-all active:scale-[0.99] whitespace-nowrap cursor-pointer ${
            isDirty
              ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {isDirty ? (
            <>
              <Save className="w-4 h-4" />
              Save Invoice
            </>
          ) : (
            <>
              <Check className="w-4 h-4 text-emerald-600" />
              Saved
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-xs whitespace-nowrap cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          Share Invoice
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Top Edit / Preview Switcher Only (Mobile & Tablet) */}
      <div className="no-print lg:hidden bg-white border-b border-slate-200/80 px-4 py-2.5 flex items-center justify-center shrink-0">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full max-w-[260px]">
          <button
            type="button"
            onClick={() => setMobileTab('edit')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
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
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              mobileTab === 'preview'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left Guided Studio Form / Right Live Paper Desk */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANE: Modern Card-Based Invoice Studio */}
        <section
          aria-label="Invoice form editor"
          className={`no-print lg:col-span-5 xl:col-span-5 bg-[#F3F5F8] lg:border-r border-slate-200/80 overflow-y-auto ${
            mobileTab === 'edit' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="p-4 sm:p-6 space-y-4 max-w-2xl mx-auto pb-28 md:pb-10">
            {/* Live Executive Invoice Summary Card */}
            <div className="rounded-2xl bg-slate-900 text-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">
                    <span>{invoice.invoiceNumber || 'INV-001'}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{invoice.currency}</span>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white mt-0.5 truncate">
                    {customerDisplay}
                  </h2>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] text-slate-400">
                    {invoice.status === 'paid' ? 'Total paid' : 'Total due'}
                  </div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums tracking-tight mt-0.5">
                    {formatCurrency(totals.total, invoice.currency)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-white/10">
                <span className="text-xs text-slate-400 whitespace-nowrap">Invoice status</span>
                <div
                  role="group"
                  aria-label="Invoice status"
                  className="inline-flex items-center gap-1 p-1 bg-white/8 rounded-xl shrink-0"
                >
                  {STATUS_OPTIONS.map((opt) => {
                    const active = invoice.status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleStatusChange(opt.id)}
                        className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? opt.id === 'paid'
                              ? 'bg-emerald-500 text-slate-950 shadow-xs'
                              : 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 01. Customer Details Card */}
            <div className={sectionCard}>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  01. Customer Details
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Saved and shared automatically under the customer&apos;s name.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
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
                    placeholder="Company or shop name"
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
                    Billing address (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={invoice.clientAddress}
                    maxLength={FIELD_LIMITS.address}
                    onChange={(e) => patchInvoice({ clientAddress: e.target.value })}
                    placeholder="Street address, city, area"
                    className={`${inputBase} resize-y`}
                  />
                </div>
              </div>
            </div>

            {/* 02. Invoice Info, Currency & Dates Card */}
            <div className={sectionCard}>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  02. Reference &amp; Schedule
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose your currency, invoice number, and optional payment deadline.
                </p>
              </div>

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
                    <label className="text-xs font-medium text-slate-600">Due date</label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 cursor-pointer select-none">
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
                        className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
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
                    <div className="min-h-[42px] px-3.5 py-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/80 text-xs text-slate-500 flex items-center">
                      No due date on this invoice
                    </div>
                  )}
                </div>

                {invoice.includeDueDate !== false && (
                  <div className="sm:col-span-2 pt-1">
                    <label className="block text-xs font-medium text-slate-600 mb-2">
                      Quick payment terms
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PAYMENT_TERMS_OPTIONS.map((term) => {
                        const active = invoice.paymentTerms === term.label;
                        return (
                          <button
                            key={term.label}
                            type="button"
                            onClick={() => handleTermsChange(term.label)}
                            className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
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

            {/* 03. Compact Ledger Items & Pricing Card */}
            <div className={sectionCard}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    03. Items &amp; Pricing
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    One sleek line per item — press Enter after price to add the next row fast.
                  </p>
                </div>
                <span className="text-xs font-mono font-medium text-slate-500 tabular-nums whitespace-nowrap">
                  {invoice.items.length} {invoice.items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {/* Compact Scrollable Ledger Sheet (handles 20+ items without bloating the page) */}
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                {/* Sticky Column Header */}
                <div className="grid grid-cols-[minmax(0,1fr)_48px_76px_26px] sm:grid-cols-[22px_minmax(0,1fr)_52px_84px_76px_46px] gap-1.5 items-center px-2.5 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <span className="hidden sm:block text-center">#</span>
                  <span className="pl-1">Item / Service</span>
                  <span className="text-right pr-1">Qty</span>
                  <span className="text-right pr-1">
                    Rate ({CURRENCY_META[invoice.currency].symbol})
                  </span>
                  <span className="hidden sm:block text-right pr-1">Total</span>
                  <span className="sr-only">Actions</span>
                </div>

                {/* Scrollable Rows Body */}
                <div
                  ref={ledgerBodyRef}
                  className="max-h-[340px] overflow-y-auto divide-y divide-slate-100"
                >
                  {invoice.items.length === 0 ? (
                    <div className="py-7 px-4 text-center text-xs text-slate-400">
                      No items yet. Click <strong className="text-slate-600">+ Add item</strong> below to start.
                    </div>
                  ) : (
                    invoice.items.map((item, idx) => {
                      const qty = Math.max(0, Number(item.quantity) || 0);
                      const rate = Math.max(0, Number(item.rate) || 0);
                      const lineTotal = qty * rate;

                      const cellInput =
                        'w-full min-h-[34px] rounded-lg border border-transparent bg-transparent hover:bg-slate-100/70 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 focus:outline-none px-1.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 transition-all';

                      return (
                        <div
                          key={item.id}
                          className="even:bg-slate-50/45 hover:bg-emerald-50/25 transition-colors px-2.5 py-1.5"
                        >
                          <div className="grid grid-cols-[minmax(0,1fr)_48px_76px_26px] sm:grid-cols-[22px_minmax(0,1fr)_52px_84px_76px_46px] gap-1.5 items-center">
                            <span className="hidden sm:block text-center font-mono text-[11px] text-slate-400 tabular-nums">
                              {idx + 1}
                            </span>

                            <input
                              ref={(el) => {
                                itemInputRefs.current[item.id] = el;
                              }}
                              type="text"
                              value={item.description}
                              maxLength={FIELD_LIMITS.itemDescription}
                              onChange={(e) =>
                                handleItemChange(item.id, 'description', e.target.value)
                              }
                              placeholder={`Item ${idx + 1} description`}
                              aria-label={`Line item ${idx + 1} description`}
                              className={`${cellInput} font-medium`}
                            />

                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={item.quantity === 0 ? '' : item.quantity}
                              onChange={(e) =>
                                handleItemChange(item.id, 'quantity', e.target.value)
                              }
                              placeholder="1"
                              aria-label={`Line item ${idx + 1} quantity`}
                              className={`${cellInput} font-mono text-right tabular-nums`}
                            />

                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={item.rate === 0 ? '' : item.rate}
                              onChange={(e) => handleItemChange(item.id, 'rate', e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && idx === invoice.items.length - 1) {
                                  e.preventDefault();
                                  handleAddItem(true);
                                }
                              }}
                              placeholder="0.00"
                              aria-label={`Line item ${idx + 1} rate`}
                              className={`${cellInput} font-mono text-right tabular-nums`}
                            />

                            <div className="hidden sm:block text-right pr-1 font-mono text-xs font-semibold text-slate-900 tabular-nums truncate">
                              {formatCurrency(lineTotal, invoice.currency)}
                            </div>

                            <div className="flex items-center justify-end gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleDuplicateItem(item)}
                                title="Duplicate row"
                                className="hidden sm:flex p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item.id)}
                                title="Remove row"
                                aria-label={`Remove item ${idx + 1}`}
                                className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Compact Mobile Total Hint when Qty > 1 */}
                          {qty !== 1 && lineTotal > 0 && (
                            <div className="sm:hidden flex justify-end pr-7 pt-0.5 text-[10.5px] font-mono text-slate-500 tabular-nums">
                              = {formatCurrency(lineTotal, invoice.currency)}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Integrated Ledger Action Strip */}
                <div className="px-2.5 py-2 bg-slate-50/90 border-t border-slate-200 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddItem(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add item
                  </button>

                  <span className="text-[11px] text-slate-500 truncate">
                    {invoice.items.length > 6
                      ? `Scroll inside list · ${invoice.items.length} items`
                      : `Subtotal: ${formatCurrency(totals.subtotal, invoice.currency)}`}
                  </span>
                </div>
              </div>

              {/* Discount & Tax Controls */}
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-600">Discount</label>
                    <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg">
                      {(['percent', 'fixed'] as DiscountType[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => patchInvoice({ discountType: mode })}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                            invoice.discountType === mode
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-500 hover:text-slate-900'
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
                      placeholder="VAT / Tax"
                      className="w-24 text-right text-[11px] font-semibold text-slate-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-600 focus:outline-none"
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

              {/* Clean Live Breakdown */}
              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-slate-800">
                    {formatCurrency(totals.subtotal, invoice.currency)}
                  </span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums text-emerald-700">
                      -{formatCurrency(totals.discountAmount, invoice.currency)}
                    </span>
                  </div>
                )}
                {invoice.taxRate > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>
                      {invoice.taxLabel || 'Tax'} ({invoice.taxRate}%)
                    </span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {formatCurrency(totals.taxAmount, invoice.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-baseline pt-2.5 border-t border-slate-200 text-sm font-bold text-slate-900">
                  <span>{invoice.status === 'paid' ? 'Total paid' : 'Total due'}</span>
                  <span className="font-mono text-base tabular-nums text-emerald-700">
                    {formatCurrency(totals.total, invoice.currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* 04. Notes & Sender Card */}
            <div className={sectionCard}>
              <div>
                <label className="block font-display text-sm font-bold text-slate-900">
                  04. Notes &amp; Payment Instructions
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add Mobile Money, bank account details, or a thank-you note.
                </p>
              </div>
              <textarea
                rows={3}
                value={invoice.notes}
                maxLength={FIELD_LIMITS.notes}
                onChange={(e) => patchInvoice({ notes: e.target.value })}
                placeholder="Mobile Money number, bank transfer details, or warranty note..."
                className={`${inputBase} resize-y`}
              />

              {/* Collapsible Sender Details */}
              <div className="pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSenderExpanded((v) => !v)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900">
                      Your business details on this invoice
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {invoice.fromName || 'Add your business name'} ·{' '}
                      {invoice.fromPhone || invoice.fromEmail || 'No contact'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 group-hover:text-emerald-800 whitespace-nowrap shrink-0">
                    {senderExpanded ? 'Hide' : 'Edit'}
                    {senderExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {senderExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {logoDataUrl ? (
                          <img
                            src={logoDataUrl}
                            alt="Uploaded studio logo"
                            referrerPolicy="no-referrer"
                            className="h-9 w-auto max-w-[110px] object-contain border border-slate-200 rounded-lg p-1 bg-white"
                          />
                        ) : (
                          <span className="text-xs text-slate-500">No business logo uploaded</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5" />
                          {logoDataUrl ? 'Replace' : 'Upload logo'}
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
                          Your name / Business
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
                          Tax ID / TIN / VAT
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
            </div>

            {/* Bottom Actions: Save & Share */}
            {renderBottomActions(false)}
          </div>
        </section>

        {/* RIGHT PANE: Elevated Print-Ready Desk */}
        <section
          aria-label="Live print preview canvas"
          className={`lg:col-span-7 xl:col-span-7 bg-[#E8EDF2] overflow-y-auto flex flex-col ${
            mobileTab === 'preview' ? 'block' : 'hidden lg:flex'
          }`}
        >
          <div className="flex-1 p-4 sm:p-8 pb-28 md:pb-10 space-y-6">
            <InvoicePreview invoice={invoice} logoDataUrl={logoDataUrl} />
            {renderBottomActions(true)}
          </div>
        </section>
      </div>
    </div>
  );
};
