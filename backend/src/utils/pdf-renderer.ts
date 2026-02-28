interface InvoiceLike {
  invoiceNumber?: string | null;
  currency: string;
  vatCode?: string;
  dueDate: Date | string;
  issueDate?: Date | string | null;
  vatPercent: number;
  subtotalCents: number;
  vatCents: number;
  totalCents: number;
  notes?: string | null;
  status: string;
  items: Array<{ description: string; quantity: number; unitPriceCents: number; lineTotalCents: number }>;
  customerId?: {
    name?: string;
    email?: string;
    businessId?: string | null;
    vatId?: string | null;
    addressLine1?: string | null;
    addressLine2?: string | null;
    postalCode?: string | null;
    city?: string | null;
    country?: string | null;
  };
  companyProfile?: {
    companyName?: string;
    logoUrl?: string | null;
    addressLine1?: string;
    addressLine2?: string;
    postalCode?: string;
    city?: string;
    country?: string;
    businessId?: string;
    vatId?: string;
    iban?: string;
    bic?: string;
    bankName?: string;
    paymentTermDays?: number;
    lateInterestPercent?: number;
    paymentPolicyText?: string;
  };
  vatNote?: string;
  vatLabel?: string;
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function fmtDate(value: Date | string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toISOString().slice(0, 10);
}

function money(currency: string, cents: number): string {
  const value = (cents / 100).toFixed(2);
  return currency === 'EUR' ? `EUR ${value}` : `${currency} ${value}`;
}

function text(lines: string[], font: 'F1' | 'F2', size: number, x: number, y: number, content: string) {
  lines.push(`BT /${font} ${size} Tf ${x} ${y} Td (${esc(content)}) Tj ET`);
}

function parseJpegDataUrl(url?: string | null): { data: Buffer; width: number; height: number } | null {
  if (!url) return null;
  const match = url.match(/^data:image\/jpe?g;base64,([a-zA-Z0-9+/=]+)$/);
  if (!match) return null;
  const data = Buffer.from(match[1], 'base64');
  if (data.length < 12 || data[0] !== 0xff || data[1] !== 0xd8) return null;

  let i = 2;
  while (i + 9 < data.length) {
    if (data[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = data[i + 1];
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const segmentLength = (data[i + 2] << 8) | data[i + 3];
    if (segmentLength < 2 || i + 2 + segmentLength > data.length) break;
    const isSof = [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker);
    if (isSof) {
      const height = (data[i + 5] << 8) | data[i + 6];
      const width = (data[i + 7] << 8) | data[i + 8];
      if (width > 0 && height > 0) return { data, width, height };
      break;
    }
    i += 2 + segmentLength;
  }

  return null;
}

export function renderInvoicePdf(invoice: InvoiceLike): Buffer {
  const customerName = invoice.customerId?.name ?? 'Customer';
  const customerEmail = invoice.customerId?.email ?? '';
  const number = invoice.invoiceNumber || 'DRAFT';
  const cp = invoice.companyProfile ?? {};
  const companyName = cp.companyName || 'openinvoice Ltd';
  const logo = parseJpegDataUrl(cp.logoUrl);

  const lines: string[] = [];
  lines.push('0 0 0 rg');

  let titleX = 50;
  if (logo) {
    const maxW = 92;
    const maxH = 40;
    const ratio = Math.min(maxW / logo.width, maxH / logo.height);
    const w = Math.max(1, logo.width * ratio);
    const h = Math.max(1, logo.height * ratio);
    const y = 776 - h;
    lines.push(`q ${w} 0 0 ${h} 56 ${y} cm /Im1 Do Q`);
    titleX = 160;
  }

  text(lines, 'F2', 22, titleX, 788, companyName);
  text(lines, 'F1', 10, 56, 744, `Invoice No: ${number}`);
  text(lines, 'F1', 10, 56, 728, `Issue Date: ${fmtDate(invoice.issueDate)}`);
  text(lines, 'F1', 10, 56, 712, `Due Date: ${fmtDate(invoice.dueDate)}`);

  lines.push('0.99 0.99 0.99 rg 328 688 222 110 re f');
  lines.push('0.85 0.88 0.93 RG 328 688 222 110 re S');
  lines.push('0 0 0 rg');
  text(lines, 'F2', 11, 338, 784, 'Bill To');
  text(lines, 'F1', 10, 338, 768, customerName);
  text(lines, 'F1', 9, 338, 754, customerEmail || '-');
  text(lines, 'F1', 9, 338, 740, [invoice.customerId?.addressLine1, invoice.customerId?.addressLine2].filter(Boolean).join(', ') || '-');
  text(
    lines,
    'F1',
    9,
    338,
    726,
    [invoice.customerId?.postalCode, invoice.customerId?.city, invoice.customerId?.country].filter(Boolean).join(' ') || '-'
  );
  text(lines, 'F1', 9, 338, 712, `Business ID: ${invoice.customerId?.businessId || '-'}`);
  text(lines, 'F1', 9, 338, 700, `VAT ID: ${invoice.customerId?.vatId || '-'}`);

  lines.push('0.95 0.95 0.95 rg 50 660 500 18 re f');
  lines.push('0 0 0 rg');
  text(lines, 'F2', 10, 54, 665, 'Description');
  text(lines, 'F2', 10, 320, 665, 'Qty');
  text(lines, 'F2', 10, 390, 665, 'Unit');
  text(lines, 'F2', 10, 470, 665, 'Amount');

  let y = 644;
  for (const item of invoice.items.slice(0, 18)) {
    text(lines, 'F1', 9, 54, y, item.description);
    text(lines, 'F1', 9, 322, y, String(item.quantity));
    text(lines, 'F1', 9, 390, y, money(invoice.currency, item.unitPriceCents));
    text(lines, 'F1', 9, 470, y, money(invoice.currency, item.lineTotalCents));
    y -= 14;
  }

  const totalsY = Math.max(268, y - 18);
  text(lines, 'F1', 10, 360, totalsY, 'Subtotal:');
  text(lines, 'F1', 10, 470, totalsY, money(invoice.currency, invoice.subtotalCents));
  text(lines, 'F1', 10, 360, totalsY - 16, `VAT ${invoice.vatPercent}%:`);
  text(lines, 'F1', 10, 470, totalsY - 16, money(invoice.currency, invoice.vatCents));
  text(lines, 'F2', 11, 360, totalsY - 34, 'Total:');
  text(lines, 'F2', 11, 470, totalsY - 34, money(invoice.currency, invoice.totalCents));
  text(lines, 'F1', 9, 56, totalsY - 58, `VAT Code: ${invoice.vatLabel || invoice.vatCode || 'STD'}`);
  text(lines, 'F1', 9, 56, totalsY - 72, invoice.vatNote || 'VAT according to selected VAT code.');

  lines.push('0.97 0.98 1 rg 50 132 500 94 re f');
  lines.push('0.85 0.88 0.93 RG 50 132 500 94 re S');
  lines.push('0 0 0 rg');
  text(lines, 'F2', 10, 58, 208, 'Payment Details');
  text(lines, 'F1', 9, 58, 192, `Bank: ${cp.bankName || '-'}`);
  text(lines, 'F1', 9, 58, 178, `IBAN: ${cp.iban || '-'}   BIC: ${cp.bic || '-'}`);
  text(lines, 'F1', 9, 58, 164, `Payment term: ${String(cp.paymentTermDays ?? 14)} days`);
  text(lines, 'F1', 9, 58, 150, `Late interest: ${String(cp.lateInterestPercent ?? 8)}%`);
  text(lines, 'F1', 9, 58, 138, cp.paymentPolicyText || invoice.notes || 'Thank you for your business.');

  lines.push('0.99 0.99 0.99 rg 50 58 500 54 re f');
  lines.push('0.85 0.88 0.93 RG 50 58 500 54 re S');
  lines.push('0 0 0 rg');
  text(lines, 'F2', 10, 58, 98, 'From');
  text(lines, 'F1', 9, 58, 84, companyName);
  text(lines, 'F1', 9, 58, 72, [cp.addressLine1, cp.addressLine2, cp.postalCode, cp.city, cp.country].filter(Boolean).join(', ') || '-');
  text(lines, 'F1', 9, 58, 62, `Business ID: ${cp.businessId || '-'}  VAT ID: ${cp.vatId || '-'}`);
  text(lines, 'F1', 8, 50, 30, 'This invoice is generated by openinvoice (MIT License).');

  const stream = Buffer.from(lines.join('\n'), 'latin1');

  const imageObjectId = logo ? 7 : 0;
  const pageResources = logo
    ? `<< /Font << /F1 5 0 R /F2 6 0 R >> /XObject << /Im1 ${imageObjectId} 0 R >> >>`
    : '<< /Font << /F1 5 0 R /F2 6 0 R >> >>';

  const objects: Buffer[] = [];
  objects.push(Buffer.from('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n'));
  objects.push(Buffer.from('2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n'));
  objects.push(Buffer.from(`3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources ${pageResources} >> endobj\n`));
  objects.push(Buffer.concat([Buffer.from(`4 0 obj << /Length ${stream.length} >> stream\n`), stream, Buffer.from('\nendstream endobj\n')]));
  objects.push(Buffer.from('5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n'));
  objects.push(Buffer.from('6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n'));
  if (logo) {
    objects.push(
      Buffer.concat([
        Buffer.from(
          `7 0 obj << /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.data.length} >> stream\n`
        ),
        logo.data,
        Buffer.from('\nendstream endobj\n')
      ])
    );
  }

  const pdf = Buffer.from('%PDF-1.4\n', 'latin1');
  const chunks: Buffer[] = [pdf];
  const offsets: number[] = [0];
  let length = pdf.length;

  for (const obj of objects) {
    offsets.push(length);
    chunks.push(obj);
    length += obj.length;
  }

  const xrefStart = length;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  chunks.push(Buffer.from(xref, 'latin1'));
  chunks.push(Buffer.from(`trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`, 'latin1'));

  return Buffer.concat(chunks);
}
