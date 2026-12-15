import { jsPDF } from 'jspdf';
import {
  calculateInvoiceTotals,
  formatCurrencyForPdf,
  formatDisplayDate,
  getInvoiceFileName,
  InvoiceRecord,
} from '../types/invoice';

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

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 52;
  const contentWidth = pageWidth - marginX * 2;
  const rightX = pageWidth - marginX;

  const isMono = invoice.template === 'mono';
  const isEditorial = invoice.template === 'editorial';
  const bodyFont = isMono ? 'courier' : isEditorial ? 'times' : 'helvetica';
  const numFont = isMono ? 'courier' : 'helvetica';

  const inkDark: [number, number, number] = [15, 23, 42];
  const inkMuted: [number, number, number] = [100, 116, 139];
  const inkSubtle: [number, number, number] = [71, 85, 105];
  const hairline: [number, number, number] = [226, 232, 240];
  const accentBlue: [number, number, number] = [29, 78, 216];
  const emerald: [number, number, number] = [21, 128, 61];

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  let y = 54;

  if (invoice.template === 'swiss') {
    doc.setFillColor(...accentBlue);
    doc.rect(marginX, y - 16, 44, 3, 'F');
  } else if (isEditorial) {
    doc.setDrawColor(...inkDark);
    doc.setLineWidth(1.5);
    doc.line(marginX, y - 14, rightX, y - 14);
  }

  let leftHeaderY = y;
  if (options.logoDataUrl) {
    try {
      const format = options.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(options.logoDataUrl, format, marginX, leftHeaderY, 38, 38, undefined, 'FAST');
      leftHeaderY += 48;
    } catch {
      // Ignore invalid logo data gracefully
    }
  }

  doc.setFont(bodyFont, 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...inkDark);
  doc.text(invoice.fromName || 'Your Business Name', marginX, leftHeaderY + 6);

  doc.setFont(bodyFont, 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...inkDark);
  doc.text('INVOICE', rightX, y + 6, { align: 'right' });

  doc.setFont(numFont, 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...inkSubtle);
  doc.text(invoice.invoiceNumber || 'INV-001', rightX, y + 23, { align: 'right' });

  if (invoice.status === 'paid') {
    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...emerald);
    const paidLabel = invoice.paidAt
      ? `PAID - ${formatDisplayDate(invoice.paidAt)}`
      : 'PAID IN FULL';
    doc.text(paidLabel, rightX, y + 38, { align: 'right' });
  } else if (invoice.status === 'sent') {
    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...inkMuted);
    doc.text('STATUS: SENT', rightX, y + 38, { align: 'right' });
  } else {
    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...inkMuted);
    doc.text('DRAFT', rightX, y + 38, { align: 'right' });
  }

  let senderY = leftHeaderY + 22;
  doc.setFont(bodyFont, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...inkSubtle);

  const senderLines: string[] = [];
  if (invoice.fromAddress) {
    invoice.fromAddress.split('\n').forEach((line) => {
      if (line.trim()) senderLines.push(line.trim());
    });
  }
  const contactLine = [invoice.fromEmail, invoice.fromPhone].filter(Boolean).join('  |  ');
  if (contactLine) senderLines.push(contactLine);
  if (invoice.fromTaxId) senderLines.push(invoice.fromTaxId);

  senderLines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, 260);
    doc.text(wrapped, marginX, senderY);
    senderY += wrapped.length * 13;
  });

  y = Math.max(senderY + 18, y + 70);

  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.75);
  doc.line(marginX, y, rightX, y);
  y += 22;

  const metaStartY = y;

  doc.setFont(bodyFont, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...inkMuted);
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
    doc.setFillColor(248, 250, 252);
    doc.rect(marginX, startY - 12, contentWidth, 24, 'F');
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.75);
    doc.line(marginX, startY - 12, rightX, startY - 12);
    doc.line(marginX, startY + 12, rightX, startY + 12);

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...inkMuted);
    doc.text('DESCRIPTION', colDescX + 6, startY + 3);
    doc.text('QTY', colQtyX, startY + 3, { align: 'right' });
    doc.text('RATE', colRateX, startY + 3, { align: 'right' });
    doc.text('AMOUNT', colAmountX - 6, startY + 3, { align: 'right' });
    return startY + 26;
  };

  y = drawTableHeader(y);

  const itemsToPrint = invoice.items.length > 0 ? invoice.items : [];
  itemsToPrint.forEach((item) => {
    const descText = item.description.trim() || 'Untitled service item';
    const descLines: string[] = doc.splitTextToSize(descText, descMaxWidth);
    const rowHeight = Math.max(24, descLines.length * 13 + 12);

    if (y + rowHeight > pageHeight - 130) {
      doc.addPage();
      y = 56;
      y = drawTableHeader(y);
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
    doc.text(formatCurrencyForPdf(lineTotal, invoice.currency), colAmountX - 6, y, { align: 'right' });

    y += rowHeight - 8;
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.5);
    doc.line(marginX, y, rightX, y);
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
    y = 56;
  }

  y += 10;

  const totalsLabelX = rightX - 220;
  const drawTotalRow = (label: string, val: string, bold = false, isTotal = false) => {
    if (isTotal) {
      doc.setDrawColor(...inkDark);
      doc.setLineWidth(1);
      doc.line(totalsLabelX, y - 12, rightX, y - 12);
      y += 4;
    }
    doc.setFont(bodyFont, bold ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 12 : 9.5);
    doc.setTextColor(...(isTotal ? inkDark : inkSubtle));
    doc.text(label, totalsLabelX, y);

    doc.setFont(numFont, bold ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 13 : 9.5);
    doc.setTextColor(...inkDark);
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
      y = 56;
    }

    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, rightX, y);
    y += 18;

    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...inkMuted);
    doc.text('NOTES & PAYMENT INSTRUCTIONS', marginX, y);
    y += 14;

    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...inkSubtle);
    const wrappedNotes = doc.splitTextToSize(invoice.notes.trim(), contentWidth);
    doc.text(wrappedNotes, marginX, y);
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
