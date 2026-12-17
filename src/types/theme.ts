import { LineItem, generateSafeId } from './invoice';

export type InvoiceThemeHeaderStyle =
  | 'accent-bar'
  | 'banner'
  | 'left-stripe'
  | 'editorial'
  | 'boxed';

export type InvoiceThemeFontStyle = 'modern' | 'classic' | 'mono';

export type InvoiceThemeTableStyle = 'clean' | 'striped' | 'bordered';

export type InvoiceThemeCategory = 'business' | 'classic' | 'custom';

export interface InvoiceThemeConfig {
  id: string;
  name: string;
  category: InvoiceThemeCategory;
  description: string;
  documentTitle: string;
  industryBadge: string;
  headerStyle: InvoiceThemeHeaderStyle;
  fontStyle: InvoiceThemeFontStyle;
  tableStyle: InvoiceThemeTableStyle;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  isBuiltIn?: boolean;
  sampleItems?: { description: string; quantity: number; rate: number }[];
  sampleNotes?: string;
}

export interface ColorSwatch {
  label: string;
  hex: string;
}

export const ACCENT_COLOR_SWATCHES: ColorSwatch[] = [
  { label: 'Cobalt Blue', hex: '#1D4ED8' },
  { label: 'Emerald Shop', hex: '#047857' },
  { label: 'Electric Amber', hex: '#D97706' },
  { label: 'Workshop Red', hex: '#B91C1C' },
  { label: 'Ocean Teal', hex: '#0F766E' },
  { label: 'Boutique Plum', hex: '#86198F' },
  { label: 'Terracotta', hex: '#C2410C' },
  { label: 'Charcoal Ink', hex: '#0F172A' },
  { label: 'Royal Indigo', hex: '#4338CA' },
  { label: 'Mint Aqua', hex: '#10B981' },
];

export const BACKGROUND_COLOR_SWATCHES: ColorSwatch[] = [
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Cream', hex: '#FAF7F2' },
  { label: 'Cool Mist', hex: '#F8FAFC' },
  { label: 'Soft Ivory', hex: '#FFFBEB' },
  { label: 'Pale Mint', hex: '#F0FDF4' },
  { label: 'Blush Paper', hex: '#FDF2F8' },
  { label: 'Soft Sky', hex: '#F0F9FF' },
  { label: 'Dark Obsidian', hex: '#0F172A' },
];

export const BUILT_IN_THEMES: InvoiceThemeConfig[] = [
  {
    id: 'classic-swiss',
    name: 'Classic Swiss',
    category: 'classic',
    description: 'Clean white paper with a sharp cobalt accent bar.',
    documentTitle: 'Invoice',
    industryBadge: '',
    headerStyle: 'accent-bar',
    fontStyle: 'modern',
    tableStyle: 'clean',
    accentColor: '#1D4ED8',
    backgroundColor: '#FFFFFF',
    textColor: '#0F172A',
    isBuiltIn: true,
  },
  {
    id: 'retail-store',
    name: 'Retail Store & Shop',
    category: 'business',
    description: 'Bold green header banner with easy-to-read striped item rows.',
    documentTitle: 'Sales Invoice',
    industryBadge: 'Retail & Storefront',
    headerStyle: 'banner',
    fontStyle: 'modern',
    tableStyle: 'striped',
    accentColor: '#047857',
    backgroundColor: '#FFFFFF',
    textColor: '#0F172A',
    isBuiltIn: true,
    sampleItems: [
      { description: 'Assorted merchandise pack (in-store order)', quantity: 3, rate: 250 },
      { description: 'Gift packaging & branded carry bags', quantity: 3, rate: 20 },
      { description: 'Same-day local rider delivery', quantity: 1, rate: 50 },
    ],
    sampleNotes:
      'Thank you for shopping with us! Goods sold in good condition are returnable within 7 days with this receipt.',
  },
  {
    id: 'electrician',
    name: 'Electrician & Electrical',
    category: 'business',
    description: 'High-visibility amber left stripe and technical grid for trades.',
    documentTitle: 'Electrical Invoice',
    industryBadge: 'Electrical Services',
    headerStyle: 'left-stripe',
    fontStyle: 'modern',
    tableStyle: 'bordered',
    accentColor: '#D97706',
    backgroundColor: '#FFFDF7',
    textColor: '#0F172A',
    isBuiltIn: true,
    sampleItems: [
      { description: 'Distribution board inspection & circuit breaker replacement', quantity: 1, rate: 650 },
      { description: 'Wall sockets, switches & wiring installation', quantity: 6, rate: 95 },
      { description: '2.5mm copper cable & conduit materials', quantity: 1, rate: 320 },
    ],
    sampleNotes:
      'All electrical installations are tested for safety and carry a 90-day workmanship guarantee. Payment via Mobile Money or cash.',
  },
  {
    id: 'plumber-trades',
    name: 'Plumber & AC Repair',
    category: 'business',
    description: 'Clean teal banner ideal for plumbing, HVAC, and home repairs.',
    documentTitle: 'Service Invoice',
    industryBadge: 'Technical & Repair',
    headerStyle: 'banner',
    fontStyle: 'modern',
    tableStyle: 'striped',
    accentColor: '#0F766E',
    backgroundColor: '#F8FAFC',
    textColor: '#0F172A',
    isBuiltIn: true,
    sampleItems: [
      { description: 'Leak detection & main pipe joint replacement', quantity: 1, rate: 480 },
      { description: 'PVC fittings, valves & waterproof sealant', quantity: 1, rate: 165 },
      { description: 'Call-out & system pressure testing', quantity: 1, rate: 120 },
    ],
    sampleNotes:
      'Thank you for choosing our technical service. Please reach out anytime for scheduled maintenance.',
  },
  {
    id: 'contractor',
    name: 'Construction & Carpentry',
    category: 'business',
    description: 'Structured bordered table with rugged terracotta-orange header.',
    documentTitle: 'Work Invoice',
    industryBadge: 'Construction & Trades',
    headerStyle: 'boxed',
    fontStyle: 'modern',
    tableStyle: 'bordered',
    accentColor: '#C2410C',
    backgroundColor: '#FFFFFF',
    textColor: '#0F172A',
    isBuiltIn: true,
    sampleItems: [
      { description: 'Custom hardwood cabinet fabrication & fitting', quantity: 1, rate: 2800 },
      { description: 'Timber, hinges, varnish & hardware supplies', quantity: 1, rate: 950 },
      { description: 'Site installation & finishing labor (2 days)', quantity: 2, rate: 400 },
    ],
    sampleNotes:
      '50% deposit upon project confirmation; remaining balance due upon completion and handover.',
  },
  {
    id: 'salon-boutique',
    name: 'Salon, Beauty & Fashion',
    category: 'business',
    description: 'Warm cream paper with classic serif elegance and plum accent.',
    documentTitle: 'Invoice',
    industryBadge: 'Beauty & Tailoring',
    headerStyle: 'editorial',
    fontStyle: 'classic',
    tableStyle: 'clean',
    accentColor: '#86198F',
    backgroundColor: '#FAF7F2',
    textColor: '#1E1B2E',
    isBuiltIn: true,
    sampleItems: [
      { description: 'Bespoke outfit tailoring & final fitting', quantity: 1, rate: 850 },
      { description: 'Premium fabric sourcing & lining', quantity: 2, rate: 180 },
    ],
    sampleNotes:
      'Thank you for trusting us with your style! Book your next appointment anytime on WhatsApp.',
  },
  {
    id: 'auto-workshop',
    name: 'Auto Mechanic & Garage',
    category: 'business',
    description: 'Bold workshop crimson banner with clear mono-aligned parts pricing.',
    documentTitle: 'Repair Invoice',
    industryBadge: 'Auto Workshop',
    headerStyle: 'banner',
    fontStyle: 'mono',
    tableStyle: 'bordered',
    accentColor: '#B91C1C',
    backgroundColor: '#FFFFFF',
    textColor: '#0F172A',
    isBuiltIn: true,
    sampleItems: [
      { description: 'Full engine oil & filter service', quantity: 1, rate: 420 },
      { description: 'Front brake pads set + installation', quantity: 1, rate: 580 },
      { description: 'Computer OBD-II diagnostics scan', quantity: 1, rate: 150 },
    ],
    sampleNotes:
      'Vehicle released after road test and inspection. Parts carry manufacturer warranty.',
  },
  {
    id: 'catering-food',
    name: 'Catering & Bakery',
    category: 'business',
    description: 'Warm ivory paper with welcoming boxed header for food & events.',
    documentTitle: 'Catering Invoice',
    industryBadge: 'Food & Events',
    headerStyle: 'boxed',
    fontStyle: 'classic',
    tableStyle: 'striped',
    accentColor: '#B45309',
    backgroundColor: '#FFFBF5',
    textColor: '#1C1917',
    isBuiltIn: true,
    sampleItems: [
      { description: 'Event buffet package (Jollof, grilled chicken & sides)', quantity: 40, rate: 85 },
      { description: 'Fresh fruit juice dispensers & chilled drinks', quantity: 4, rate: 160 },
      { description: 'Setup, chafing dishes & serving staff', quantity: 1, rate: 500 },
    ],
    sampleNotes:
      'Thank you for letting us cater your event! Final guest count confirmed 48 hours prior.',
  },
  {
    id: 'dark-studio',
    name: 'Dark Studio Pro',
    category: 'classic',
    description: 'Sleek dark obsidian canvas with crisp mint-aqua highlights.',
    documentTitle: 'Invoice',
    industryBadge: 'Creative & Tech',
    headerStyle: 'accent-bar',
    fontStyle: 'modern',
    tableStyle: 'clean',
    accentColor: '#10B981',
    backgroundColor: '#0F172A',
    textColor: '#F8FAFC',
    isBuiltIn: true,
  },
];

export const DEFAULT_INVOICE_THEME: InvoiceThemeConfig = BUILT_IN_THEMES[0];

export function normalizeHex(hex: string, fallback = '#1D4ED8'): string {
  const cleaned = (hex || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): [number, number, number] {
  const safe = normalizeHex(hex, '#0F172A').slice(1);
  return [
    parseInt(safe.slice(0, 2), 16),
    parseInt(safe.slice(2, 4), 16),
    parseInt(safe.slice(4, 6), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Mixes two hex colors together. weight=0 gives hexA, weight=1 gives hexB.
 */
export function mixHex(hexA: string, hexB: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

export function isDarkColor(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance < 145;
}

export interface ResolvedThemePalette {
  bg: string;
  text: string;
  textSubtle: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  surface: string;
  stripe: string;
  border: string;
  borderStrong: string;
  isDarkBg: boolean;
}

/**
 * Derives a guaranteed-legible, print-safe palette from any custom theme config.
 */
export function getThemePalette(theme: InvoiceThemeConfig): ResolvedThemePalette {
  const bg = normalizeHex(theme.backgroundColor, '#FFFFFF');
  const accent = normalizeHex(theme.accentColor, '#1D4ED8');
  const isDarkBg = isDarkColor(bg);
  const text = normalizeHex(theme.textColor, isDarkBg ? '#F8FAFC' : '#0F172A');

  // Ensure text actually contrasts with background if user picked extreme combos
  const safeText =
    isDarkBg === isDarkColor(text) ? (isDarkBg ? '#F8FAFC' : '#0F172A') : text;

  const textSubtle = mixHex(safeText, bg, isDarkBg ? 0.28 : 0.34);
  const textMuted = mixHex(safeText, bg, isDarkBg ? 0.48 : 0.52);
  const accentContrast = isDarkColor(accent) ? '#FFFFFF' : '#0F172A';
  const surface = isDarkBg
    ? mixHex(bg, '#FFFFFF', 0.08)
    : mixHex(bg, accent, 0.07);
  const stripe = isDarkBg
    ? mixHex(bg, '#FFFFFF', 0.045)
    : mixHex(bg, accent, 0.04);
  const border = isDarkBg ? mixHex(bg, '#FFFFFF', 0.16) : mixHex(bg, safeText, 0.14);
  const borderStrong = isDarkBg ? mixHex(bg, '#FFFFFF', 0.32) : mixHex(bg, safeText, 0.32);

  return {
    bg,
    text: safeText,
    textSubtle,
    textMuted,
    accent,
    accentContrast,
    surface,
    stripe,
    border,
    borderStrong,
    isDarkBg,
  };
}

export function buildLineItemsFromTheme(theme: InvoiceThemeConfig): LineItem[] {
  if (!theme.sampleItems || theme.sampleItems.length === 0) return [];
  return theme.sampleItems.map((item) => ({
    id: generateSafeId('item'),
    description: item.description,
    quantity: item.quantity,
    rate: item.rate,
  }));
}

export function createThemeFromLegacyTemplate(
  template?: 'swiss' | 'editorial' | 'mono'
): InvoiceThemeConfig {
  if (template === 'editorial') {
    return {
      ...DEFAULT_INVOICE_THEME,
      id: 'classic-editorial',
      name: 'Editorial Serif',
      headerStyle: 'editorial',
      fontStyle: 'classic',
      accentColor: '#0F172A',
    };
  }
  if (template === 'mono') {
    return {
      ...DEFAULT_INVOICE_THEME,
      id: 'classic-mono',
      name: 'Technical Mono',
      headerStyle: 'accent-bar',
      fontStyle: 'mono',
      accentColor: '#334155',
    };
  }
  return DEFAULT_INVOICE_THEME;
}

export function resolveInvoiceTheme(invoice: {
  template?: 'swiss' | 'editorial' | 'mono';
  theme?: InvoiceThemeConfig;
}): InvoiceThemeConfig {
  if (invoice.theme && typeof invoice.theme === 'object' && invoice.theme.accentColor) {
    return {
      ...DEFAULT_INVOICE_THEME,
      ...invoice.theme,
    };
  }
  return createThemeFromLegacyTemplate(invoice.template);
}
