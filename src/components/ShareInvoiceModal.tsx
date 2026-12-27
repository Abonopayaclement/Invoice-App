import React, { useState } from 'react';
import {
  Download,
  FileText,
  Image as ImageIcon,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { buildInvoiceImageFile, exportInvoiceToImage } from '../lib/imageExport';
import { buildInvoicePdfFile, exportInvoiceToPdf } from '../lib/pdfExport';
import {
  buildInvoiceShareMessage,
  calculateInvoiceTotals,
  formatCurrency,
  getInvoiceDisplayName,
  getInvoiceFileName,
  InvoiceRecord,
} from '../types/invoice';

interface ShareInvoiceModalProps {
  invoice: InvoiceRecord;
  logoDataUrl: string | null;
  onClose: () => void;
  onMarkSent: (invoice: InvoiceRecord) => void;
  onNotify: (message: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const ShareInvoiceModal: React.FC<ShareInvoiceModalProps> = ({
  invoice,
  logoDataUrl,
  onClose,
  onMarkSent,
  onNotify,
}) => {
  const [markAsSent, setMarkAsSent] = useState(invoice.status === 'draft');
  const [busyAction, setBusyAction] = useState<'share-image' | 'share-pdf' | 'save-image' | null>(
    null
  );
  const [fallbackNote, setFallbackNote] = useState<string | null>(null);

  const customerName = getInvoiceDisplayName(invoice);
  const pdfFileName = getInvoiceFileName(invoice, 'pdf');
  const pngFileName = getInvoiceFileName(invoice, 'png');
  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const maybeMarkSent = () => {
    if (markAsSent && invoice.status === 'draft') {
      onMarkSent(invoice);
    }
  };

  const triggerSystemShare = async (format: 'image' | 'pdf') => {
    setBusyAction(format === 'image' ? 'share-image' : 'share-pdf');
    setFallbackNote(null);

    try {
      const { file, fileName } =
        format === 'image'
          ? await buildInvoiceImageFile(invoice, { logoDataUrl })
          : buildInvoicePdfFile(invoice, { logoDataUrl });

      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      const isPaid = invoice.status === 'paid';
      const shareTitle = `${isPaid ? 'Receipt' : 'Invoice'} — ${customerName}`;
      const shareText = buildInvoiceShareMessage(invoice);

      if (typeof nav.share === 'function') {
        const canShareFileWithText =
          typeof nav.canShare !== 'function' ||
          nav.canShare({ files: [file], title: shareTitle, text: shareText });
        const canShareFileOnly =
          typeof nav.canShare !== 'function' || nav.canShare({ files: [file] });

        if (canShareFileWithText) {
          try {
            await nav.share({
              title: shareTitle,
              text: shareText,
              files: [file],
            });
            maybeMarkSent();
            onNotify(`Shared "${fileName}"`, 'success');
            onClose();
            return;
          } catch (firstErr) {
            const errName = firstErr instanceof Error ? firstErr.name : '';
            if (errName === 'AbortError') return;
            // Some mobile browsers reject combining text + files; retry sharing the file directly
            if (canShareFileOnly) {
              await nav.share({
                title: shareTitle,
                files: [file],
              });
              maybeMarkSent();
              onNotify(`Shared "${fileName}"`, 'success');
              onClose();
              return;
            }
            throw firstErr;
          }
        } else if (canShareFileOnly) {
          await nav.share({
            title: shareTitle,
            files: [file],
          });
          maybeMarkSent();
          onNotify(`Shared "${fileName}"`, 'success');
          onClose();
          return;
        }
      }

      // Do NOT auto-download on Share click; let the user choose Save below if needed
      setFallbackNote(
        `Direct app sharing (WhatsApp, Bluetooth, Facebook, etc.) is blocked in this browser window. Open Invoice App directly in Chrome/Safari or your installed app to share directly, or use "${format === 'image' ? 'Save as Image' : 'Save as PDF'}" below.`
      );
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name !== 'AbortError') {
        setFallbackNote(
          `Direct app sharing couldn't open in this browser view. Open Invoice App directly in your phone browser or installed app, or use "${format === 'image' ? 'Save as Image' : 'Save as PDF'}" below.`
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveImage = async () => {
    setBusyAction('save-image');
    try {
      const savedName = await exportInvoiceToImage(invoice, { logoDataUrl });
      onNotify(`Saved image as "${savedName}"`, 'success');
    } catch {
      onNotify('Could not save invoice image.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSavePdf = () => {
    const savedName = exportInvoiceToPdf(invoice, { logoDataUrl });
    onNotify(`Saved PDF as "${savedName}"`, 'success');
  };

  const handlePrint = () => {
    onClose();
    window.setTimeout(() => window.print(), 120);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-xs p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="share-dialog-title"
              className="text-base font-semibold text-slate-900 truncate"
            >
              Share invoice
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {customerName}
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="font-mono">{invoice.invoiceNumber}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                {formatCurrency(totals.total, invoice.currency)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share options"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Native OS Share Section */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-900">
              Share to WhatsApp, Bluetooth, Facebook &amp; other apps
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => triggerSystemShare('image')}
              className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 bg-blue-700 text-white rounded-xl hover:bg-blue-800 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              <span className="flex items-center gap-3 text-left min-w-0">
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">
                    {busyAction === 'share-image' ? 'Preparing image...' : 'Share as Image'}
                  </span>
                  <span className="block text-[11px] text-blue-100 truncate">
                    {pngFileName}
                  </span>
                </span>
              </span>
              <Share2 className="w-4 h-4 shrink-0 opacity-90" />
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => triggerSystemShare('pdf')}
              className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              <span className="flex items-center gap-3 text-left min-w-0">
                <FileText className="w-4 h-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">
                    {busyAction === 'share-pdf' ? 'Preparing PDF...' : 'Share as PDF'}
                  </span>
                  <span className="block text-[11px] text-slate-300 truncate">
                    {pdfFileName}
                  </span>
                </span>
              </span>
              <Share2 className="w-4 h-4 shrink-0 opacity-90" />
            </button>

            {fallbackNote && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
                {fallbackNote}
              </p>
            )}
          </div>

          {/* Save Directly to Device Section */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="text-xs font-semibold text-slate-900">
              Save directly to this device
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleSaveImage}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-blue-700" />
                {busyAction === 'save-image' ? 'Saving...' : 'Save as Image'}
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleSavePdf}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-slate-700" />
                Save as PDF
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print invoice
            </button>
          </div>

          {/* Optional Auto-Mark as Sent */}
          {invoice.status === 'draft' && (
            <label className="flex items-center gap-2.5 pt-2 border-t border-slate-100 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={markAsSent}
                onChange={(e) => setMarkAsSent(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Mark as Sent after sharing</span>
            </label>
          )}
        </div>
      </div>
    </div>
  );
};
