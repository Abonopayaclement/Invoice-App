import {
  APP_CREATOR_NAME,
  calculateInvoiceTotals,
  CURRENCY_META,
  formatCurrency,
  formatDisplayDate,
  formatMoneyNumber,
  getInvoiceDisplayName,
  getInvoiceDocumentTitle,
  getInvoiceFileName,
  InvoiceRecord,
  isInvoiceOverdue,
} from '../types/invoice';
import { getThemePalette, resolveInvoiceTheme } from '../types/theme';

interface ExportOptions {
  logoDataUrl?: string | null;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const output: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      output.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${current} ${words[i]}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        output.push(current);
        current = words[i];
      }
    }
    output.push(current);
  }

  return output;
}

/**
 * Renders the invoice or receipt to a crisp high-DPI PNG Blob completely offline using Canvas 2D.
 * Matches PDF proportions and airy spacing, puts currency symbols cleanly in the column headers,
 * switches title to "Receipt" when Paid, and hides internal status labels.
 */
async function renderInvoiceToPngBlob(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): Promise<Blob> {
  const theme = resolveInvoiceTheme(invoice);
  const p = getThemePalette(theme);
  const isPaid = invoice.status === 'paid';
  const currencySymbol = CURRENCY_META[invoice.currency].symbol;
  const docHeading = getInvoiceDocumentTitle(invoice.status, theme.documentTitle);

  const width = 1240;
  const isLeftStripe = theme.headerStyle === 'left-stripe';
  const isBanner = theme.headerStyle === 'banner';
  const isBoxed = theme.headerStyle === 'boxed';
  const isEditorial = theme.headerStyle === 'editorial';
  const isAccentBar = theme.headerStyle === 'accent-bar';

  const padX = isLeftStripe ? 116 : 96;
  const rightPad = 96;
  const contentW = width - padX - rightPad;
  const rightX = width - rightPad;

  const isMono = theme.fontStyle === 'mono';
  const isClassic = theme.fontStyle === 'classic';
  const bodyFont = isMono
    ? '"JetBrains Mono", ui-monospace, monospace'
    : isClassic
      ? 'Georgia, "Times New Roman", serif'
      : '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const displayFont = isMono
    ? '"JetBrains Mono", ui-monospace, monospace'
    : isClassic
      ? 'Georgia, "Times New Roman", serif'
      : '"Bricolage Grotesque", "Plus Jakarta Sans", -apple-system, sans-serif';
  const numFont = '"JetBrains Mono", ui-monospace, monospace';

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );
  const overdue = isInvoiceOverdue(invoice);
  const customerHeadline = getInvoiceDisplayName(invoice);
  const logoImg = options.logoDataUrl ? await loadImage(options.logoDataUrl) : null;

  // Column x-coordinates with generous breathing room between columns (matching PDF layout)
  const qtyX = rightX - 380;
  const rateX = rightX - 205;
  const descColW = qtyX - (padX + 16) - 64;

  // Measure pass for exact airy height calculation (zero squeezed sections)
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d')!;

  mctx.font = `400 20px ${bodyFont}`;
  const fromAddrLines = invoice.fromAddress.trim()
    ? wrapLines(mctx, invoice.fromAddress.trim(), 520)
    : [];
  const fromContact = [invoice.fromEmail.trim(), invoice.fromPhone.trim()]
    .filter(Boolean)
    .join(' · ');
  const clientAddrLines = invoice.clientAddress.trim()
    ? wrapLines(mctx, invoice.clientAddress.trim(), 480)
    : [];

  mctx.font = `400 22px ${bodyFont}`;
  const itemRowHeights = invoice.items.map((item) => {
    const lines = wrapLines(mctx, item.description.trim() || 'Untitled service item', descColW);
    return Math.max(70, lines.length * 34 + 34);
  });
  const itemsTotalH =
    itemRowHeights.length > 0 ? itemRowHeights.reduce((a, b) => a + b, 0) : 86;

  mctx.font = `400 20px ${bodyFont}`;
  const notesLines = invoice.notes.trim()
    ? wrapLines(mctx, invoice.notes.trim(), contentW)
    : [];

  // Pre-calculate section heights cleanly so PNG matches PDF's generous spacing
  const headerBlockH =
    (logoImg ? 98 : 0) +
    (theme.industryBadge ? 28 : 0) +
    48 +
    fromAddrLines.length * 32 +
    (fromContact ? 32 : 0) +
    (invoice.fromTaxId.trim() ? 32 : 0);
  const topSectionH = isBanner
    ? Math.max(230, headerBlockH + 104) + 56
    : Math.max(210, headerBlockH + 92) + 124;

  const clientBlockH =
    34 +
    42 +
    (invoice.clientName.trim() && invoice.clientCompany.trim() ? 32 : 0) +
    (invoice.clientEmail.trim() || invoice.clientPhone.trim() ? 32 : 0) +
    clientAddrLines.length * 32;
  const metaSectionH = Math.max(clientBlockH, 210) + 64;

  const summaryRows =
    1 + (totals.discountAmount > 0 ? 1 : 0) + (invoice.taxRate > 0 ? 1 : 0);
  const totalsSectionH = 52 + summaryRows * 44 + 78;

  const notesSectionH =
    56 + (notesLines.length > 0 ? 40 + notesLines.length * 32 : 40) + 56;
  const brandFooterH = 92;

  const dynamicHeight = Math.max(
    1754,
    topSectionH + metaSectionH + 62 + itemsTotalH + totalsSectionH + notesSectionH + brandFooterH
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = dynamicHeight;
  const ctx = canvas.getContext('2d')!;

  // Paper background color from theme
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, width, dynamicHeight);

  // Left vertical stripe
  if (isLeftStripe) {
    ctx.fillStyle = p.accent;
    ctx.fillRect(0, 0, 22, dynamicHeight);
  }

  let y = 96;

  if (isBanner) {
    const bannerH = Math.max(230, headerBlockH + 104);

    ctx.fillStyle = p.accent;
    ctx.fillRect(0, 0, width, bannerH);

    let leftY = 56;
    if (logoImg) {
      const ratio = logoImg.width / Math.max(1, logoImg.height);
      const drawH = 62;
      const drawW = Math.min(220, drawH * ratio);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillRect(padX - 8, leftY - 8, drawW + 16, drawH + 16);
      ctx.drawImage(logoImg, padX, leftY, drawW, drawH);
      leftY += drawH + 30;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = p.accentContrast;
    if (theme.industryBadge) {
      ctx.globalAlpha = 0.85;
      ctx.font = `700 16px ${bodyFont}`;
      ctx.fillText(theme.industryBadge.toUpperCase(), padX, leftY);
      ctx.globalAlpha = 1;
      leftY += 28;
    }

    ctx.font = `700 34px ${displayFont}`;
    ctx.fillText(invoice.fromName.trim() || 'Your Business Name', padX, leftY);
    leftY += 48;

    ctx.globalAlpha = 0.88;
    ctx.font = `400 20px ${bodyFont}`;
    fromAddrLines.forEach((line) => {
      ctx.fillText(line, padX, leftY);
      leftY += 32;
    });
    if (fromContact) {
      ctx.fillText(fromContact, padX, leftY);
      leftY += 32;
    }
    if (invoice.fromTaxId.trim()) {
      ctx.font = `400 19px ${numFont}`;
      ctx.fillText(invoice.fromTaxId.trim(), padX, leftY);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'right';
    ctx.fillStyle = p.accentContrast;
    ctx.font = `700 46px ${displayFont}`;
    ctx.fillText(docHeading, rightX, 56);

    ctx.globalAlpha = 0.9;
    ctx.font = `500 24px ${numFont}`;
    ctx.fillText(invoice.invoiceNumber.trim() || 'INV-001', rightX, 118);
    ctx.globalAlpha = 1;

    y = bannerH + 56;
  } else {
    if (isAccentBar) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(padX, y - 34, 92, 7);
    } else if (isEditorial) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(padX, y - 34, contentW, 5);
    }

    if (isBoxed) {
      const boxH = Math.max(196, headerBlockH + 74);
      ctx.fillStyle = p.surface;
      ctx.fillRect(padX, y - 22, contentW, boxH);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(padX, y - 22, contentW, boxH);
    }

    const innerPad = isBoxed ? 30 : 0;
    let leftY = isBoxed ? y + 10 : y;

    if (logoImg) {
      const ratio = logoImg.width / Math.max(1, logoImg.height);
      const drawH = 68;
      const drawW = Math.min(240, drawH * ratio);
      ctx.drawImage(logoImg, padX + innerPad, leftY, drawW, drawH);
      leftY += drawH + 28;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (theme.industryBadge) {
      ctx.fillStyle = p.accent;
      ctx.font = `700 16px ${bodyFont}`;
      ctx.fillText(theme.industryBadge.toUpperCase(), padX + innerPad, leftY);
      leftY += 28;
    }

    ctx.fillStyle = p.text;
    ctx.font = `700 34px ${displayFont}`;
    ctx.fillText(invoice.fromName.trim() || 'Your Business Name', padX + innerPad, leftY);
    leftY += 48;

    ctx.fillStyle = p.textSubtle;
    ctx.font = `400 20px ${bodyFont}`;
    fromAddrLines.forEach((line) => {
      ctx.fillText(line, padX + innerPad, leftY);
      leftY += 32;
    });
    if (fromContact) {
      ctx.fillStyle = p.textMuted;
      ctx.fillText(fromContact, padX + innerPad, leftY);
      leftY += 32;
    }
    if (invoice.fromTaxId.trim()) {
      ctx.font = `400 19px ${numFont}`;
      ctx.fillText(invoice.fromTaxId.trim(), padX + innerPad, leftY);
      leftY += 32;
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = isEditorial ? p.text : p.accent;
    ctx.font = `700 46px ${displayFont}`;
    ctx.fillText(docHeading, rightX - innerPad, isBoxed ? y + 8 : y - 4);

    ctx.fillStyle = p.textSubtle;
    ctx.font = `500 24px ${numFont}`;
    ctx.fillText(
      invoice.invoiceNumber.trim() || 'INV-001',
      rightX - innerPad,
      (isBoxed ? y + 8 : y - 4) + 60
    );

    y = Math.max(leftY + 42, y + 168);

    if (!isBoxed) {
      ctx.fillStyle = p.border;
      ctx.fillRect(padX, y, contentW, 2);
      y += 50;
    } else {
      y += 38;
    }
  }

  // Bill To / Received From (Left) & Dates (Right)
  const metaTopY = y;
  ctx.textAlign = 'left';
  ctx.fillStyle = p.accent;
  ctx.font = `700 17px ${bodyFont}`;
  ctx.fillText(isPaid ? 'RECEIVED FROM' : 'BILL TO', padX, y);
  y += 34;

  ctx.fillStyle = p.text;
  ctx.font = `700 27px ${displayFont}`;
  ctx.fillText(customerHeadline, padX, y);
  y += 42;

  ctx.fillStyle = p.textSubtle;
  ctx.font = `400 20px ${bodyFont}`;
  if (invoice.clientName.trim() && invoice.clientCompany.trim()) {
    ctx.fillText(invoice.clientCompany.trim(), padX, y);
    y += 32;
  }
  const clientContact = [invoice.clientEmail.trim(), invoice.clientPhone.trim()]
    .filter(Boolean)
    .join(' · ');
  if (clientContact) {
    ctx.fillStyle = p.textMuted;
    ctx.fillText(clientContact, padX, y);
    y += 32;
  }
  if (clientAddrLines.length > 0) {
    ctx.fillStyle = p.textSubtle;
    clientAddrLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 32;
    });
  }

  let rY = metaTopY;
  const metaLabelX = rightX - 390;
  const metaPairs: [string, string, boolean][] = [
    ['Issue date', formatDisplayDate(invoice.issueDate), false],
  ];
  if (isPaid && invoice.paidAt) {
    metaPairs.push(['Date paid', formatDisplayDate(invoice.paidAt), false]);
  } else if (!isPaid && invoice.includeDueDate !== false && invoice.dueDate) {
    metaPairs.push(
      ['Due date', formatDisplayDate(invoice.dueDate), overdue],
      ['Payment terms', invoice.paymentTerms || 'Net 15', false]
    );
  }

  metaPairs.forEach(([label, value, alert]) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = p.textMuted;
    ctx.font = `400 20px ${bodyFont}`;
    ctx.fillText(label, metaLabelX, rY);

    ctx.textAlign = 'right';
    ctx.fillStyle = alert ? (p.isDarkBg ? '#F87171' : '#DC2626') : p.text;
    ctx.font = `${alert ? '600' : '500'} 20px ${numFont}`;
    ctx.fillText(value, rightX, rY);
    rY += 38;
  });

  rY += 12;
  ctx.fillStyle = p.border;
  ctx.fillRect(metaLabelX, rY, 390, 2);
  rY += 24;

  ctx.textAlign = 'left';
  ctx.fillStyle = p.textSubtle;
  ctx.font = `600 21px ${bodyFont}`;
  ctx.fillText(isPaid ? 'Amount paid' : 'Balance due', metaLabelX, rY);

  ctx.textAlign = 'right';
  ctx.fillStyle = p.accent;
  ctx.font = `700 25px ${numFont}`;
  ctx.fillText(formatCurrency(totals.total, invoice.currency), rightX, rY - 2);
  rY += 42;

  y = Math.max(y, rY) + 56;

  // Table Header — Currency Symbol in Column Headers Only
  const tableStartY = y;
  ctx.fillStyle = p.surface;
  ctx.fillRect(padX, y, contentW, 58);
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, y, contentW, 2);
  ctx.fillRect(padX, y + 56, contentW, 2);

  ctx.fillStyle = p.textSubtle;
  ctx.font = `700 17px ${bodyFont}`;
  ctx.textAlign = 'left';
  ctx.fillText('DESCRIPTION', padX + 16, y + 20);
  ctx.textAlign = 'right';
  ctx.fillText('QTY', qtyX, y + 20);
  ctx.fillText(`RATE (${currencySymbol})`, rateX, y + 20);
  ctx.fillText(`TOTAL (${currencySymbol})`, rightX - 16, y + 20);

  y += 58;

  // Table Rows — Airy Vertical Spacing & Plain Numeric Figures
  if (invoice.items.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = p.textMuted;
    ctx.font = `400 20px ${bodyFont}`;
    ctx.fillText('No line items added.', width / 2, y + 32);
    y += 86;
  } else {
    invoice.items.forEach((item, idx) => {
      const rowH = itemRowHeights[idx];
      const qty = Math.max(0, Number(item.quantity) || 0);
      const rate = Math.max(0, Number(item.rate) || 0);
      const lineTotal = qty * rate;

      if (theme.tableStyle === 'striped' && idx % 2 === 1) {
        ctx.fillStyle = p.stripe;
        ctx.fillRect(padX, y, contentW, rowH);
      }

      ctx.font = `400 22px ${bodyFont}`;
      const descLines = wrapLines(
        ctx,
        item.description.trim() || 'Untitled service item',
        descColW
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = p.text;
      descLines.forEach((line, lIdx) => {
        ctx.fillText(line, padX + 16, y + 22 + lIdx * 34);
      });

      ctx.textAlign = 'right';
      ctx.fillStyle = p.textSubtle;
      ctx.font = `400 21px ${numFont}`;
      ctx.fillText(String(qty), qtyX, y + 22);
      ctx.fillText(formatMoneyNumber(rate, invoice.currency), rateX, y + 22);

      ctx.fillStyle = p.text;
      ctx.font = `600 21px ${numFont}`;
      ctx.fillText(formatMoneyNumber(lineTotal, invoice.currency), rightX - 16, y + 22);

      y += rowH;
      ctx.fillStyle = p.border;
      ctx.fillRect(padX, y - 1, contentW, 1.5);
    });
  }

  // Outer border for bordered table style
  if (theme.tableStyle === 'bordered') {
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, tableStartY, contentW, y - tableStartY);
  }

  y += 50;

  // Totals Summary Block
  const sumLabelX = rightX - 440;
  const drawSummaryLine = (label: string, val: string, isGrand = false) => {
    if (isGrand) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(sumLabelX, y, 440, 3);
      y += 26;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = isGrand ? p.text : p.textSubtle;
    ctx.font = `${isGrand ? '700 26px' : '400 21px'} ${bodyFont}`;
    ctx.fillText(label, sumLabelX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = isGrand ? p.accent : p.text;
    ctx.font = `${isGrand ? '700 29px' : '500 21px'} ${numFont}`;
    ctx.fillText(val, rightX - 14, isGrand ? y - 3 : y);

    y += isGrand ? 52 : 42;
  };

  drawSummaryLine('Subtotal', formatMoneyNumber(totals.subtotal, invoice.currency));

  if (totals.discountAmount > 0) {
    const discLabel =
      invoice.discountType === 'percent'
        ? `Discount (${invoice.discountValue}%)`
        : 'Discount';
    drawSummaryLine(discLabel, `-${formatMoneyNumber(totals.discountAmount, invoice.currency)}`);
  }

  if (invoice.taxRate > 0) {
    drawSummaryLine(
      `${invoice.taxLabel.trim() || 'Tax'} (${invoice.taxRate}%)`,
      formatMoneyNumber(totals.taxAmount, invoice.currency)
    );
  }

  y += 12;
  drawSummaryLine(
    isPaid ? 'Total paid' : 'Total due',
    formatCurrency(totals.total, invoice.currency),
    true
  );

  // Notes Footer
  y += 48;
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, y, contentW, 2);
  y += 36;

  ctx.textAlign = 'left';
  if (notesLines.length > 0) {
    ctx.fillStyle = p.accent;
    ctx.font = `700 17px ${bodyFont}`;
    ctx.fillText('NOTES & PAYMENT INSTRUCTIONS', padX, y);
    y += 34;

    ctx.fillStyle = p.textSubtle;
    ctx.font = `400 20px ${bodyFont}`;
    notesLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 32;
    });
  } else {
    ctx.fillStyle = p.textMuted;
    ctx.font = `400 19px ${bodyFont}`;
    ctx.fillText(
      `Thank you for your business. Reference ${invoice.invoiceNumber || 'this document'} with your records.`,
      padX,
      y
    );
    y += 32;
  }

  // Powered by Invoice App · HOLYSTARTECH Brand Footer Strip (Inside Receipt/Invoice Only)
  const footerY = Math.max(y + 52, dynamicHeight - 76);
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, footerY - 24, contentW, 1.5);

  ctx.textBaseline = 'middle';
  ctx.font = `500 17px ${bodyFont}`;
  const creditPrefix = 'Powered by Invoice App · ';
  const prefixW = ctx.measureText(creditPrefix).width;
  ctx.font = `700 17px ${bodyFont}`;
  const creatorW = ctx.measureText(APP_CREATOR_NAME).width;
  const totalCreditW = 16 + prefixW + creatorW;
  const creditStartX = width / 2 - totalCreditW / 2;

  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(creditStartX + 4, footerY + 6, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = p.textMuted;
  ctx.font = `500 17px ${bodyFont}`;
  ctx.fillText(creditPrefix, creditStartX + 16, footerY + 6);

  ctx.fillStyle = p.text;
  ctx.font = `700 17px ${bodyFont}`;
  ctx.fillText(APP_CREATOR_NAME, creditStartX + 16 + prefixW, footerY + 6);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not generate invoice image'));
      },
      'image/png',
      1
    );
  });
}

export async function buildInvoiceImageFile(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): Promise<{ file: File; fileName: string }> {
  const blob = await renderInvoiceToPngBlob(invoice, options);
  const fileName = getInvoiceFileName(invoice, 'png');
  const file = new File([blob], fileName, { type: 'image/png' });
  return { file, fileName };
}

export async function exportInvoiceToImage(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): Promise<string> {
  const blob = await renderInvoiceToPngBlob(invoice, options);
  const fileName = getInvoiceFileName(invoice, 'png');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return fileName;
}
