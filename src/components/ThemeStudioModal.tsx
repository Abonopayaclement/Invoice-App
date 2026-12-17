import React, { useState } from 'react';
import {
  Check,
  Palette,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { generateSafeId } from '../types/invoice';
import {
  ACCENT_COLOR_SWATCHES,
  BACKGROUND_COLOR_SWATCHES,
  BUILT_IN_THEMES,
  getThemePalette,
  InvoiceThemeConfig,
  InvoiceThemeFontStyle,
  InvoiceThemeHeaderStyle,
  InvoiceThemeTableStyle,
  isDarkColor,
} from '../types/theme';

interface ThemeStudioModalProps {
  currentTheme: InvoiceThemeConfig;
  defaultThemeId?: string;
  customThemes: InvoiceThemeConfig[];
  onApplyTheme: (theme: InvoiceThemeConfig, options?: { loadSampleItems?: boolean; setAsDefault?: boolean }) => void;
  onSaveCustomTheme: (theme: InvoiceThemeConfig, setAsDefault: boolean) => void;
  onDeleteCustomTheme: (themeId: string) => void;
  onClose: () => void;
}

const HEADER_STYLES: { id: InvoiceThemeHeaderStyle; label: string }[] = [
  { id: 'banner', label: 'Bold Banner' },
  { id: 'accent-bar', label: 'Top Bar' },
  { id: 'left-stripe', label: 'Left Stripe' },
  { id: 'boxed', label: 'Boxed Card' },
  { id: 'editorial', label: 'Editorial' },
];

const FONT_STYLES: { id: InvoiceThemeFontStyle; label: string }[] = [
  { id: 'modern', label: 'Modern' },
  { id: 'classic', label: 'Classic Serif' },
  { id: 'mono', label: 'Technical Mono' },
];

const TABLE_STYLES: { id: InvoiceThemeTableStyle; label: string }[] = [
  { id: 'clean', label: 'Clean' },
  { id: 'striped', label: 'Striped' },
  { id: 'bordered', label: 'Bordered' },
];

/**
 * Miniature visual preview thumbnail of any invoice theme.
 */
const ThemeMiniPreview: React.FC<{ theme: InvoiceThemeConfig; tall?: boolean }> = ({
  theme,
  tall = false,
}) => {
  const p = getThemePalette(theme);
  const fontClass =
    theme.fontStyle === 'mono'
      ? 'font-mono'
      : theme.fontStyle === 'classic'
        ? 'font-serif'
        : 'font-sans';

  return (
    <div
      className={`relative overflow-hidden rounded-lg border select-none flex flex-col justify-between ${fontClass} ${
        tall ? 'h-48 p-3.5' : 'h-28 p-2.5'
      }`}
      style={{
        backgroundColor: p.bg,
        borderColor: p.border,
        color: p.text,
      }}
    >
      {/* Left Stripe Motif */}
      {theme.headerStyle === 'left-stripe' && (
        <div
          className="absolute left-0 top-0 bottom-0"
          style={{ width: tall ? '7px' : '5px', backgroundColor: p.accent }}
        />
      )}

      {/* Header Style Motif */}
      <div className={theme.headerStyle === 'left-stripe' ? 'pl-2' : ''}>
        {theme.headerStyle === 'banner' ? (
          <div
            className={`rounded-md flex items-center justify-between ${
              tall ? 'px-3 py-2 mb-3' : 'px-2 py-1.5 mb-2'
            }`}
            style={{ backgroundColor: p.accent, color: p.accentContrast }}
          >
            <div className="min-w-0">
              <div className={`${tall ? 'text-[10px]' : 'text-[8px]'} font-bold truncate`}>
                Your Business
              </div>
              {tall && theme.industryBadge && (
                <div className="text-[7px] opacity-85 truncate">{theme.industryBadge}</div>
              )}
            </div>
            <div className={`${tall ? 'text-[11px]' : 'text-[8px]'} font-bold uppercase tracking-wide shrink-0`}>
              {theme.documentTitle || 'Invoice'}
            </div>
          </div>
        ) : theme.headerStyle === 'boxed' ? (
          <div
            className={`rounded-md border flex items-center justify-between ${
              tall ? 'px-2.5 py-2 mb-3' : 'px-2 py-1 mb-2'
            }`}
            style={{ backgroundColor: p.surface, borderColor: p.accent }}
          >
            <div className={`${tall ? 'text-[10px]' : 'text-[8px]'} font-bold truncate`}>
              Your Business
            </div>
            <div
              className={`${tall ? 'text-[10px]' : 'text-[8px]'} font-bold uppercase shrink-0`}
              style={{ color: p.accent }}
            >
              {theme.documentTitle || 'Invoice'}
            </div>
          </div>
        ) : (
          <div className={tall ? 'mb-3' : 'mb-2'}>
            {theme.headerStyle === 'accent-bar' && (
              <div
                className="rounded-full mb-1.5"
                style={{ width: tall ? '34px' : '22px', height: '3px', backgroundColor: p.accent }}
              />
            )}
            {theme.headerStyle === 'editorial' && (
              <div
                className="w-full mb-1.5"
                style={{ height: '2px', backgroundColor: p.accent }}
              />
            )}
            <div className="flex items-baseline justify-between gap-2">
              <div className={`${tall ? 'text-[10px]' : 'text-[8px]'} font-bold truncate`}>
                Your Business
              </div>
              <div
                className={`${tall ? 'text-[10px]' : 'text-[8px]'} font-bold uppercase shrink-0`}
                style={{ color: theme.headerStyle === 'editorial' ? p.text : p.accent }}
              >
                {theme.documentTitle || 'Invoice'}
              </div>
            </div>
          </div>
        )}

        {/* Mini Line Items */}
        <div
          className={`rounded overflow-hidden ${
            theme.tableStyle === 'bordered' ? 'border' : ''
          }`}
          style={{ borderColor: p.border }}
        >
          <div
            className={`flex items-center justify-between ${
              tall ? 'px-2 py-1 text-[8px]' : 'px-1.5 py-0.5 text-[6px]'
            } font-semibold`}
            style={{ backgroundColor: p.surface, color: p.textSubtle }}
          >
            <span>Description</span>
            <span>Amount</span>
          </div>
          {[0, 1, ...(tall ? [2] : [])].map((row) => (
            <div
              key={row}
              className={`flex items-center justify-between ${
                tall ? 'px-2 py-1.5 text-[8px]' : 'px-1.5 py-1 text-[6px]'
              }`}
              style={{
                backgroundColor:
                  theme.tableStyle === 'striped' && row % 2 === 1 ? p.stripe : 'transparent',
                borderTop: `1px solid ${p.border}`,
              }}
            >
              <span
                className="inline-block rounded-full"
                style={{
                  width: row === 0 ? '54%' : row === 1 ? '42%' : '48%',
                  height: tall ? '5px' : '3.5px',
                  backgroundColor: p.textMuted,
                  opacity: 0.45,
                }}
              />
              <span className="font-mono font-semibold" style={{ color: p.text }}>
                {row === 0 ? '450.00' : row === 1 ? '180.00' : '95.00'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Mini Footer Total */}
      <div
        className={`flex items-center justify-between pt-1.5 ${
          theme.headerStyle === 'left-stripe' ? 'pl-2' : ''
        }`}
        style={{ borderTop: `1.5px solid ${p.accent}` }}
      >
        <span
          className={`${tall ? 'text-[8px]' : 'text-[6.5px]'} font-semibold uppercase`}
          style={{ color: p.textMuted }}
        >
          Total Due
        </span>
        <span
          className={`${tall ? 'text-[11px]' : 'text-[8px]'} font-mono font-bold`}
          style={{ color: p.accent }}
        >
          GH₵ 725.00
        </span>
      </div>
    </div>
  );
};

export const ThemeStudioModal: React.FC<ThemeStudioModalProps> = ({
  currentTheme,
  defaultThemeId,
  customThemes,
  onApplyTheme,
  onSaveCustomTheme,
  onDeleteCustomTheme,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'templates' | 'create'>('templates');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<InvoiceThemeConfig>(() => ({
    ...currentTheme,
    id: generateSafeId('theme'),
    name: currentTheme.isBuiltIn ? `${currentTheme.name} Custom` : currentTheme.name,
    category: 'custom',
    isBuiltIn: false,
  }));
  const [setAsDefault, setSetAsDefault] = useState(false);

  const businessThemes = BUILT_IN_THEMES.filter((t) => t.category === 'business');
  const classicThemes = BUILT_IN_THEMES.filter((t) => t.category === 'classic');

  const startNewCustomTheme = (base: InvoiceThemeConfig = currentTheme) => {
    setEditingId(null);
    setDraft({
      ...base,
      id: generateSafeId('theme'),
      name: '',
      description: 'My custom invoice theme',
      category: 'custom',
      isBuiltIn: false,
      sampleItems: undefined,
      sampleNotes: undefined,
    });
    setSetAsDefault(false);
    setActiveTab('create');
  };

  const startEditCustomTheme = (theme: InvoiceThemeConfig) => {
    setEditingId(theme.id);
    setDraft({ ...theme, category: 'custom', isBuiltIn: false });
    setSetAsDefault(defaultThemeId === theme.id);
    setActiveTab('create');
  };

  const handleBackgroundChange = (hex: string) => {
    const nextDark = isDarkColor(hex);
    const prevDark = isDarkColor(draft.backgroundColor);
    setDraft((prev) => ({
      ...prev,
      backgroundColor: hex,
      textColor:
        nextDark !== prevDark ? (nextDark ? '#F8FAFC' : '#0F172A') : prev.textColor,
    }));
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: InvoiceThemeConfig = {
      ...draft,
      id: editingId || draft.id || generateSafeId('theme'),
      name: draft.name.trim() || 'My Custom Theme',
      documentTitle: draft.documentTitle.trim() || 'Invoice',
      industryBadge: draft.industryBadge.trim(),
      description: `${draft.headerStyle.replace('-', ' ')} · ${draft.documentTitle.trim() || 'Invoice'}`,
      category: 'custom',
      isBuiltIn: false,
    };
    onSaveCustomTheme(cleaned, setAsDefault);
    onClose();
  };

  const renderThemeCard = (theme: InvoiceThemeConfig) => {
    const isActive = currentTheme.id === theme.id;
    const isCustom = !theme.isBuiltIn;
    const hasSamples = Boolean(theme.sampleItems && theme.sampleItems.length > 0);

    return (
      <div
        key={theme.id}
        className={`rounded-xl border p-3 bg-white flex flex-col justify-between gap-3 transition-all ${
          isActive
            ? 'border-blue-600 ring-2 ring-blue-600/15 shadow-xs'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="space-y-2.5">
          <ThemeMiniPreview theme={theme} />

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-semibold text-slate-900 truncate">
                  {theme.name}
                </h4>
                {isActive && (
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white shrink-0">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                {theme.description}
              </p>
            </div>

            {isCustom && (
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditCustomTheme(theme)}
                  title="Edit theme"
                  className="p-1 text-slate-400 hover:text-slate-800 rounded cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomTheme(theme.id)}
                  title="Delete theme"
                  className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onApplyTheme(theme);
              onClose();
            }}
            className={`w-full py-1.5 px-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              isActive
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isActive ? 'Currently Active' : 'Use Theme'}
          </button>

          {hasSamples && (
            <button
              type="button"
              onClick={() => {
                onApplyTheme(theme, { loadSampleItems: true });
                onClose();
              }}
              className="w-full py-1.5 px-2 text-[11px] font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Use + Load Sample Items
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="theme-studio-title"
        className="w-full sm:max-w-4xl bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="theme-studio-title"
                className="font-display text-base font-bold text-slate-900 truncate"
              >
                Invoice Themes &amp; Business Templates
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Pick a template for your business or create and save your own custom design.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close theme studio"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch Tabs */}
        <div className="px-5 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('templates')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'templates'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ready-Made Templates
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'create'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              {editingId ? 'Edit Custom Theme' : 'Create Your Own'}
            </button>
          </div>

          {activeTab === 'templates' && (
            <button
              type="button"
              onClick={() => startNewCustomTheme()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Custom Theme
            </button>
          )}
        </div>

        {/* Body */}
        {activeTab === 'templates' ? (
          <div className="p-5 sm:p-6 overflow-y-auto space-y-7 bg-[#F8FAFC]">
            {/* Custom Saved Themes */}
            {customThemes.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    My Saved Themes ({customThemes.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {customThemes.map(renderThemeCard)}
                </div>
              </section>
            )}

            {/* Business & Trades Templates */}
            <section className="space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Business, Shop &amp; Trade Templates
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Designed for stores, electricians, plumbers, contractors, salons, workshops, and caterers.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {businessThemes.map(renderThemeCard)}
              </div>
            </section>

            {/* Classic Templates */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Classic &amp; Studio Styles
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {classicThemes.map(renderThemeCard)}
              </div>
            </section>
          </div>
        ) : (
          <form onSubmit={handleSaveDraft} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#F8FAFC]">
              {/* Left: Theme Controls */}
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Theme Name
                    </label>
                    <input
                      type="text"
                      value={draft.name}
                      maxLength={40}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      placeholder="e.g. My Shop Green, Electrical Pro"
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Document Title
                    </label>
                    <input
                      type="text"
                      value={draft.documentTitle}
                      maxLength={28}
                      onChange={(e) => setDraft({ ...draft, documentTitle: e.target.value })}
                      placeholder="Invoice, Sales Receipt, Service Bill..."
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Business / Trade Tagline (optional)
                  </label>
                  <input
                    type="text"
                    value={draft.industryBadge}
                    maxLength={40}
                    onChange={(e) => setDraft({ ...draft, industryBadge: e.target.value })}
                    placeholder="e.g. Licensed Electrical Services, Retail & Wholesale"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                {/* Header Design */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Header Design
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {HEADER_STYLES.map((style) => {
                      const active = draft.headerStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setDraft({ ...draft, headerStyle: style.id })}
                          className={`px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {style.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Accent Color */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Main Accent Color
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-mono text-slate-600 cursor-pointer">
                      <span>{draft.accentColor}</span>
                      <input
                        type="color"
                        value={draft.accentColor}
                        onChange={(e) => setDraft({ ...draft, accentColor: e.target.value.toUpperCase() })}
                        aria-label="Pick custom accent color"
                        className="w-7 h-7 rounded cursor-pointer border border-slate-200 bg-white p-0.5"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ACCENT_COLOR_SWATCHES.map((swatch) => {
                      const active = draft.accentColor.toUpperCase() === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.label}
                          onClick={() => setDraft({ ...draft, accentColor: swatch.hex })}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                            active ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Paper / Background Color */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Invoice Background Color
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-mono text-slate-600 cursor-pointer">
                      <span>{draft.backgroundColor}</span>
                      <input
                        type="color"
                        value={draft.backgroundColor}
                        onChange={(e) => handleBackgroundChange(e.target.value.toUpperCase())}
                        aria-label="Pick custom background color"
                        className="w-7 h-7 rounded cursor-pointer border border-slate-200 bg-white p-0.5"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {BACKGROUND_COLOR_SWATCHES.map((swatch) => {
                      const active = draft.backgroundColor.toUpperCase() === swatch.hex;
                      const dark = isDarkColor(swatch.hex);
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.label}
                          onClick={() => handleBackgroundChange(swatch.hex)}
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-transform cursor-pointer ${
                            active
                              ? 'ring-2 ring-offset-2 ring-slate-900 scale-105 border-slate-400'
                              : 'border-slate-300 hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active && (
                            <Check className={`w-3.5 h-3.5 ${dark ? 'text-white' : 'text-slate-900'}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font & Table Style */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Font Style
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {FONT_STYLES.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setDraft({ ...draft, fontStyle: f.id })}
                          className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            draft.fontStyle === f.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Table Style
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TABLE_STYLES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setDraft({ ...draft, tableStyle: t.id })}
                          className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            draft.tableStyle === t.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Live Mini Preview */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="text-xs font-semibold text-slate-700">Live Theme Preview</div>
                <div className="bg-slate-200/70 rounded-xl p-4 border border-slate-200">
                  <ThemeMiniPreview theme={draft} tall />
                </div>

                <label className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={setAsDefault}
                    onChange={(e) => setSetAsDefault(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span>Use as default theme for all new invoices</span>
                </label>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Your saved theme works offline and applies automatically to the live preview, printed sheet, PNG image, and PDF file.
                </p>
              </div>
            </div>

            {/* Builder Footer */}
            <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('templates')}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Back to Templates
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Save &amp; Apply Theme
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
