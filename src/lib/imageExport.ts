import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getInvoiceDisplayName,
  getInvoiceFileName,
  InvoiceRecord,
  isInvoiceOverdue,
} from '../types/invoice';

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
 * Supports full Unicode symbols (GH₵, ₦, $, €, £) and embedded studio logos with zero CSS/oklch issues.
 */
async function renderInvoiceToPngBlob(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): Promise<Blob> {
  const width = 1240;
  const padX = 96;
  const contentW = width - padX * 2;
  const rightX = width - padX;

  const isMono = invoice.template === 'mono';
  const isEditorial = invoice.template === 'editorial';
  const bodyFont = isMono
    ? '"JetBrains Mono", ui-monospace, monospace'
    : isEditorial
      ? 'Georgia, "Times New Roman", serif'
      : '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const displayFont = isMono
    ? '"JetBrains Mono", ui-monospace, monospace'
    : isEditorial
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

  // Measure pass to determine dynamic height cleanly
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = `400 22px ${bodyFont}`;

  const descColW = contentW - 400;
  const itemRowHeights = invoice.items.map((item) => {
    const lines = wrapLines(mctx, item.description.trim() || 'Untitled service item', descColW);
    return Math.max(58, lines.length * 30 + 28);
  });
  const itemsTotalH =
    itemRowHeights.length > 0 ? itemRowHeights.reduce((a, b) => a + b, 0) : 76;

  const notesLines = invoice.notes.trim()
    ? wrapLines(mctx, invoice.notes.trim(), contentW)
    : [];
  const notesBlockH = notesLines.length > 0 ? 96 + notesLines.length * 28 : 80;

  const dynamicHeight = Math.max(1620, 720 + itemsTotalH + 260 + notesBlockH);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = dynamicHeight;
  const ctx = canvas.getContext('2d')!;

  // White archival background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, dynamicHeight);

  let y = 92;

  // Top template motif
  if (invoice.template === 'swiss') {
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(padX, y - 28, 86, 6);
  } else if (isEditorial) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(padX, y - 28, contentW, 4);
  }

  // Left: Logo + Sender
  let leftY = y;
  if (logoImg) {
    const ratio = logoImg.width / Math.max(1, logoImg.height);
    const drawH = 68;
    const drawW = Math.min(240, drawH * ratio);
    ctx.drawImage(logoImg, padX, leftY, drawW, drawH);
    leftY += drawH + 26;
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 32px ${displayFont}`;
  ctx.fillText(invoice.fromName.trim() || 'Your Business Name', padX, leftY);
  leftY += 44;

  ctx.fillStyle = '#475569';
  ctx.font = `400 20px ${bodyFont}`;
  if (invoice.fromAddress.trim()) {
    const addrLines = wrapLines(ctx, invoice.fromAddress.trim(), 520);
    addrLines.forEach((line) => {
      ctx.fillText(line, padX, leftY);
      leftY += 28;
    });
  }
  const fromContact = [invoice.fromEmail.trim(), invoice.fromPhone.trim()]
    .filter(Boolean)
    .join(' · ');
  if (fromContact) {
    ctx.fillStyle = '#64748B';
    ctx.fillText(fromContact, padX, leftY);
    leftY += 28;
  }
  if (invoice.fromTaxId.trim()) {
    ctx.font = `400 19px ${numFont}`;
    ctx.fillText(invoice.fromTaxId.trim(), padX, leftY);
    leftY += 28;
  }

  // Right: INVOICE + Ref + Status
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 46px ${displayFont}`;
  ctx.fillText('Invoice', rightX, y - 4);

  ctx.fillStyle = '#334155';
  ctx.font = `500 24px ${numFont}`;
  ctx.fillText(invoice.invoiceNumber.trim() || 'INV-001', rightX, y + 54);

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

  ctx.fillStyle =
    invoice.status === 'paid'
      ? '#15803D'
      : overdue
        ? '#DC2626'
        : invoice.status === 'sent'
          ? '#B45309'
          : '#64748B';
  ctx.font = `600 20px ${bodyFont}`;
  ctx.fillText(statusLabel, rightX, y + 92);

  y = Math.max(leftY + 30, y + 148);

  // Hairline divider
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(padX, y, contentW, 2);
  y += 42;

  // Bill To (Left) & Dates (Right)
  const metaTopY = y;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 18px ${bodyFont}`;
  ctx.fillText('Bill to', padX, y);
  y += 30;

  ctx.fillStyle = '#0F172A';
  ctx.font = `700 26px ${displayFont}`;
  ctx.fillText(customerHeadline, padX, y);
  y += 36;

  ctx.fillStyle = '#475569';
  ctx.font = `400 20px ${bodyFont}`;
  if (invoice.clientName.trim() && invoice.clientCompany.trim()) {
    ctx.fillText(invoice.clientCompany.trim(), padX, y);
    y += 28;
  }
  const clientContact = [invoice.clientEmail.trim(), invoice.clientPhone.trim()]
    .filter(Boolean)
    .join(' · ');
  if (clientContact) {
    ctx.fillStyle = '#64748B';
    ctx.fillText(clientContact, padX, y);
    y += 28;
  }
  if (invoice.clientAddress.trim()) {
    ctx.fillStyle = '#475569';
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
    ctx.fillStyle = '#64748B';
    ctx.font = `400 20px ${bodyFont}`;
    ctx.fillText(label, metaLabelX, rY);

    ctx.textAlign = 'right';
    ctx.fillStyle = alert ? '#DC2626' : '#0F172A';
    ctx.font = `${alert ? '600' : '500'} 20px ${numFont}`;
    ctx.fillText(value, rightX, rY);
    rY += 34;
  });

  rY += 8;
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(metaLabelX, rY, 380, 2);
  rY += 18;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = `600 21px ${bodyFont}`;
  ctx.fillText(invoice.status === 'paid' ? 'Amount paid' : 'Balance due', metaLabelX, rY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 24px ${numFont}`;
  ctx.fillText(formatCurrency(totals.total, invoice.currency), rightX, rY - 2);
  rY += 38;

  y = Math.max(y, rY) + 40;

  // Table Header
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(padX, y, contentW, 50);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(padX, y, contentW, 2);
  ctx.fillRect(padX, y + 48, contentW, 2);

  const qtyX = rightX - 310;
  const rateX = rightX - 170;

  ctx.fillStyle = '#64748B';
  ctx.font = `600 18px ${bodyFont}`;
  ctx.textAlign = 'left';
  ctx.fillText('Description', padX + 12, y + 16);
  ctx.textAlign = 'right';
  ctx.fillText('Qty', qtyX, y + 16);
  ctx.fillText('Rate', rateX, y + 16);
  ctx.fillText('Amount', rightX - 12, y + 16);

  y += 50;

  // Table Rows
  if (invoice.items.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 20px ${bodyFont}`;
    ctx.fillText('No line items added.', width / 2, y + 28);
    y += 76;
  } else {
    invoice.items.forEach((item, idx) => {
      const rowH = itemRowHeights[idx];
      const qty = Math.max(0, Number(item.quantity) || 0);
      const rate = Math.max(0, Number(item.rate) || 0);
      const lineTotal = qty * rate;

      ctx.font = `400 22px ${bodyFont}`;
      const descLines = wrapLines(
        ctx,
        item.description.trim() || 'Untitled service item',
        descColW
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0F172A';
      descLines.forEach((line, lIdx) => {
        ctx.fillText(line, padX + 12, y + 18 + lIdx * 30);
      });

      ctx.textAlign = 'right';
      ctx.fillStyle = '#475569';
      ctx.font = `400 21px ${numFont}`;
      ctx.fillText(String(qty), qtyX, y + 18);
      ctx.fillText(formatCurrency(rate, invoice.currency), rateX, y + 18);

      ctx.fillStyle = '#0F172A';
      ctx.font = `600 21px ${numFont}`;
      ctx.fillText(formatCurrency(lineTotal, invoice.currency), rightX - 12, y + 18);

      y += rowH;
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(padX, y - 1, contentW, 1.5);
    });
  }

  y += 36;

  // Totals Summary Block
  const sumLabelX = rightX - 420;
  const drawSummaryLine = (label: string, val: string, isGrand = false) => {
    if (isGrand) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(sumLabelX, y, 420, 2.5);
      y += 22;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = isGrand ? '#0F172A' : '#475569';
    ctx.font = `${isGrand ? '700 25px' : '400 21px'} ${bodyFont}`;
    ctx.fillText(label, sumLabelX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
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
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(padX, y, contentW, 2);
  y += 30;

  ctx.textAlign = 'left';
  if (notesLines.length > 0) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 18px ${bodyFont}`;
    ctx.fillText('Notes & payment instructions', padX, y);
    y += 30;

    ctx.fillStyle = '#475569';
    ctx.font = `400 20px ${bodyFont}`;
    notesLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 28;
    });
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 19px ${bodyFont}`;
    ctx.fillText(
      `Thank you for your business. Reference ${invoice.invoiceNumber || 'this invoice'} with your payment.`,
      padX,
      y
    );
  }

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
