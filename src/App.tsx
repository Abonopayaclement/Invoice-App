import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  BarChart3,
  Building2,
  FilePenLine,
  WifiOff,
} from 'lucide-react';
import appLogoImg from './assets/images/invoice-app-logo.png';
import { exportInvoiceToPdf } from './lib/pdfExport';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  BusinessProfile,
  calculateInvoiceTotals,
  createBlankInvoice,
  createStarterSampleInvoices,
  DEFAULT_PROFILE,
  generateNextInvoiceNumber,
  generateSafeId,
  getInvoiceDisplayName,
  getTodayISO,
  InvoiceRecord,
  InvoiceStatus,
  normalizeCurrency,
} from './types/invoice';
import {
  buildLineItemsFromTheme,
  InvoiceThemeConfig,
  resolveInvoiceTheme,
} from './types/theme';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoiceTracker } from './components/InvoiceTracker';
import { SavedInvoicesView } from './components/SavedInvoicesView';
import { ShareInvoiceModal } from './components/ShareInvoiceModal';
import { BusinessProfileModal } from './components/BusinessProfileModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ThemeStudioModal } from './components/ThemeStudioModal';

type ActiveTab = 'create' | 'tracker' | 'saved';

const STORAGE_INVOICES_KEY = 'ledgerline_offline_invoices_v2';
const STORAGE_PROFILE_KEY = 'ledgerline_offline_profile_v2';
const STORAGE_LOGO_KEY = 'ledgerline_studio_logo_v1';
const STORAGE_CUSTOM_THEMES_KEY = 'invoice_app_custom_themes_v1';

function loadStoredProfile(): BusinessProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      defaultCurrency: normalizeCurrency(parsed?.defaultCurrency),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadStoredInvoices(profile: BusinessProfile): InvoiceRecord[] {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_INVOICES_KEY) ??
      window.localStorage.getItem('ledgerline_local_invoices_v1');
    if (!raw) return createStarterSampleInvoices(profile);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => ({
        clientPhone: '',
        includeDueDate: item?.includeDueDate ?? true,
        ...item,
        currency: normalizeCurrency(item?.currency),
      }));
    }
    return createStarterSampleInvoices(profile);
  } catch {
    return createStarterSampleInvoices(profile);
  }
}

function loadStoredLogo(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_LOGO_KEY);
  } catch {
    return null;
  }
}

function loadStoredCustomThemes(): InvoiceThemeConfig[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_CUSTOM_THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [initialState] = useState(() => {
    const prof = loadStoredProfile();
    const list = loadStoredInvoices(prof);
    return {
      profile: prof,
      invoices: list,
      activeInvoice: list[0] ?? createBlankInvoice(prof, []),
    };
  });

  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<ActiveTab>('create');
  const [profile, setProfile] = useState<BusinessProfile>(initialState.profile);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(initialState.invoices);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord>(initialState.activeInvoice);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(() => loadStoredLogo());
  const [customThemes, setCustomThemes] = useState<InvoiceThemeConfig[]>(() =>
    loadStoredCustomThemes()
  );

  const [isDirty, setIsDirty] = useState(false);
  const [shareTarget, setShareTarget] = useState<InvoiceRecord | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'neutral' | 'success' | 'error' } | null>(
    null
  );

  const showToast = useCallback((text: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist all invoices automatically on-device for 100% offline use
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_INVOICES_KEY, JSON.stringify(invoices));
    } catch {
      // Storage unavailable or full
    }
  }, [invoices]);

  // Persist profile defaults on-device
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Storage unavailable
    }
  }, [profile]);

  // Persist user-created custom themes on-device
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_THEMES_KEY, JSON.stringify(customThemes));
    } catch {
      // Storage unavailable
    }
  }, [customThemes]);

  const upsertInvoiceToList = useCallback((record: InvoiceRecord): InvoiceRecord => {
    const now = Date.now();
    const normalized: InvoiceRecord = {
      ...record,
      invoiceNumber: record.invoiceNumber.trim() || 'INV-001',
      paidAt: record.status === 'paid' ? record.paidAt || getTodayISO() : '',
      updatedAtMs: now,
    };

    setInvoices((prev) => {
      const exists = prev.some((inv) => inv.id === normalized.id);
      const next = exists
        ? prev.map((inv) => (inv.id === normalized.id ? normalized : inv))
        : [normalized, ...prev];
      return next.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    });

    return normalized;
  }, []);

  const handleSaveActiveInvoice = () => {
    const saved = upsertInvoiceToList(activeInvoice);
    setActiveInvoice(saved);
    setIsDirty(false);
    const customerName = getInvoiceDisplayName(saved);
    showToast(`Saved invoice for ${customerName}`, 'success');
  };

  const handleCreateNewBlank = () => {
    const fresh = createBlankInvoice(profile, invoices);
    setActiveInvoice(fresh);
    setIsDirty(true);
    setActiveTab('create');
  };

  const handleEditInvoice = (inv: InvoiceRecord) => {
    setActiveInvoice(inv);
    setIsDirty(false);
    setActiveTab('create');
  };

  const handleEditorChange = (updated: InvoiceRecord) => {
    setActiveInvoice(updated);
    setIsDirty(true);
  };

  const handleOpenShareFromEditor = () => {
    // Automatically save current edits before sharing so Saved Invoices & Tracker stay in sync
    const saved = upsertInvoiceToList(activeInvoice);
    setActiveInvoice(saved);
    setIsDirty(false);
    setShareTarget(saved);
  };

  const handleExportPdf = (inv: InvoiceRecord) => {
    const fileName = exportInvoiceToPdf(inv, { logoDataUrl });
    showToast(`Saved PDF as "${fileName}"`, 'success');
  };

  const handleUpdateStatus = (inv: InvoiceRecord, nextStatus: InvoiceStatus) => {
    const paidAt = nextStatus === 'paid' ? getTodayISO() : '';
    const updatedAtMs = Date.now();
    const updated: InvoiceRecord = {
      ...inv,
      status: nextStatus,
      paidAt,
      updatedAtMs,
    };

    setInvoices((prev) =>
      prev.map((item) => (item.id === inv.id ? updated : item))
    );
    if (activeInvoice.id === inv.id) {
      setActiveInvoice(updated);
    }

    const customerName = getInvoiceDisplayName(inv);
    showToast(`Marked ${customerName} as ${nextStatus}`, 'success');
  };

  const handleDuplicateInvoice = (source: InvoiceRecord) => {
    const today = getTodayISO();
    const now = Date.now();
    const duplicated: InvoiceRecord = {
      ...source,
      id: generateSafeId('inv'),
      invoiceNumber: generateNextInvoiceNumber(invoices),
      status: 'draft',
      issueDate: today,
      paidAt: '',
      items: source.items.map((item) => ({ ...item, id: generateSafeId('item') })),
      createdAtMs: now,
      updatedAtMs: now,
    };
    setActiveInvoice(duplicated);
    setIsDirty(true);
    setActiveTab('create');
    showToast(`Duplicated invoice for ${getInvoiceDisplayName(duplicated)}`, 'neutral');
  };

  const handleDeleteInvoice = (inv: InvoiceRecord) => {
    const remaining = invoices.filter((item) => item.id !== inv.id);
    setInvoices(remaining);
    if (activeInvoice.id === inv.id) {
      setActiveInvoice(remaining[0] ?? createBlankInvoice(profile, remaining));
      setIsDirty(false);
    }
    showToast(`Deleted invoice for ${getInvoiceDisplayName(inv)}`, 'neutral');
  };

  const handleSaveProfile = (nextProfile: BusinessProfile) => {
    setProfile(nextProfile);
    if (!isDirty && !invoices.some((i) => i.id === activeInvoice.id)) {
      setActiveInvoice((prev) => ({
        ...prev,
        fromName: nextProfile.businessName,
        fromEmail: nextProfile.businessEmail,
        fromPhone: nextProfile.businessPhone,
        fromAddress: nextProfile.businessAddress,
        fromTaxId: nextProfile.businessTaxId,
        currency: nextProfile.defaultCurrency,
        taxLabel: nextProfile.defaultTaxLabel,
        taxRate: nextProfile.defaultTaxRate,
        paymentTerms: nextProfile.defaultPaymentTerms,
        notes: nextProfile.defaultNotes,
      }));
    }
    showToast('Business defaults saved on device', 'success');
  };

  const handleUploadLogo = (file: File) => {
    if (file.size > 1_500_000) {
      showToast('Logo image must be under 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
        try {
          window.localStorage.setItem(STORAGE_LOGO_KEY, reader.result);
        } catch {
          // Keep in memory if storage quota exceeded
        }
        showToast('Studio logo updated', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoDataUrl(null);
    try {
      window.localStorage.removeItem(STORAGE_LOGO_KEY);
    } catch {
      // Ignore
    }
  };

  const handleApplyTheme = (
    theme: InvoiceThemeConfig,
    options?: { loadSampleItems?: boolean; setAsDefault?: boolean }
  ) => {
    setActiveInvoice((prev) => {
      const nextItems =
        options?.loadSampleItems && theme.sampleItems && theme.sampleItems.length > 0
          ? buildLineItemsFromTheme(theme)
          : prev.items;
      const nextNotes =
        options?.loadSampleItems && theme.sampleNotes ? theme.sampleNotes : prev.notes;
      const totals = calculateInvoiceTotals(
        nextItems,
        prev.discountType,
        prev.discountValue,
        prev.taxRate
      );
      return {
        ...prev,
        theme,
        items: nextItems,
        notes: nextNotes,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        total: totals.total,
        itemCount: nextItems.length,
      };
    });
    setIsDirty(true);

    if (options?.setAsDefault) {
      setProfile((prev) => ({ ...prev, defaultTheme: theme }));
    }

    showToast(
      options?.loadSampleItems
        ? `Applied "${theme.name}" with sample items`
        : `Applied "${theme.name}" theme`,
      'success'
    );
  };

  const handleSaveCustomTheme = (theme: InvoiceThemeConfig, setAsDefault: boolean) => {
    setCustomThemes((prev) => {
      const exists = prev.some((t) => t.id === theme.id);
      return exists ? prev.map((t) => (t.id === theme.id ? theme : t)) : [theme, ...prev];
    });
    handleApplyTheme(theme, { setAsDefault });
  };

  const handleDeleteCustomTheme = (themeId: string) => {
    setCustomThemes((prev) => prev.filter((t) => t.id !== themeId));
    setProfile((prev) =>
      prev.defaultTheme?.id === themeId ? { ...prev, defaultTheme: undefined } : prev
    );
    showToast('Deleted custom theme', 'neutral');
  };

  const handleExportBackup = () => {
    const payload = {
      app: 'Invoice App',
      version: 2,
      exportedAt: new Date().toISOString(),
      profile,
      invoices,
      customThemes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice-App-Backup-${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Offline backup downloaded', 'success');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && Array.isArray(parsed.invoices)) {
          setInvoices(parsed.invoices);
          if (parsed.profile) {
            setProfile({ ...DEFAULT_PROFILE, ...parsed.profile });
          }
          if (Array.isArray(parsed.customThemes)) {
            setCustomThemes(parsed.customThemes);
          }
          if (parsed.invoices[0]) {
            setActiveInvoice(parsed.invoices[0]);
          }
          setIsDirty(false);
          showToast(`Restored ${parsed.invoices.length} invoices from backup`, 'success');
        } else {
          showToast('Invalid backup file format.', 'error');
        }
      } catch {
        showToast('Could not read backup file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const tabs: { id: ActiveTab; label: string; shortLabel: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'create',
      label: 'Create Invoice',
      shortLabel: 'Create',
      icon: <FilePenLine className="w-4 h-4" />,
    },
    {
      id: 'tracker',
      label: 'Tracker',
      shortLabel: 'Tracker',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'saved',
      label: 'Saved Invoices',
      shortLabel: 'Saved',
      icon: <Archive className="w-4 h-4" />,
      count: invoices.length,
    },
  ];

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-[#F6F7F9] text-slate-900">
      {/* TOP BAR (Compact single row — No sidebar menu!) */}
      <header className="no-print h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <img
              src={appLogoImg}
              alt="Invoice App logo"
              className="w-8 h-8 rounded-lg border border-slate-200/80 shadow-2xs object-cover shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 group-hover:text-slate-700 transition-colors">
              Invoice App
            </span>
          </button>

          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
              <WifiOff className="w-3.5 h-3.5" />
              Offline mode
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Business Info</span>
            <span className="sm:hidden">Profile</span>
          </button>

          <PWAInstallButton />
        </div>
      </header>

      {/* DESKTOP TAB BAR (Placed cleanly below the header, replacing the menu!) */}
      <nav
        aria-label="Primary tabs"
        className="no-print hidden md:flex items-center gap-1 bg-white border-b border-slate-200 px-6 shrink-0"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-emerald-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {tab.count}
                </span>
              )}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-3 right-3 h-0.5 bg-emerald-600 rounded-t-full"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* MAIN TAB VIEWPORT */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'create' && (
          <InvoiceEditor
            invoice={activeInvoice}
            logoDataUrl={logoDataUrl}
            isDirty={isDirty}
            onChange={handleEditorChange}
            onSave={handleSaveActiveInvoice}
            onOpenShare={handleOpenShareFromEditor}
            onUploadLogo={handleUploadLogo}
            onRemoveLogo={handleRemoveLogo}
          />
        )}

        {activeTab === 'tracker' && (
          <InvoiceTracker
            invoices={invoices}
            defaultCurrency={profile.defaultCurrency}
            onSelectInvoice={handleEditInvoice}
            onCreateNew={handleCreateNewBlank}
            onUpdateStatus={handleUpdateStatus}
            onShareInvoice={(inv) => setShareTarget(inv)}
            onExportPdf={handleExportPdf}
          />
        )}

        {activeTab === 'saved' && (
          <SavedInvoicesView
            invoices={invoices}
            onEditInvoice={handleEditInvoice}
            onCreateNew={handleCreateNewBlank}
            onShareInvoice={(inv) => setShareTarget(inv)}
            onDownloadPdf={handleExportPdf}
            onDuplicate={handleDuplicateInvoice}
            onDelete={handleDeleteInvoice}
          />
        )}
      </main>

      {/* MOBILE BOTTOM TAB BAR (Thumb-Zone Anchor on Phones/Tablets) */}
      <nav
        aria-label="Mobile tabs"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3 h-16"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {tab.shortLabel}
                {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
              </span>
            </button>
          );
        })}
      </nav>

      {/* SEND / SHARE MODAL (WhatsApp, Bluetooth / System Share, Save PDF) */}
      {shareTarget && (
        <ShareInvoiceModal
          invoice={shareTarget}
          logoDataUrl={logoDataUrl}
          onClose={() => setShareTarget(null)}
          onMarkSent={(inv) => handleUpdateStatus(inv, 'sent')}
          onNotify={showToast}
        />
      )}

      {/* BUSINESS INFO & OFFLINE BACKUP MODAL */}
      {profileModalOpen && (
        <BusinessProfileModal
          profile={profile}
          logoDataUrl={logoDataUrl}
          invoiceCount={invoices.length}
          currentTheme={resolveInvoiceTheme(activeInvoice)}
          onOpenThemes={() => {
            setProfileModalOpen(false);
            setThemeModalOpen(true);
          }}
          onSaveProfile={handleSaveProfile}
          onUploadLogo={handleUploadLogo}
          onRemoveLogo={handleRemoveLogo}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      {/* THEME STUDIO & INDUSTRY TEMPLATES MODAL */}
      {themeModalOpen && (
        <ThemeStudioModal
          currentTheme={resolveInvoiceTheme(activeInvoice)}
          defaultThemeId={profile.defaultTheme?.id}
          customThemes={customThemes}
          onApplyTheme={handleApplyTheme}
          onSaveCustomTheme={handleSaveCustomTheme}
          onDeleteCustomTheme={handleDeleteCustomTheme}
          onClose={() => setThemeModalOpen(false)}
        />
      )}

      {/* TOAST FEEDBACK */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-md border ${
            toast.tone === 'error'
              ? 'bg-red-50 text-red-800 border-red-200'
              : toast.tone === 'success'
                ? 'bg-slate-900 text-white border-slate-800'
                : 'bg-white text-slate-900 border-slate-200'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
