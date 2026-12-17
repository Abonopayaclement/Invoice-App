import React from 'react';
import {
  APP_CREATOR_NAME,
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getInvoiceDisplayName,
  InvoiceRecord,
  isInvoiceOverdue,
} from '../types/invoice';
import { getThemePalette, resolveInvoiceTheme } from '../types/theme';

interface InvoicePreviewProps {
  invoice: InvoiceRecord;
  logoDataUrl: string | null;
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoice, logoDataUrl }) => {
  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const theme = resolveInvoiceTheme(invoice);
  const p = getThemePalette(theme);
  const overdue = isInvoiceOverdue(invoice);
  const customerHeadline = getInvoiceDisplayName(invoice);

  const isMono = theme.fontStyle === 'mono';
  const isClassic = theme.fontStyle === 'classic';
  const sheetFontClass = isMono ? 'font-mono' : isClassic ? 'font-serif' : '';
  const headingFontClass = isMono ? 'font-mono' : isClassic ? 'font-serif' : 'font-display';

  const statusText =
    invoice.status === 'paid'
      ? invoice.paidAt
        ? `Paid · ${formatDisplayDate(invoice.paidAt)}`
        : 'Paid in full'
      : overdue
        ? 'Sent · Overdue'
        : invoice.status === 'sent'
          ? 'Sent · Awaiting payment'
          : 'Draft';

  const statusColor =
    invoice.status === 'paid'
      ? p.isDarkBg
        ? '#34D399'
        : '#15803D'
      : overdue
        ? p.isDarkBg
          ? '#F87171'
          : '#DC2626'
        : invoice.status === 'sent'
          ? p.isDarkBg
            ? '#FBBF24'
            : '#B45309'
          : p.textMuted;

  const clientContactLine = [invoice.clientEmail.trim(), invoice.clientPhone.trim()]
    .filter(Boolean)
    .join(' · ');

  const isBanner = theme.headerStyle === 'banner';
  const isBoxed = theme.headerStyle === 'boxed';
  const isLeftStripe = theme.headerStyle === 'left-stripe';
  const isEditorial = theme.headerStyle === 'editorial';
  const isAccentBar = theme.headerStyle === 'accent-bar';

  return (
    <div id="invoice-print-wrapper" className="w-full flex justify-center">
      <article
        id="invoice-print-sheet"
        aria-label="Live print-ready invoice preview"
        className={`relative w-full max-w-[720px] shadow-sm rounded-lg min-h-[820px] flex flex-col justify-between overflow-hidden ${sheetFontClass}`}
        style={{
          backgroundColor: p.bg,
          color: p.text,
          border: `1px solid ${p.border}`,
        }}
      >
        {/* Left Vertical Accent Stripe Motif */}
        {isLeftStripe && (
          <div
            aria-hidden="true"
            className="absolute left-0 top-0 bottom-0 w-2.5"
            style={{ backgroundColor: p.accent }}
          />
        )}

        {/* Full-Width Colored Banner Header */}
        {isBanner && (
          <header
            className="px-6 py-7 sm:px-11 sm:py-9 flex flex-col sm:flex-row sm:items-start justify-between gap-6"
            style={{ backgroundColor: p.accent, color: p.accentContrast }}
          >
            <div className="space-y-2.5 max-w-[340px]">
              {logoDataUrl && (
                <div className="inline-flex bg-white/95 rounded-md p-1.5">
                  <img
                    src={logoDataUrl}
                    alt="Business logo"
                    referrerPolicy="no-referrer"
                    className="h-9 w-auto max-w-[150px] object-contain"
                  />
                </div>
              )}
              <div>
                {theme.industryBadge && (
                  <div className="text-[10px] font-semibold uppercase tracking-widest opacity-85 mb-1">
                    {theme.industryBadge}
                  </div>
                )}
                <h2 className={`text-lg font-bold tracking-tight ${headingFontClass}`}>
                  {invoice.fromName.trim() || 'Your Business Name'}
                </h2>
                {invoice.fromAddress.trim() && (
                  <p className="mt-1 text-xs leading-relaxed opacity-85 whitespace-pre-line">
                    {invoice.fromAddress}
                  </p>
                )}
                {(invoice.fromEmail.trim() || invoice.fromPhone.trim()) && (
                  <p className="mt-1 text-xs opacity-80">
                    {[invoice.fromEmail.trim(), invoice.fromPhone.trim()]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {invoice.fromTaxId.trim() && (
                  <p className="mt-0.5 text-xs font-mono opacity-80">{invoice.fromTaxId}</p>
                )}
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <div className={`text-2xl font-bold tracking-tight ${headingFontClass}`}>
                {theme.documentTitle || 'Invoice'}
              </div>
              <div className="mt-1 text-sm font-mono font-medium opacity-90 tabular-nums">
                {invoice.invoiceNumber.trim() || 'INV-001'}
              </div>
              <div className="mt-2 inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-black/15">
                {statusText}
              </div>
            </div>
          </header>
        )}

        {/* Main Content Container */}
        <div
          className={`flex-1 flex flex-col justify-between px-6 sm:px-11 ${
            isBanner ? 'py-7 sm:py-9' : 'py-8 sm:py-12'
          } ${isLeftStripe ? 'pl-8 sm:pl-14' : ''}`}
        >
          <div>
            {/* Non-Banner Headers */}
            {!isBanner && (
              <>
                {isAccentBar && (
                  <div
                    className="w-12 h-1.5 rounded-full mb-6"
                    style={{ backgroundColor: p.accent }}
                    aria-hidden="true"
                  />
                )}
                {isEditorial && (
                  <div
                    className="w-full mb-6"
                    style={{ borderTop: `2.5px solid ${p.accent}` }}
                    aria-hidden="true"
                  />
                )}

                <header
                  className={`flex flex-col sm:flex-row sm:items-start justify-between gap-6 ${
                    isBoxed ? 'p-5 rounded-xl mb-2' : 'pb-7'
                  }`}
                  style={
                    isBoxed
                      ? { backgroundColor: p.surface, border: `1.5px solid ${p.accent}` }
                      : { borderBottom: `1px solid ${p.border}` }
                  }
                >
                  <div className="space-y-2.5 max-w-[340px]">
                    {logoDataUrl && (
                      <img
                        src={logoDataUrl}
                        alt="Business logo"
                        referrerPolicy="no-referrer"
                        className="h-10 w-auto max-w-[160px] object-contain"
                      />
                    )}
                    <div>
                      {theme.industryBadge && (
                        <div
                          className="text-[10px] font-bold uppercase tracking-widest mb-1"
                          style={{ color: p.accent }}
                        >
                          {theme.industryBadge}
                        </div>
                      )}
                      <h2 className={`text-lg font-semibold tracking-tight ${headingFontClass}`}>
                        {invoice.fromName.trim() || 'Your Business Name'}
                      </h2>
                      {invoice.fromAddress.trim() && (
                        <p
                          className="mt-1 text-xs leading-relaxed whitespace-pre-line"
                          style={{ color: p.textSubtle }}
                        >
                          {invoice.fromAddress}
                        </p>
                      )}
                      {(invoice.fromEmail.trim() || invoice.fromPhone.trim()) && (
                        <p className="mt-1 text-xs" style={{ color: p.textMuted }}>
                          {[invoice.fromEmail.trim(), invoice.fromPhone.trim()]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      {invoice.fromTaxId.trim() && (
                        <p className="mt-0.5 text-xs font-mono" style={{ color: p.textMuted }}>
                          {invoice.fromTaxId}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div
                      className={`text-2xl font-bold tracking-tight ${headingFontClass}`}
                      style={{ color: isEditorial ? p.text : p.accent }}
                    >
                      {theme.documentTitle || 'Invoice'}
                    </div>
                    <div
                      className="mt-1 text-sm font-mono font-medium tabular-nums"
                      style={{ color: p.textSubtle }}
                    >
                      {invoice.invoiceNumber.trim() || 'INV-001'}
                    </div>
                    <div className="mt-2 text-xs font-semibold" style={{ color: statusColor }}>
                      {statusText}
                    </div>
                  </div>
                </header>
              </>
            )}

            {/* Bill To + Dates */}
            <section
              className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-7"
              style={{ borderBottom: `1px solid ${p.border}` }}
            >
              <div>
                <div
                  className="text-[11px] font-semibold uppercase tracking-wide mb-2"
                  style={{ color: p.accent }}
                >
                  Bill to
                </div>
                <div className="text-sm font-semibold">{customerHeadline}</div>
                {invoice.clientName.trim() && invoice.clientCompany.trim() && (
                  <div className="text-xs mt-0.5" style={{ color: p.textSubtle }}>
                    {invoice.clientCompany}
                  </div>
                )}
                {clientContactLine && (
                  <div className="text-xs mt-0.5" style={{ color: p.textMuted }}>
                    {clientContactLine}
                  </div>
                )}
                {invoice.clientAddress.trim() && (
                  <p
                    className="mt-1.5 text-xs leading-relaxed whitespace-pre-line"
                    style={{ color: p.textSubtle }}
                  >
                    {invoice.clientAddress}
                  </p>
                )}
              </div>

              <div className="sm:pl-6">
                <dl className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-4">
                    <dt style={{ color: p.textMuted }}>Issue date</dt>
                    <dd className="font-mono tabular-nums">{formatDisplayDate(invoice.issueDate)}</dd>
                  </div>
                  {invoice.includeDueDate !== false && invoice.dueDate && (
                    <>
                      <div className="flex items-center justify-between gap-4">
                        <dt style={{ color: p.textMuted }}>Due date</dt>
                        <dd
                          className={`font-mono tabular-nums ${overdue ? 'font-semibold' : ''}`}
                          style={{ color: overdue ? (p.isDarkBg ? '#F87171' : '#DC2626') : p.text }}
                        >
                          {formatDisplayDate(invoice.dueDate)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt style={{ color: p.textMuted }}>Payment terms</dt>
                        <dd>{invoice.paymentTerms || 'Net 15'}</dd>
                      </div>
                    </>
                  )}
                  <div
                    className="flex items-center justify-between gap-4 pt-2 mt-2"
                    style={{ borderTop: `1px solid ${p.border}` }}
                  >
                    <dt className="font-medium" style={{ color: p.textSubtle }}>
                      {invoice.status === 'paid' ? 'Amount paid' : 'Balance due'}
                    </dt>
                    <dd
                      className="font-mono text-sm font-bold tabular-nums"
                      style={{ color: p.accent }}
                    >
                      {formatCurrency(totals.total, invoice.currency)}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Line Items Table */}
            <section className="pt-6">
              <div
                className={theme.tableStyle === 'bordered' ? 'rounded-lg overflow-hidden' : ''}
                style={
                  theme.tableStyle === 'bordered' ? { border: `1px solid ${p.border}` } : undefined
                }
              >
                <table className="w-full border-collapse">
                  <thead>
                    <tr
                      className="text-left text-[11px] font-semibold uppercase tracking-wide"
                      style={{
                        backgroundColor: p.surface,
                        color: p.textSubtle,
                        borderBottom: `1px solid ${p.border}`,
                      }}
                    >
                      <th className="py-2.5 px-3 font-semibold">Description</th>
                      <th className="py-2.5 px-3 text-right font-semibold w-14">Qty</th>
                      <th className="py-2.5 px-3 text-right font-semibold w-24">Rate</th>
                      <th className="py-2.5 px-3 text-right font-semibold w-28">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs">
                    {invoice.items.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center"
                          style={{ color: p.textMuted }}
                        >
                          Add line items on the left to populate this invoice.
                        </td>
                      </tr>
                    ) : (
                      invoice.items.map((item, idx) => {
                        const qty = Math.max(0, Number(item.quantity) || 0);
                        const rate = Math.max(0, Number(item.rate) || 0);
                        const lineAmount = qty * rate;
                        const rowBg =
                          theme.tableStyle === 'striped' && idx % 2 === 1
                            ? p.stripe
                            : 'transparent';
                        const cellBorder =
                          theme.tableStyle === 'bordered'
                            ? { borderRight: `1px solid ${p.border}` }
                            : undefined;

                        return (
                          <tr
                            key={item.id}
                            className="align-top"
                            style={{
                              backgroundColor: rowBg,
                              borderBottom: `1px solid ${p.border}`,
                            }}
                          >
                            <td className="py-3.5 px-3 leading-relaxed" style={cellBorder}>
                              {item.description.trim() || (
                                <span style={{ color: p.textMuted }}>Untitled service item</span>
                              )}
                            </td>
                            <td
                              className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap"
                              style={{ color: p.textSubtle, ...cellBorder }}
                            >
                              {qty}
                            </td>
                            <td
                              className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap"
                              style={{ color: p.textSubtle, ...cellBorder }}
                            >
                              {formatCurrency(rate, invoice.currency)}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono font-medium tabular-nums whitespace-nowrap">
                              {formatCurrency(lineAmount, invoice.currency)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="mt-6 flex justify-end">
                <div className="w-full sm:w-72 space-y-2 text-xs">
                  <div className="flex items-center justify-between" style={{ color: p.textSubtle }}>
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums" style={{ color: p.text }}>
                      {formatCurrency(totals.subtotal, invoice.currency)}
                    </span>
                  </div>

                  {totals.discountAmount > 0 && (
                    <div
                      className="flex items-center justify-between"
                      style={{ color: p.textSubtle }}
                    >
                      <span>
                        {invoice.discountType === 'percent'
                          ? `Discount (${invoice.discountValue}%)`
                          : 'Discount'}
                      </span>
                      <span className="font-mono tabular-nums" style={{ color: p.text }}>
                        -{formatCurrency(totals.discountAmount, invoice.currency)}
                      </span>
                    </div>
                  )}

                  {invoice.taxRate > 0 && (
                    <div
                      className="flex items-center justify-between"
                      style={{ color: p.textSubtle }}
                    >
                      <span>
                        {invoice.taxLabel.trim() || 'Tax'} ({invoice.taxRate}%)
                      </span>
                      <span className="font-mono tabular-nums" style={{ color: p.text }}>
                        {formatCurrency(totals.taxAmount, invoice.currency)}
                      </span>
                    </div>
                  )}

                  <div
                    className="pt-3 mt-3 flex items-baseline justify-between"
                    style={{ borderTop: `2px solid ${p.accent}` }}
                  >
                    <span className="text-sm font-semibold">
                      {invoice.status === 'paid' ? 'Total paid' : 'Total due'}
                    </span>
                    <span
                      className="text-lg font-mono font-bold tabular-nums"
                      style={{ color: p.accent }}
                    >
                      {formatCurrency(totals.total, invoice.currency)}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Footer Notes & Brand Credit */}
          <footer className="mt-10 pt-6" style={{ borderTop: `1px solid ${p.border}` }}>
            {invoice.notes.trim() ? (
              <div>
                <div
                  className="text-[11px] font-semibold uppercase tracking-wide mb-1.5"
                  style={{ color: p.accent }}
                >
                  Notes &amp; payment instructions
                </div>
                <p
                  className="text-xs leading-relaxed whitespace-pre-line"
                  style={{ color: p.textSubtle }}
                >
                  {invoice.notes}
                </p>
              </div>
            ) : (
              <p className="text-xs" style={{ color: p.textMuted }}>
                Thank you for your business. Reference {invoice.invoiceNumber || 'this invoice'} with
                your payment.
              </p>
            )}

            <div
              className="mt-6 pt-3.5 flex items-center justify-center gap-2 text-[10.5px] tracking-wide"
              style={{ borderTop: `1px dashed ${p.border}`, color: p.textMuted }}
            >
              <span
                aria-hidden="true"
                className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: p.accent }}
              />
              <span>
                Powered by <span className="font-semibold" style={{ color: p.textSubtle }}>Invoice App</span>
                {' · '}
                <span className="font-bold tracking-wider" style={{ color: p.text }}>
                  {APP_CREATOR_NAME}
                </span>
              </span>
            </div>
          </footer>
        </div>
      </article>
    </div>
  );
};
