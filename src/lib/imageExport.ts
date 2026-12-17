import {
  APP_CREATOR_NAME,
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getInvoiceDisplayName,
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
 * Renders the invoice to a crisp high-DPI PNG Blob completely offline using Canvas 2D.
 * Matches the active custom or business theme (background, accent, header design, fonts & table style).
 */
async function renderInvoiceToPngBlob(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): Promise<Blob> {
  const theme = resolveInvoiceTheme(invoice);
  const p = getThemePalette(theme);

  const width = 1240;
  const isLeftStripe = theme.headerStyle === 'left-stripe';
  const isBanner = theme.headerStyle === 'banner';
  const isBoxed = theme.headerStyle === 'boxed';
  const isEditorial = theme.headerStyle === 'editorial';
  const isAccentBar = theme.headerStyle === 'accent-bar';

  const padX = isLeftStripe ? 112 : 96;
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

  // Measure pass to compute dynamic canvas height
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = `400 22px ${bodyFont}`;

  const descColW = contentW - 410;
  const itemRowHeights = invoice.items.map((item) => {
    const lines = wrapLines(mctx, item.description.trim() || 'Untitled service item', descColW);
    return Math.max(58, lines.length * 30 + 28);
  });
  const itemsTotalH =
    itemRowHeights.length > 0 ? itemRowHeights.reduce((a, b) => a + b, 0) : 76;

  const notesLines = invoice.notes.trim()
    ? wrapLines(mctx, invoice.notes.trim(), contentW)
    : [];
  const notesBlockH = notesLines.length > 0 ? 110 + notesLines.length * 28 : 90;

  const dynamicHeight = Math.max(1700, 820 + itemsTotalH + 300 + notesBlockH);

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

  const statusLabel =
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

  const fromContact = [invoice.fromEmail.trim(), invoice.fromPhone.trim()]
    .filter(Boolean)
    .join(' · ');

  let y = 92;

  if (isBanner) {
    // Measure banner height first
    const addrLines = invoice.fromAddress.trim()
      ? wrapLines(mctx, invoice.fromAddress.trim(), 520)
      : [];
    const headerContentH =
      (logoImg ? 94 : 0) +
      (theme.industryBadge ? 26 : 0) +
      44 +
      addrLines.length * 28 +
      (fromContact ? 28 : 0) +
      (invoice.fromTaxId.trim() ? 28 : 0);
    const bannerH = Math.max(220, headerContentH + 92);

    ctx.fillStyle = p.accent;
    ctx.fillRect(0, 0, width, bannerH);

    let leftY = 52;
    if (logoImg) {
      const ratio = logoImg.width / Math.max(1, logoImg.height);
      const drawH = 60;
      const drawW = Math.min(220, drawH * ratio);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillRect(padX - 8, leftY - 8, drawW + 16, drawH + 16);
      ctx.drawImage(logoImg, padX, leftY, drawW, drawH);
      leftY += drawH + 28;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = p.accentContrast;
    if (theme.industryBadge) {
      ctx.globalAlpha = 0.85;
      ctx.font = `700 16px ${bodyFont}`;
      ctx.fillText(theme.industryBadge.toUpperCase(), padX, leftY);
      ctx.globalAlpha = 1;
      leftY += 26;
    }

    ctx.font = `700 34px ${displayFont}`;
    ctx.fillText(invoice.fromName.trim() || 'Your Business Name', padX, leftY);
    leftY += 44;

    ctx.globalAlpha = 0.88;
    ctx.font = `400 20px ${bodyFont}`;
    addrLines.forEach((line) => {
      ctx.fillText(line, padX, leftY);
      leftY += 28;
    });
    if (fromContact) {
      ctx.fillText(fromContact, padX, leftY);
      leftY += 28;
    }
    if (invoice.fromTaxId.trim()) {
      ctx.font = `400 19px ${numFont}`;
      ctx.fillText(invoice.fromTaxId.trim(), padX, leftY);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'right';
    ctx.fillStyle = p.accentContrast;
    ctx.font = `700 44px ${displayFont}`;
    ctx.fillText(theme.documentTitle || 'Invoice', rightX, 52);

    ctx.globalAlpha = 0.9;
    ctx.font = `500 24px ${numFont}`;
    ctx.fillText(invoice.invoiceNumber.trim() || 'INV-001', rightX, 110);

    ctx.globalAlpha = 0.88;
    ctx.font = `600 19px ${bodyFont}`;
    ctx.fillText(statusLabel, rightX, 148);
    ctx.globalAlpha = 1;

    y = bannerH + 46;
  } else {
    if (isAccentBar) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(padX, y - 30, 88, 7);
    } else if (isEditorial) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(padX, y - 30, contentW, 5);
    }

    const addrLines = invoice.fromAddress.trim()
      ? wrapLines(mctx, invoice.fromAddress.trim(), 520)
      : [];

    if (isBoxed) {
      const boxContentH =
        (logoImg ? 94 : 0) +
        (theme.industryBadge ? 26 : 0) +
        44 +
        addrLines.length * 28 +
        (fromContact ? 28 : 0) +
        (invoice.fromTaxId.trim() ? 28 : 0);
      const boxH = Math.max(180, boxContentH + 64);

      ctx.fillStyle = p.surface;
      ctx.fillRect(padX, y - 20, contentW, boxH);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(padX, y - 20, contentW, boxH);
    }

    const innerPad = isBoxed ? 28 : 0;
    let leftY = isBoxed ? y + 8 : y;

    if (logoImg) {
      const ratio = logoImg.width / Math.max(1, logoImg.height);
      const drawH = 66;
      const drawW = Math.min(240, drawH * ratio);
      ctx.drawImage(logoImg, padX + innerPad, leftY, drawW, drawH);
      leftY += drawH + 24;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (theme.industryBadge) {
      ctx.fillStyle = p.accent;
      ctx.font = `700 16px ${bodyFont}`;
      ctx.fillText(theme.industryBadge.toUpperCase(), padX + innerPad, leftY);
      leftY += 26;
    }

    ctx.fillStyle = p.text;
    ctx.font = `700 32px ${displayFont}`;
    ctx.fillText(invoice.fromName.trim() || 'Your Business Name', padX + innerPad, leftY);
    leftY += 44;

    ctx.fillStyle = p.textSubtle;
    ctx.font = `400 20px ${bodyFont}`;
    addrLines.forEach((line) => {
      ctx.fillText(line, padX + innerPad, leftY);
      leftY += 28;
    });
    if (fromContact) {
      ctx.fillStyle = p.textMuted;
      ctx.fillText(fromContact, padX + innerPad, leftY);
      leftY += 28;
    }
    if (invoice.fromTaxId.trim()) {
      ctx.font = `400 19px ${numFont}`;
      ctx.fillText(invoice.fromTaxId.trim(), padX + innerPad, leftY);
      leftY += 28;
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = isEditorial ? p.text : p.accent;
    ctx.font = `700 44px ${displayFont}`;
    ctx.fillText(theme.documentTitle || 'Invoice', rightX - innerPad, isBoxed ? y + 4 : y - 4);

    ctx.fillStyle = p.textSubtle;
    ctx.font = `500 24px ${numFont}`;
    ctx.fillText(invoice.invoiceNumber.trim() || 'INV-001', rightX - innerPad, (isBoxed ? y + 4 : y - 4) + 56);

    ctx.fillStyle = statusColor;
    ctx.font = `600 20px ${bodyFont}`;
    ctx.fillText(statusLabel, rightX - innerPad, (isBoxed ? y + 4 : y - 4) + 94);

    y = Math.max(leftY + 34, y + 154);

    if (!isBoxed) {
      ctx.fillStyle = p.border;
      ctx.fillRect(padX, y, contentW, 2);
      y += 40;
    } else {
      y += 28;
    }
  }

  // Bill To (Left) & Dates (Right)
  const metaTopY = y;
  ctx.textAlign = 'left';
  ctx.fillStyle = p.accent;
  ctx.font = `700 17px ${bodyFont}`;
  ctx.fillText('BILL TO', padX, y);
  y += 30;

  ctx.fillStyle = p.text;
  ctx.font = `700 26px ${displayFont}`;
  ctx.fillText(customerHeadline, padX, y);
  y += 36;

  ctx.fillStyle = p.textSubtle;
  ctx.font = `400 20px ${bodyFont}`;
  if (invoice.clientName.trim() && invoice.clientCompany.trim()) {
    ctx.fillText(invoice.clientCompany.trim(), padX, y);
    y += 28;
  }
  const clientContact = [invoice.clientEmail.trim(), invoice.clientPhone.trim()]
    .filter(Boolean)
    .join(' · ');
  if (clientContact) {
    ctx.fillStyle = p.textMuted;
    ctx.fillText(clientContact, padX, y);
    y += 28;
  }
  if (invoice.clientAddress.trim()) {
    ctx.fillStyle = p.textSubtle;
    const cLines = wrapLines(ctx, invoice.clientAddress.trim(), 480);
    cLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 28;
    });
  }

  let rY = metaTopY;
  const metaLabelX = rightX - 380;
  const metaPairs: [string, string, boolean][] = [
    ['Issue date', formatDisplayDate(invoice.issueDate), false],
  ];
  if (invoice.includeDueDate !== false && invoice.dueDate) {
    metaPairs.push(
      ['Due date', formatDisplayDate(invoice.dueDate), overdue],
      ['Terms', invoice.paymentTerms || 'Net 15', false]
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
    rY += 34;
  });

  rY += 8;
  ctx.fillStyle = p.border;
  ctx.fillRect(metaLabelX, rY, 380, 2);
  rY += 18;

  ctx.textAlign = 'left';
  ctx.fillStyle = p.textSubtle;
  ctx.font = `600 21px ${bodyFont}`;
  ctx.fillText(invoice.status === 'paid' ? 'Amount paid' : 'Balance due', metaLabelX, rY);

  ctx.textAlign = 'right';
  ctx.fillStyle = p.accent;
  ctx.font = `700 24px ${numFont}`;
  ctx.fillText(formatCurrency(totals.total, invoice.currency), rightX, rY - 2);
  rY += 38;

  y = Math.max(y, rY) + 40;

  // Table Header
  const tableStartY = y;
  ctx.fillStyle = p.surface;
  ctx.fillRect(padX, y, contentW, 50);
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, y, contentW, 2);
  ctx.fillRect(padX, y + 48, contentW, 2);

  const qtyX = rightX - 310;
  const rateX = rightX - 170;

  ctx.fillStyle = p.textSubtle;
  ctx.font = `700 17px ${bodyFont}`;
  ctx.textAlign = 'left';
  ctx.fillText('DESCRIPTION', padX + 14, y + 17);
  ctx.textAlign = 'right';
  ctx.fillText('QTY', qtyX, y + 17);
  ctx.fillText('RATE', rateX, y + 17);
  ctx.fillText('AMOUNT', rightX - 14, y + 17);

  y += 50;

  // Table Rows
  if (invoice.items.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = p.textMuted;
    ctx.font = `400 20px ${bodyFont}`;
    ctx.fillText('No line items added.', width / 2, y + 28);
    y += 76;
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
        ctx.fillText(line, padX + 14, y + 18 + lIdx * 30);
      });

      ctx.textAlign = 'right';
      ctx.fillStyle = p.textSubtle;
      ctx.font = `400 21px ${numFont}`;
      ctx.fillText(String(qty), qtyX, y + 18);
      ctx.fillText(formatCurrency(rate, invoice.currency), rateX, y + 18);

      ctx.fillStyle = p.text;
      ctx.font = `600 21px ${numFont}`;
      ctx.fillText(formatCurrency(lineTotal, invoice.currency), rightX - 14, y + 18);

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

  y += 36;

  // Totals Summary Block
  const sumLabelX = rightX - 420;
  const drawSummaryLine = (label: string, val: string, isGrand = false) => {
    if (isGrand) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(sumLabelX, y, 420, 3);
      y += 22;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = isGrand ? p.text : p.textSubtle;
    ctx.font = `${isGrand ? '700 25px' : '400 21px'} ${bodyFont}`;
    ctx.fillText(label, sumLabelX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = isGrand ? p.accent : p.text;
    ctx.font = `${isGrand ? '700 28px' : '500 21px'} ${numFont}`;
    ctx.fillText(val, rightX - 12, isGrand ? y - 3 : y);

    y += isGrand ? 46 : 36;
  };

  drawSummaryLine('Subtotal', formatCurrency(totals.subtotal, invoice.currency));

  if (totals.discountAmount > 0) {
    const discLabel =
      invoice.discountType === 'percent'
        ? `Discount (${invoice.discountValue}%)`
        : 'Discount';
    drawSummaryLine(discLabel, `-${formatCurrency(totals.discountAmount, invoice.currency)}`);
  }

  if (invoice.taxRate > 0) {
    drawSummaryLine(
      `${invoice.taxLabel.trim() || 'Tax'} (${invoice.taxRate}%)`,
      formatCurrency(totals.taxAmount, invoice.currency)
    );
  }

  y += 8;
  drawSummaryLine(
    invoice.status === 'paid' ? 'Total paid' : 'Total due',
    formatCurrency(totals.total, invoice.currency),
    true
  );

  // Notes Footer
  y += 40;
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, y, contentW, 2);
  y += 30;

  ctx.textAlign = 'left';
  if (notesLines.length > 0) {
    ctx.fillStyle = p.accent;
    ctx.font = `700 17px ${bodyFont}`;
    ctx.fillText('NOTES & PAYMENT INSTRUCTIONS', padX, y);
    y += 30;

    ctx.fillStyle = p.textSubtle;
    ctx.font = `400 20px ${bodyFont}`;
    notesLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 28;
    });
  } else {
    ctx.fillStyle = p.textMuted;
    ctx.font = `400 19px ${bodyFont}`;
    ctx.fillText(
      `Thank you for your business. Reference ${invoice.invoiceNumber || 'this invoice'} with your payment.`,
      padX,
      y
    );
  }

  // Powered by Invoice App · HOLYSTARTECH Brand Footer Strip
  const footerY = Math.max(y + 44, dynamicHeight - 78);
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, footerY - 22, contentW, 1.5);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 17px ${bodyFont}`;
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
