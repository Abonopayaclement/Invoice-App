import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  Pencil,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  formatCurrency,
  formatDisplayDate,
  getInvoiceDisplayName,
  InvoiceRecord,
  InvoiceStatus,
  isInvoiceOverdue,
} from '../types/invoice';

interface SavedInvoicesViewProps {
  invoices: InvoiceRecord[];
  onEditInvoice: (invoice: InvoiceRecord) => void;
  onCreateNew: () => void;
  onShareInvoice: (invoice: InvoiceRecord) => void;
  onDownloadPdf: (invoice: InvoiceRecord) => void;
  onDuplicate: (invoice: InvoiceRecord) => void;
  onDelete: (invoice: InvoiceRecord) => void;
}

type StatusFilter = 'all' | InvoiceStatus;
type SortKey = 'updated' | 'customer' | 'amount' | 'due';

export const SavedInvoicesView: React.FC<SavedInvoicesViewProps> = ({
  invoices,
  onEditInvoice,
  onCreateNew,
  onShareInvoice,
  onDownloadPdf,
  onDuplicate,
  onDelete,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let draft = 0;
    let sent = 0;
    let paid = 0;
    for (const inv of invoices) {
      if (inv.status === 'draft') draft += 1;
      else if (inv.status === 'sent') sent += 1;
      else if (inv.status === 'paid') paid += 1;
    }
    return { all: invoices.length, draft, sent, paid };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      const customer = getInvoiceDisplayName(inv).toLowerCase();
      return (
        customer.includes(q) ||
        inv.clientCompany.toLowerCase().includes(q) ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.clientEmail.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'customer') {
        return getInvoiceDisplayName(a).localeCompare(getInvoiceDisplayName(b));
      }
      if (sortBy === 'amount') return b.total - a.total;
      if (sortBy === 'due') {
        const aDue = a.includeDueDate !== false && a.dueDate ? a.dueDate : '9999-99-99';
        const bDue = b.includeDueDate !== false && b.dueDate ? b.dueDate : '9999-99-99';
        return aDue.localeCompare(bDue);
      }
      return b.updatedAtMs - a.updatedAtMs;
    });
    return sorted;
  }, [invoices, statusFilter, searchQuery, sortBy]);

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'draft', label: 'Drafts', count: counts.draft },
    { id: 'sent', label: 'Sent', count: counts.sent },
    { id: 'paid', label: 'Paid', count: counts.paid },
  ];

  return (
    <div className="h-full overflow-y-auto bg-[#F6F7F9]">
      <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6 pb-24 md:pb-10">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Saved invoices
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              All drafts, sent invoices, and past records stored offline on this device—saved under each customer&apos;s name.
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

        {/* Main Container */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Filters & Search */}
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter saved invoices"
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
                  placeholder="Search customer name or ref..."
                  aria-label="Search saved invoices"
                  className="w-full sm:w-64 min-h-[38px] pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort saved invoices"
                className="min-h-[38px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
              >
                <option value="updated">Newest saved</option>
                <option value="customer">Customer name (A–Z)</option>
                <option value="amount">Highest amount</option>
                <option value="due">Due date</option>
              </select>
            </div>
          </div>

          {/* List Body */}
          {invoices.length === 0 ? (
            <div className="px-6 py-16 text-center max-w-md mx-auto">
              <h2 className="text-base font-semibold text-slate-900">No saved invoices yet</h2>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                Create your first invoice and it will automatically appear here saved under your customer&apos;s name.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-6 min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                Create invoice
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm text-slate-600">No saved invoices match your search.</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((inv) => {
                const customerName = getInvoiceDisplayName(inv);
                const overdue = isInvoiceOverdue(inv);
                const isDeleting = confirmDeleteId === inv.id;

                return (
                  <li
                    key={inv.id}
                    className="px-4 py-4 sm:px-6 hover:bg-slate-50/75 transition-colors"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      {/* Left: Customer Name First + Metadata */}
                      <button
                        type="button"
                        onClick={() => onEditInvoice(inv)}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                            {customerName}
                          </span>
                          {inv.clientCompany && inv.clientName && (
                            <span className="text-xs text-slate-500">{inv.clientCompany}</span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-mono text-slate-600">{inv.invoiceNumber}</span>
                          {inv.includeDueDate !== false && inv.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                Due {formatDisplayDate(inv.dueDate)}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          {inv.status === 'paid' && (
                            <span className="font-medium text-emerald-700">Paid</span>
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
                        </div>
                      </button>

                      {/* Right: Amount + Action Buttons */}
                      <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                        <div className="text-sm sm:text-base font-mono font-semibold text-slate-900 tabular-nums md:mr-2">
                          {formatCurrency(inv.total, inv.currency)}
                        </div>

                        {isDeleting ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs text-slate-500">Delete?</span>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDelete(inv);
                              }}
                              className="min-h-[36px] px-3 py-1 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditInvoice(inv)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onShareInvoice(inv)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              Share
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadPdf(inv)}
                              title={`Save PDF as ${customerName}.pdf`}
                              aria-label={`Save PDF for ${customerName}`}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicate(inv)}
                              title="Duplicate invoice"
                              aria-label={`Duplicate invoice for ${customerName}`}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inv.id)}
                              title="Delete invoice"
                              aria-label={`Delete invoice for ${customerName}`}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
