import React, { useEffect, useState } from 'react';
import { Check, Download, Palette, Upload, X } from 'lucide-react';
import {
  BusinessProfile,
  CURRENCY_META,
  CurrencyCode,
  FIELD_LIMITS,
  PAYMENT_TERMS_OPTIONS,
  VALID_CURRENCIES,
} from '../types/invoice';
import { InvoiceThemeConfig } from '../types/theme';

interface BusinessProfileModalProps {
  profile: BusinessProfile;
  logoDataUrl: string | null;
  invoiceCount: number;
  currentTheme: InvoiceThemeConfig;
  onOpenThemes: () => void;
  onSaveProfile: (next: BusinessProfile) => void;
  onUploadLogo: (file: File) => void;
  onRemoveLogo: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onClose: () => void;
}

export const BusinessProfileModal: React.FC<BusinessProfileModalProps> = ({
  profile,
  logoDataUrl,
  invoiceCount,
  currentTheme,
  onOpenThemes,
  onSaveProfile,
  onUploadLogo,
  onRemoveLogo,
  onExportBackup,
  onImportBackup,
  onClose,
}) => {
  const [draft, setDraft] = useState<BusinessProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
    setSavedNotice(true);
    window.setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 650);
  };

  const inputBase =
    'w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-xs p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="business-modal-title"
        className="w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="business-modal-title" className="text-base font-semibold text-slate-900">
              Business details &amp; offline backup
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stored locally on your device—no account required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close business settings"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
          {/* Invoice Themes */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Invoice themes</h3>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                <span>Current:</span>
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                  style={{ backgroundColor: currentTheme.accentColor }}
                />
                <span className="font-medium text-slate-700">{currentTheme.name}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenThemes}
              className="min-h-[38px] inline-flex items-center justify-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Palette className="w-3.5 h-3.5" />
              Themes
            </button>
          </div>

          {/* Logo */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Studio logo</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Printed on your invoices and exported PDFs.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {logoDataUrl && (
                <div className="relative">
                  <img
                    src={logoDataUrl}
                    alt="Studio logo"
                    referrerPolicy="no-referrer"
                    className="h-10 w-auto max-w-[130px] object-contain border border-slate-200 rounded-lg p-1 bg-white"
                  />
                  <button
                    type="button"
                    onClick={onRemoveLogo}
                    aria-label="Remove logo"
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                {logoDataUrl ? 'Change logo' : 'Upload logo'}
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
            </div>
          </div>

          {/* Sender Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Your name / Business name
              </label>
              <input
                type="text"
                value={draft.businessName}
                maxLength={FIELD_LIMITS.name}
                onChange={(e) => setDraft({ ...draft, businessName: e.target.value })}
                className={inputBase}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={draft.businessEmail}
                maxLength={FIELD_LIMITS.email}
                onChange={(e) => setDraft({ ...draft, businessEmail: e.target.value })}
                className={inputBase}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Phone
              </label>
              <input
                type="text"
                value={draft.businessPhone}
                maxLength={FIELD_LIMITS.phone}
                onChange={(e) => setDraft({ ...draft, businessPhone: e.target.value })}
                className={inputBase}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Tax ID / EIN / VAT
              </label>
              <input
                type="text"
                value={draft.businessTaxId}
                maxLength={FIELD_LIMITS.taxId}
                onChange={(e) => setDraft({ ...draft, businessTaxId: e.target.value })}
                className={inputBase}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Address
              </label>
              <textarea
                rows={2}
                value={draft.businessAddress}
                maxLength={FIELD_LIMITS.address}
                onChange={(e) => setDraft({ ...draft, businessAddress: e.target.value })}
                className={`${inputBase} resize-y`}
              />
            </div>
          </div>

          {/* Defaults */}
          <div className="pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Default currency
              </label>
              <select
                value={draft.defaultCurrency}
                onChange={(e) =>
                  setDraft({ ...draft, defaultCurrency: e.target.value as CurrencyCode })
                }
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
                Default payment terms
              </label>
              <select
                value={draft.defaultPaymentTerms}
                onChange={(e) => setDraft({ ...draft, defaultPaymentTerms: e.target.value })}
                className={inputBase}
              >
                {PAYMENT_TERMS_OPTIONS.map((t) => (
                  <option key={t.label} value={t.label}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Default tax label
              </label>
              <input
                type="text"
                value={draft.defaultTaxLabel}
                maxLength={FIELD_LIMITS.taxLabel}
                onChange={(e) => setDraft({ ...draft, defaultTaxLabel: e.target.value })}
                className={inputBase}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Default tax rate (%)
              </label>
              <input
                type="number"
                min="0"
                max={100}
                step="any"
                value={draft.defaultTaxRate === 0 ? '' : draft.defaultTaxRate}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  setDraft({
                    ...draft,
                    defaultTaxRate: Number.isFinite(n) && n >= 0 ? Math.min(100, n) : 0,
                  });
                }}
                className={`${inputBase} font-mono text-right tabular-nums`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Default payment notes
              </label>
              <textarea
                rows={2}
                value={draft.defaultNotes}
                maxLength={FIELD_LIMITS.profileNotes}
                onChange={(e) => setDraft({ ...draft, defaultNotes: e.target.value })}
                className={`${inputBase} resize-y`}
              />
            </div>
          </div>

          {/* Offline Backup & Restore */}
          <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Device data backup</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Export or restore all {invoiceCount} saved invoices as an offline backup file.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onExportBackup}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export backup
              </button>
              <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                Restore
                <input
                  type="file"
                  accept="application/json"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportBackup(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <Check className="w-4 h-4" />
                Saved
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Save defaults
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
