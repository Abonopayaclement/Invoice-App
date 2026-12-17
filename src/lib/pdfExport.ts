import { jsPDF } from 'jspdf';
import {
  APP_CREATOR_NAME,
  calculateInvoiceTotals,
  formatCurrencyForPdf,
  formatDisplayDate,
  getInvoiceFileName,
  InvoiceRecord,
} from '../types/invoice';
import { getThemePalette, hexToRgb, resolveInvoiceTheme } from '../types/theme';

interface ExportOptions {
  logoDataUrl?: string | null;
}

export function createInvoicePdfDocument(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const theme = resolveInvoiceTheme(invoice);
  const p = getThemePalette(theme);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const isLeftStripe = theme.headerStyle === 'left-stripe';
  const isBanner = theme.headerStyle === 'banner';
  const isBoxed = theme.headerStyle === 'boxed';
  const isEditorial = theme.headerStyle === 'editorial';
  const isAccentBar = theme.headerStyle === 'accent-bar';

  const marginX = isLeftStripe ? 58 : 52;
  const rightX = pageWidth - 52;
  const contentWidth = rightX - marginX;

  const isMono = theme.fontStyle === 'mono';
  const isClassic = theme.fontStyle === 'classic';
  const bodyFont = isMono ? 'courier' : isClassic ? 'times' : 'helvetica';
  const numFont = isMono ? 'courier' : 'helvetica';

  const bgRgb = hexToRgb(p.bg);
  const inkDark = hexToRgb(p.text);
  const inkSubtle = hexToRgb(p.textSubtle);
  const inkMuted = hexToRgb(p.textMuted);
  const accentRgb = hexToRgb(p.accent);
  const accentContrastRgb = hexToRgb(p.accentContrast);
  const surfaceRgb = hexToRgb(p.surface);
  const stripeRgb = hexToRgb(p.stripe);
  const hairline = hexToRgb(p.border);
  const emerald: [number, number, number] = p.isDarkBg ? [52, 211, 153] : [21, 128, 61];

  const paintPageBackground = () => {
    if (p.bg !== '#FFFFFF') {
      doc.setFillColor(...bgRgb);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');
    }
    if (isLeftStripe) {
      doc.setFillColor(...accentRgb);
      doc.rect(0, 0, 11, pageHeight, 'F');
    }
  };

  paintPageBackground();

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const senderLines: string[] = [];
  if (invoice.fromAddress) {
    invoice.fromAddress.split('\n').forEach((line) => {
      if (line.trim()) senderLines.push(line.trim());
    });
  }
  const contactLine = [invoice.fromEmail, invoice.fromPhone].filter(Boolean).join('  |  ');
  if (contactLine) senderLines.push(contactLine);
  if (invoice.fromTaxId) senderLines.push(invoice.fromTaxId);

  const statusText =
    invoice.status === 'paid'
      ? invoice.paidAt
        ? `PAID - ${formatDisplayDate(invoice.paidAt)}`
        : 'PAID IN FULL'
      : invoice.status === 'sent'
        ? 'STATUS: SENT'
        : 'DRAFT';

  const docTitle = (theme.documentTitle || 'INVOICE').toUpperCase();

  let y = 54;

  if (isBanner) {
    const bannerHeight = Math.max(
      114,
      (options.logoDataUrl ? 44 : 0) +
        (theme.industryBadge ? 14 : 0) +
        30 +
        senderLines.length * 13 +
        44
    );

    doc.setFillColor(...accentRgb);
    doc.rect(0, 0, pageWidth, bannerHeight, 'F');

    let leftY = 30;
    if (options.logoDataUrl) {
      try {
        const format = options.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
        doc.setFillColor(255, 255, 255);
        doc.rect(marginX - 4, leftY - 4, 42, 42, 'F');
        doc.addImage(options.logoDataUrl, format, marginX, leftY, 34, 34, undefined, 'FAST');
        leftY += 46;
      } catch {
        // Ignore invalid logo
      }
    }

    if (theme.industryBadge) {
      doc.setFont(bodyFont, 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...accentContrastRgb);
      doc.text(theme.industryBadge.toUpperCase(), marginX, leftY);
      leftY += 14;
    }

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...accentContrastRgb);
    doc.text(invoice.fromName || 'Your Business Name', marginX, leftY + 4);
    leftY += 18;

    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9);
    senderLines.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, 260);
      doc.text(wrapped, marginX, leftY);
      leftY += wrapped.length * 12;
    });

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...accentContrastRgb);
    doc.text(docTitle, rightX, 42, { align: 'right' });

    doc.setFont(numFont, 'normal');
    doc.setFontSize(10.5);
    doc.text(invoice.invoiceNumber || 'INV-001', rightX, 60, { align: 'right' });

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(9);
    doc.text(statusText, rightX, 76, { align: 'right' });

    y = bannerHeight + 24;
  } else {
    if (isAccentBar) {
      doc.setFillColor(...accentRgb);
      doc.rect(marginX, y - 16, 44, 3.5, 'F');
    } else if (isEditorial) {
      doc.setDrawColor(...accentRgb);
      doc.setLineWidth(1.8);
      doc.line(marginX, y - 14, rightX, y - 14);
    }

    const innerPad = isBoxed ? 14 : 0;
    if (isBoxed) {
      const boxH = Math.max(
        86,
        (options.logoDataUrl ? 44 : 0) +
          (theme.industryBadge ? 14 : 0) +
          32 +
          senderLines.length * 13 +
          24
      );
      doc.setFillColor(...surfaceRgb);
      doc.setDrawColor(...accentRgb);
      doc.setLineWidth(1.2);
      doc.rect(marginX, y - 14, contentWidth, boxH, 'FD');
    }

    let leftHeaderY = isBoxed ? y + 2 : y;
    if (options.logoDataUrl) {
      try {
        const format = options.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
        doc.addImage(
          options.logoDataUrl,
          format,
          marginX + innerPad,
          leftHeaderY,
          36,
          36,
          undefined,
          'FAST'
        );
        leftHeaderY += 46;
      } catch {
        // Ignore invalid logo
      }
    }

    if (theme.industryBadge) {
      doc.setFont(bodyFont, 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...accentRgb);
      doc.text(theme.industryBadge.toUpperCase(), marginX + innerPad, leftHeaderY);
      leftHeaderY += 13;
    }

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...inkDark);
    doc.text(invoice.fromName || 'Your Business Name', marginX + innerPad, leftHeaderY + 6);

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...(isEditorial ? inkDark : accentRgb));
    doc.text(docTitle, rightX - innerPad, (isBoxed ? y + 2 : y) + 6, { align: 'right' });

    doc.setFont(numFont, 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...inkSubtle);
    doc.text(invoice.invoiceNumber || 'INV-001', rightX - innerPad, (isBoxed ? y + 2 : y) + 23, {
      align: 'right',
    });

    doc.setFont(bodyFont, invoice.status === 'paid' ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...(invoice.status === 'paid' ? emerald : inkMuted));
    doc.text(statusText, rightX - innerPad, (isBoxed ? y + 2 : y) + 38, { align: 'right' });

    let senderY = leftHeaderY + 22;
    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...inkSubtle);

    senderLines.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, 260);
      doc.text(wrapped, marginX + innerPad, senderY);
      senderY += wrapped.length * 13;
    });

    y = Math.max(senderY + 18, y + 72);

    if (!isBoxed) {
      doc.setDrawColor(...hairline);
      doc.setLineWidth(0.75);
      doc.line(marginX, y, rightX, y);
      y += 22;
    } else {
      y += 14;
    }
  }

  const metaStartY = y;

  doc.setFont(bodyFont, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...accentRgb);
  doc.text('BILL TO', marginX, y);
  y += 15;

  doc.setFont(bodyFont, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...inkDark);
  const clientHeadline = invoice.clientName || invoice.clientCompany || 'Customer Name';
  doc.text(clientHeadline, marginX, y);
  y += 14;

  doc.setFont(bodyFont, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...inkSubtle);
  if (invoice.clientName && invoice.clientCompany) {
    doc.text(invoice.clientCompany, marginX, y);
    y += 13;
  }
  const clientContact = [invoice.clientEmail, invoice.clientPhone].filter(Boolean).join('  |  ');
  if (clientContact) {
    doc.text(clientContact, marginX, y);
    y += 13;
  }
  if (invoice.clientAddress) {
    invoice.clientAddress.split('\n').forEach((line) => {
      if (line.trim()) {
        const wrapped = doc.splitTextToSize(line.trim(), 250);
        doc.text(wrapped, marginX, y);
        y += wrapped.length * 13;
      }
    });
  }

  const metaLabelX = rightX - 185;
  let rightMetaY = metaStartY;

  const metaPairs: [string, string][] = [
    ['Issue Date', formatDisplayDate(invoice.issueDate)],
  ];
  if (invoice.includeDueDate !== false && invoice.dueDate) {
    metaPairs.push(
      ['Due Date', formatDisplayDate(invoice.dueDate)],
      ['Terms', invoice.paymentTerms || 'Net 15']
    );
  }
  metaPairs.push(['Currency', invoice.currency]);

  metaPairs.forEach(([label, val]) => {
    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...inkMuted);
    doc.text(label, metaLabelX, rightMetaY);

    doc.setFont(numFont, 'normal');
    doc.setTextColor(...inkDark);
    doc.text(val, rightX, rightMetaY, { align: 'right' });
    rightMetaY += 16;
  });

  y = Math.max(y, rightMetaY) + 22;

  const colDescX = marginX;
  const colQtyX = rightX - 195;
  const colRateX = rightX - 102;
  const colAmountX = rightX;
  const descMaxWidth = colQtyX - colDescX - 24;

  const drawTableHeader = (startY: number): number => {
    doc.setFillColor(...surfaceRgb);
    doc.rect(marginX, startY - 12, contentWidth, 24, 'F');
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.75);
    if (theme.tableStyle === 'bordered') {
      doc.rect(marginX, startY - 12, contentWidth, 24, 'S');
    } else {
      doc.line(marginX, startY - 12, rightX, startY - 12);
      doc.line(marginX, startY + 12, rightX, startY + 12);
    }

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...inkSubtle);
    doc.text('DESCRIPTION', colDescX + 6, startY + 3);
    doc.text('QTY', colQtyX, startY + 3, { align: 'right' });
    doc.text('RATE', colRateX, startY + 3, { align: 'right' });
    doc.text('AMOUNT', colAmountX - 6, startY + 3, { align: 'right' });
    return startY + 26;
  };

  y = drawTableHeader(y);

  const itemsToPrint = invoice.items.length > 0 ? invoice.items : [];
  itemsToPrint.forEach((item, idx) => {
    const descText = item.description.trim() || 'Untitled service item';
    const descLines: string[] = doc.splitTextToSize(descText, descMaxWidth);
    const rowHeight = Math.max(24, descLines.length * 13 + 12);

    if (y + rowHeight > pageHeight - 130) {
      doc.addPage();
      paintPageBackground();
      y = 56;
      y = drawTableHeader(y);
    }

    const rowTop = y - 14;
    if (theme.tableStyle === 'striped' && idx % 2 === 1) {
      doc.setFillColor(...stripeRgb);
      doc.rect(marginX, rowTop, contentWidth, rowHeight, 'F');
    }

    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const lineTotal = qty * rate;

    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...inkDark);
    doc.text(descLines, colDescX + 6, y);

    doc.setFont(numFont, 'normal');
    doc.setTextColor(...inkSubtle);
    doc.text(String(qty), colQtyX, y, { align: 'right' });
    doc.text(formatCurrencyForPdf(rate, invoice.currency), colRateX, y, { align: 'right' });

    doc.setFont(numFont, 'bold');
    doc.setTextColor(...inkDark);
    doc.text(formatCurrencyForPdf(lineTotal, invoice.currency), colAmountX - 6, y, {
      align: 'right',
    });

    y += rowHeight - 8;
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.5);
    if (theme.tableStyle === 'bordered') {
      doc.rect(marginX, rowTop, contentWidth, rowHeight, 'S');
    } else {
      doc.line(marginX, y, rightX, y);
    }
    y += 14;
  });

  if (itemsToPrint.length === 0) {
    doc.setFont(bodyFont, 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(...inkMuted);
    doc.text('No billable line items added.', colDescX + 6, y);
    y += 24;
  }

  if (y + 150 > pageHeight - 40) {
    doc.addPage();
    paintPageBackground();
    y = 56;
  }

  y += 10;

  const totalsLabelX = rightX - 220;
  const drawTotalRow = (label: string, val: string, bold = false, isTotal = false) => {
    if (isTotal) {
      doc.setDrawColor(...accentRgb);
      doc.setLineWidth(1.4);
      doc.line(totalsLabelX, y - 12, rightX, y - 12);
      y += 4;
    }
    doc.setFont(bodyFont, bold ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 12 : 9.5);
    doc.setTextColor(...(isTotal ? inkDark : inkSubtle));
    doc.text(label, totalsLabelX, y);

    doc.setFont(numFont, bold ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 13 : 9.5);
    doc.setTextColor(...(isTotal ? accentRgb : inkDark));
    doc.text(val, rightX - 6, y, { align: 'right' });
    y += isTotal ? 22 : 18;
  };

  drawTotalRow('Subtotal', formatCurrencyForPdf(totals.subtotal, invoice.currency));

  if (totals.discountAmount > 0) {
    const discLabel =
      invoice.discountType === 'percent'
        ? `Discount (${invoice.discountValue}%)`
        : 'Discount';
    drawTotalRow(discLabel, `-${formatCurrencyForPdf(totals.discountAmount, invoice.currency)}`);
  }

  if (invoice.taxRate > 0) {
    const taxTitle = `${invoice.taxLabel || 'Tax'} (${invoice.taxRate}%)`;
    drawTotalRow(taxTitle, formatCurrencyForPdf(totals.taxAmount, invoice.currency));
  }

  y += 4;
  drawTotalRow(
    invoice.status === 'paid' ? 'Total Paid' : 'Total Due',
    formatCurrencyForPdf(totals.total, invoice.currency),
    true,
    true
  );

  if (invoice.notes.trim()) {
    y += 18;
    if (y > pageHeight - 90) {
      doc.addPage();
      paintPageBackground();
      y = 56;
    }

    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, rightX, y);
    y += 18;

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...accentRgb);
    doc.text('NOTES & PAYMENT INSTRUCTIONS', marginX, y);
    y += 14;

    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...inkSubtle);
    const wrappedNotes = doc.splitTextToSize(invoice.notes.trim(), contentWidth);
    doc.text(wrappedNotes, marginX, y);
  }

  // Stamp subtle brand footer on every PDF page
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    doc.setPage(pageNum);
    const footerLineY = pageHeight - 40;
    const footerTextY = pageHeight - 25;

    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.5);
    doc.line(marginX, footerLineY, rightX, footerLineY);

    const prefix = 'Powered by Invoice App  |  ';
    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(8.5);
    const prefixWidth = doc.getTextWidth(prefix);

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(8.5);
    const brandWidth = doc.getTextWidth(APP_CREATOR_NAME);

    const totalFooterW = 10 + prefixWidth + brandWidth;
    const startX = pageWidth / 2 - totalFooterW / 2;

    doc.setFillColor(...accentRgb);
    doc.circle(startX + 2.5, footerTextY - 2.5, 2.2, 'F');

    doc.setFont(bodyFont, 'normal');
    doc.setTextColor(...inkMuted);
    doc.text(prefix, startX + 10, footerTextY);

    doc.setFont(bodyFont, 'bold');
    doc.setTextColor(...inkDark);
    doc.text(APP_CREATOR_NAME, startX + 10 + prefixWidth, footerTextY);
  }

  return doc;
}

export function buildInvoicePdfFile(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): { file: File; fileName: string } {
  const doc = createInvoicePdfDocument(invoice, options);
  const fileName = getInvoiceFileName(invoice, 'pdf');
  const blob = doc.output('blob');
  const file = new File([blob], fileName, { type: 'application/pdf' });
  return { file, fileName };
}

export function exportInvoiceToPdf(
  invoice: InvoiceRecord,
  options: ExportOptions = {}
): string {
  const doc = createInvoicePdfDocument(invoice, options);
  const fileName = getInvoiceFileName(invoice, 'pdf');
  doc.save(fileName);
  return fileName;
}
