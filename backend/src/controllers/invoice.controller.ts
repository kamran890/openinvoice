import type { Request, Response } from 'express';
import { createInvoice, getInvoiceById, getInvoiceStats, issueInvoice, listInvoices, markInvoicePaid, updateDraftInvoice } from '../services/invoice.service.js';
import { renderInvoicePdf } from '../utils/pdf-renderer.js';
import { getVatCode, VAT_CODES } from '../utils/vat-codes.js';
import { getCompanyProfile } from '../services/company-profile.service.js';

export async function postInvoice(req: Request, res: Response) {
  const created = await createInvoice(req.body);
  res.status(201).json(created);
}

export async function postIssueInvoice(req: Request, res: Response) {
  const issued = await issueInvoice(req.params.id);
  res.json(issued);
}

export async function postMarkInvoicePaid(req: Request, res: Response) {
  const paymentDate = String(req.body?.paymentDate ?? '').trim();
  if (!paymentDate) {
    res.status(400).json({ error: 'paymentDate is required' });
    return;
  }
  const paid = await markInvoicePaid(req.params.id, paymentDate);
  res.json(paid);
}

export async function putDraftInvoice(req: Request, res: Response) {
  const updated = await updateDraftInvoice(req.params.id, req.body);
  res.json(updated);
}

export async function getInvoices(req: Request, res: Response) {
  const page = Number(req.query.page ?? 1);
  const pageSize = Number(req.query.pageSize ?? 20);
  const data = await listInvoices(Math.max(page, 1), Math.max(Math.min(pageSize, 100), 1));
  res.json(data);
}

export async function getInvoicesStats(_req: Request, res: Response) {
  const data = await getInvoiceStats();
  res.json(data);
}

export async function getInvoicePdf(req: Request, res: Response) {
  const [invoice, companyProfile] = await Promise.all([getInvoiceById(req.params.id), getCompanyProfile()]);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }

  const vat = getVatCode((invoice as any).vatCode);
  const content = renderInvoicePdf({ ...(invoice as any), companyProfile, vatNote: vat.note, vatLabel: vat.label } as any);
  const name = `${invoice.invoiceNumber ?? `invoice-${invoice._id}`}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename=\"${name}\"`);
  res.send(content);
}

export async function getInvoice(req: Request, res: Response) {
  const invoice = await getInvoiceById(req.params.id);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  res.json(invoice);
}

export async function postInvoiceEmail(req: Request, res: Response) {
  const to = String(req.body?.to ?? '').trim();
  if (!to) {
    res.status(400).json({ error: 'Recipient email is required' });
    return;
  }
  res.status(501).json({ error: 'Invoice email sending is not implemented yet' });
}

export async function getVatCodes(_req: Request, res: Response) {
  res.json(VAT_CODES);
}
