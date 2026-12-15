import React from 'react';
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getInvoiceDisplayName,
  InvoiceRecord,
  isInvoiceOverdue,
} from '../types/invoice';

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

  const overdue = isInvoiceOverdue(invoice);
  const isMono = invoice.template === 'mono';
  const isEditorial = invoice.template === 'editorial';
  const customerHeadline = getInvoiceDisplayName(invoice);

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

  const statusColorClass =
    invoice.status === 'paid'
      ? 'text-emerald-700'
      : overdue
        ? 'text-red-600'
        : invoice.status === 'sent'
          ? 'text-amber-700'
          : 'text-slate-500';

  const clientContactLine = [invoice.clientEmail.trim(), invoice.clientPhone.trim()]
    .filter(Boolean)
    .join(' · ');

  return (
    <div id="invoice-print-wrapper" className="w-full flex justify-center">
      <article
        id="invoice-print-sheet"
        aria-label="Live print-ready invoice preview"
        className={`w-full max-w-[720px] bg-white text-slate-900 border border-slate-200/90 shadow-sm rounded-lg px-6 py-8 sm:px-11 sm:py-12 min-h-[820px] flex flex-col justify-between ${
          isMono ? 'font-mono' : ''
        }`}
      >
        <div>
          {invoice.template === 'swiss' && (
            <div className="w-11 h-1 bg-blue-700 mb-6" aria-hidden="true" />
          )}
          {isEditorial && (
            <div className="w-full border-t-2 border-slate-900 mb-6" aria-hidden="true" />
          )}

          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-7 border-b border-slate-200">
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
                <h2
                  className={`text-lg font-semibold tracking-tight text-slate-900 ${
                    isMono ? 'font-mono' : 'font-display'
                  }`}
                >
                  {invoice.fromName.trim() || 'Your Business Name'}
                </h2>
                {invoice.fromAddress.trim() && (
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                    {invoice.fromAddress}
                  </p>
                )}
                {(invoice.fromEmail.trim() || invoice.fromPhone.trim()) && (
                  <p className="mt-1 text-xs text-slate-500">
                    {[invoice.fromEmail.trim(), invoice.fromPhone.trim()]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {invoice.fromTaxId.trim() && (
                  <p className="mt-0.5 text-xs font-mono text-slate-500">
                    {invoice.fromTaxId}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <div
                className={`text-2xl font-bold tracking-tight text-slate-900 ${
                  isMono ? 'font-mono tracking-normal' : 'font-display'
                }`}
              >
                Invoice
              </div>
              <div className="mt-1 text-sm font-mono font-medium text-slate-700 tabular-nums">
                {invoice.invoiceNumber.trim() || 'INV-001'}
              </div>
              <div className={`mt-2 text-xs font-medium ${statusColorClass}`}>
                {statusText}
              </div>
            </div>
          </header>

          {/* Bill To (Customer Name First) + Dates */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-7 border-b border-slate-200">
            <div>
              <div className="text-[11px] font-semibold tracking-wide text-slate-400 mb-2">
                Bill to
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {customerHeadline}
              </div>
              {invoice.clientName.trim() && invoice.clientCompany.trim() && (
                <div className="text-xs text-slate-700 mt-0.5">{invoice.clientCompany}</div>
              )}
              {clientContactLine && (
                <div className="text-xs text-slate-500 mt-0.5">{clientContactLine}</div>
              )}
              {invoice.clientAddress.trim() && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                  {invoice.clientAddress}
                </p>
              )}
            </div>

            <div className="sm:pl-6">
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Issue date</dt>
                  <dd className="font-mono text-slate-900 tabular-nums">
                    {formatDisplayDate(invoice.issueDate)}
                  </dd>
                </div>
                {invoice.includeDueDate !== false && invoice.dueDate && (
                  <>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-slate-500">Due date</dt>
                      <dd
                        className={`font-mono tabular-nums ${
                          overdue ? 'text-red-600 font-semibold' : 'text-slate-900'
                        }`}
                      >
                        {formatDisplayDate(invoice.dueDate)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-slate-500">Payment terms</dt>
                      <dd className="text-slate-900">{invoice.paymentTerms || 'Net 15'}</dd>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between gap-4 pt-2 mt-2 border-t border-slate-100">
                  <dt className="font-medium text-slate-700">
                    {invoice.status === 'paid' ? 'Amount paid' : 'Balance due'}
                  </dt>
                  <dd className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(totals.total, invoice.currency)}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Line Items Table */}
          <section className="pt-6">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">Description</th>
                  <th className="py-2.5 px-3 text-right font-semibold w-14">Qty</th>
                  <th className="py-2.5 px-3 text-right font-semibold w-24">Rate</th>
                  <th className="py-2.5 pl-3 text-right font-semibold w-28">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {invoice.items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Add line items on the left to populate this invoice.
                    </td>
                  </tr>
                ) : (
                  invoice.items.map((item) => {
                    const qty = Math.max(0, Number(item.quantity) || 0);
                    const rate = Math.max(0, Number(item.rate) || 0);
                    const lineAmount = qty * rate;
                    return (
                      <tr key={item.id} className="align-top">
                        <td className="py-3.5 pr-3 text-slate-900 leading-relaxed">
                          {item.description.trim() || (
                            <span className="text-slate-400">Untitled service item</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {qty}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {formatCurrency(rate, invoice.currency)}
                        </td>
                        <td className="py-3.5 pl-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(lineAmount, invoice.currency)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Totals */}
            <div className="mt-6 flex justify-end">
              <div className="w-full sm:w-72 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {formatCurrency(totals.subtotal, invoice.currency)}
                  </span>
                </div>

                {totals.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      {invoice.discountType === 'percent'
                        ? `Discount (${invoice.discountValue}%)`
                        : 'Discount'}
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      -{formatCurrency(totals.discountAmount, invoice.currency)}
                    </span>
                  </div>
                )}

                {invoice.taxRate > 0 && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      {invoice.taxLabel.trim() || 'Tax'} ({invoice.taxRate}%)
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {formatCurrency(totals.taxAmount, invoice.currency)}
                    </span>
                  </div>
                )}

                <div className="pt-3 mt-3 border-t border-slate-900 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    {invoice.status === 'paid' ? 'Total paid' : 'Total due'}
                  </span>
                  <span className="text-lg font-mono font-bold text-slate-900 tabular-nums">
                    {formatCurrency(totals.total, invoice.currency)}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer Notes */}
        <footer className="mt-10 pt-6 border-t border-slate-200">
          {invoice.notes.trim() ? (
            <div>
              <div className="text-[11px] font-semibold tracking-wide text-slate-400 mb-1.5">
                Notes & payment instructions
              </div>
              <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                {invoice.notes}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Thank you for your business. Reference {invoice.invoiceNumber || 'this invoice'} with your payment.
            </p>
          )}
        </footer>
      </article>
    </div>
  );
};
