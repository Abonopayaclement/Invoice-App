import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FilePlus2,
  RotateCcw,
  Search,
  Send,
  Share2,
} from 'lucide-react';
import {
  CurrencyCode,
  formatCurrency,
  formatDisplayDate,
  getInvoiceDisplayName,
  InvoiceRecord,
  InvoiceStatus,
  isInvoiceOverdue,
} from '../types/invoice';

interface InvoiceTrackerProps {
  invoices: InvoiceRecord[];
  defaultCurrency: CurrencyCode;
  onSelectInvoice: (invoice: InvoiceRecord) => void;
  onCreateNew: () => void;
  onUpdateStatus: (invoice: InvoiceRecord, nextStatus: InvoiceStatus) => void;
  onShareInvoice: (invoice: InvoiceRecord) => void;
  onExportPdf: (invoice: InvoiceRecord) => void;
}

type StatusFilter = 'all' | InvoiceStatus;
type SortKey = 'updated' | 'due' | 'amount' | 'customer';

export const InvoiceTracker: React.FC<InvoiceTrackerProps> = ({
  invoices,
  defaultCurrency,
  onSelectInvoice,
  onCreateNew,
  onUpdateStatus,
  onShareInvoice,
  onExportPdf,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('due');

  const metrics = useMemo(() => {
    let paidSum = 0;
    let sentSum = 0;
    let draftSum = 0;
    let paidCount = 0;
    let sentCount = 0;
    let draftCount = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
      if (inv.status === 'paid') {
        paidSum += inv.total;
        paidCount += 1;
      } else if (inv.status === 'sent') {
        sentSum += inv.total;
        sentCount += 1;
        if (isInvoiceOverdue(inv)) overdueCount += 1;
      } else {
        draftSum += inv.total;
        draftCount += 1;
      }
    }

    const billedTotal = paidSum + sentSum;
    const collectionPct = billedTotal > 0 ? Math.round((paidSum / billedTotal) * 100) : 0;

    return {
      paidSum,
      sentSum,
      draftSum,
      paidCount,
      sentCount,
      draftCount,
      overdueCount,
      collectionPct,
    };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result = invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      const customer = getInvoiceDisplayName(inv).toLowerCase();
      return (
        customer.includes(q) ||
        inv.clientCompany.toLowerCase().includes(q) ||
        inv.invoiceNumber.toLowerCase().includes(q)
      );
    });

    const sorted = [...result];
    sorted.sort((a, b) => {
      if (sortBy === 'amount') return b.total - a.total;
      if (sortBy === 'due') {
        const aDue = a.includeDueDate !== false && a.dueDate ? a.dueDate : '9999-99-99';
        const bDue = b.includeDueDate !== false && b.dueDate ? b.dueDate : '9999-99-99';
        return aDue.localeCompare(bDue);
      }
      if (sortBy === 'customer') {
        return getInvoiceDisplayName(a).localeCompare(getInvoiceDisplayName(b));
      }
      return b.updatedAtMs - a.updatedAtMs;
    });
    return sorted;
  }, [invoices, statusFilter, searchQuery, sortBy]);

  const primaryCurrency: CurrencyCode = invoices[0]?.currency ?? defaultCurrency;

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: invoices.length },
    { id: 'draft', label: 'Draft', count: metrics.draftCount },
    { id: 'sent', label: 'Sent', count: metrics.sentCount },
    { id: 'paid', label: 'Paid', count: metrics.paidCount },
  ];

  return (
    <div className="h-full overflow-y-auto bg-[#F6F7F9]">
      <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6 pb-24 md:pb-10">
        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Payment tracker
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Track Draft, Sent, Overdue, and Paid balances across all customers.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            New invoice
          </button>
        </div>

        {/* 4-Column Financial Summary Strip */}
        <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Paid revenue</div>
            <div className="mt-2 text-xl sm:text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(metrics.paidSum, primaryCurrency)}
            </div>
            <div className="mt-1.5 text-xs text-emerald-700 font-medium">
              {metrics.paidCount} settled
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Awaiting payment</div>
            <div className="mt-2 text-xl sm:text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(metrics.sentSum, primaryCurrency)}
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              <span>{metrics.sentCount} sent</span>
              {metrics.overdueCount > 0 && (
                <>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-red-600 font-medium">
                    {metrics.overdueCount} overdue
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Draft pipeline</div>
            <div className="mt-2 text-xl sm:text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(metrics.draftSum, primaryCurrency)}
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              {metrics.draftCount} unsent
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Collection rate</div>
            <div className="mt-2 text-xl sm:text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {metrics.collectionPct}%
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              Of sent invoices paid
            </div>
          </div>
        </div>

        {/* Status Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter tracker by status"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start overflow-x-auto max-w-full"
            >
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  <span className="ml-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search customer..."
                  aria-label="Search tracker"
                  className="w-full sm:w-56 min-h-[38px] pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort tracked invoices"
                className="min-h-[38px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
              >
                <option value="due">Due date</option>
                <option value="updated">Recently updated</option>
                <option value="amount">Highest amount</option>
                <option value="customer">Customer (A–Z)</option>
              </select>
            </div>
          </div>

          {invoices.length === 0 ? (
            <div className="px-6 py-16 text-center max-w-md mx-auto">
              <h2 className="text-base font-semibold text-slate-900">Nothing tracked yet</h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Create an invoice to start tracking Draft, Sent, and Paid payments offline.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-5 min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                Create invoice
              </button>
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm text-slate-600">No invoices match this status filter.</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                Show all invoices
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 pl-5 pr-3">Customer</th>
                    <th className="py-3 px-3 whitespace-nowrap">Due date</th>
                    <th className="py-3 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Amount</th>
                    <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Update &amp; Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredInvoices.map((inv) => {
                    const customerName = getInvoiceDisplayName(inv);
                    const overdue = isInvoiceOverdue(inv);

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Customer Name First + Ref below */}
                        <td className="py-3.5 pl-5 pr-3 max-w-[260px]">
                          <button
                            type="button"
                            onClick={() => onSelectInvoice(inv)}
                            className="text-left block w-full cursor-pointer group"
                          >
                            <div className="font-semibold text-slate-900 group-hover:text-blue-700 truncate transition-colors">
                              {customerName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              <span className="font-mono">{inv.invoiceNumber}</span>
                              {inv.clientCompany && inv.clientName && (
                                <>
                                  <span className="mx-1" aria-hidden="true">
                                    ·
                                  </span>
                                  <span>{inv.clientCompany}</span>
                                </>
                              )}
                            </div>
                          </button>
                        </td>

                        <td
                          className={`py-3.5 px-3 font-mono tabular-nums whitespace-nowrap ${
                            inv.includeDueDate === false || !inv.dueDate
                              ? 'text-slate-400 font-sans'
                              : overdue
                                ? 'text-red-600 font-semibold'
                                : 'text-slate-600'
                          }`}
                        >
                          {inv.includeDueDate !== false && inv.dueDate
                            ? formatDisplayDate(inv.dueDate)
                            : 'No due date'}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {inv.status === 'paid' && (
                            <span className="font-medium text-emerald-700">
                              Paid{inv.paidAt ? ` · ${formatDisplayDate(inv.paidAt)}` : ''}
                            </span>
                          )}
                          {inv.status === 'sent' && !overdue && (
                            <span className="font-medium text-amber-700">Sent</span>
                          )}
                          {inv.status === 'sent' && overdue && (
                            <span className="font-medium text-red-600">Sent · Overdue</span>
                          )}
                          {inv.status === 'draft' && (
                            <span className="font-medium text-slate-500">Draft</span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(inv.total, inv.currency)}
                        </td>

                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {inv.status === 'draft' && (
                              <button
                                type="button"
                                onClick={() => onUpdateStatus(inv, 'sent')}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-600 hover:text-blue-700 rounded-md transition-colors cursor-pointer"
                              >
                                <Send className="w-3 h-3" />
                                Mark sent
                              </button>
                            )}
                            {inv.status === 'sent' && (
                              <button
                                type="button"
                                onClick={() => onUpdateStatus(inv, 'paid')}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100/70 rounded-md transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark paid
                              </button>
                            )}
                            {inv.status === 'paid' && (
                              <button
                                type="button"
                                onClick={() => onUpdateStatus(inv, 'sent')}
                                title="Reopen as Sent"
                                className="min-h-[34px] inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Reopen
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onShareInvoice(inv)}
                              title={`Share invoice for ${customerName}`}
                              aria-label={`Share invoice for ${customerName}`}
                              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              Share
                            </button>

                            <button
                              type="button"
                              onClick={() => onExportPdf(inv)}
                              title={`Save PDF as ${customerName}.pdf`}
                              aria-label={`Save PDF for ${customerName}`}
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
