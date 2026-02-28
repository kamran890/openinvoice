import { Router } from 'express';
import { getInvoice, getInvoicePdf, getInvoices, getInvoicesStats, getVatCodes, postInvoice, postInvoiceEmail, postIssueInvoice, postMarkInvoicePaid, putDraftInvoice } from '../controllers/invoice.controller.js';

export const invoiceRouter = Router();

invoiceRouter.get('/', getInvoices);
invoiceRouter.get('/stats', getInvoicesStats);
invoiceRouter.get('/vat-codes', getVatCodes);
invoiceRouter.get('/:id', getInvoice);
invoiceRouter.get('/:id/pdf', getInvoicePdf);
invoiceRouter.post('/', postInvoice);
invoiceRouter.put('/:id', putDraftInvoice);
invoiceRouter.post('/:id/issue', postIssueInvoice);
invoiceRouter.post('/:id/pay', postMarkInvoicePaid);
invoiceRouter.post('/:id/email', postInvoiceEmail);
