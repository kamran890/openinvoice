import { Types } from 'mongoose';
import { InvoiceModel } from '../models/invoice.model.js';
import { CustomerModel } from '../models/customer.model.js';
import { nextInvoiceNumber } from '../utils/invoice-number.js';
import { toCentsFromQtyPrice, vatCents } from '../utils/money.js';
import type { CreateInvoiceInput } from '../types/invoice.js';
import { getVatCode } from '../utils/vat-codes.js';

export async function createInvoice(input: CreateInvoiceInput) {
  if (!Types.ObjectId.isValid(input.customerId)) throw new Error('Invalid customerId');
  if (!Array.isArray(input.items) || input.items.length === 0) throw new Error('At least one line item is required');
  const dueDate = new Date(input.dueDate);
  if (Number.isNaN(dueDate.getTime())) throw new Error('Invalid due date');
  const currency = String(input.currency || 'EUR').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency must be a 3-letter code');
  const customer = await CustomerModel.findById(input.customerId).lean();
  if (!customer) throw new Error('Customer not found');

  const items = input.items.map((it) => ({
    description: String(it.description ?? '').trim(),
    quantity: it.quantity,
    unitPriceCents: it.unitPriceCents,
    lineTotalCents: toCentsFromQtyPrice(it.quantity, it.unitPriceCents)
  }));
  if (items.some((it) => !it.description || !Number.isFinite(it.quantity) || it.quantity <= 0 || !Number.isFinite(it.unitPriceCents) || it.unitPriceCents < 0)) {
    throw new Error('Invalid line items');
  }

  const subtotalCents = items.reduce((acc, item) => acc + item.lineTotalCents, 0);
  const vatDef = getVatCode(input.vatCode);
  const normalizedVatPercent = vatDef.percent;
  const vatAmount = vatCents(subtotalCents, normalizedVatPercent);
  const totalCents = subtotalCents + vatAmount;

  const doc = await InvoiceModel.create({
    customerId: new Types.ObjectId(input.customerId),
    currency,
    vatCode: vatDef.code,
    dueDate,
    vatPercent: normalizedVatPercent,
    subtotalCents,
    vatCents: vatAmount,
    totalCents,
    notes: input.notes ?? null,
    status: 'draft',
    items
  });

  return doc.toObject();
}

export async function updateDraftInvoice(invoiceId: string, input: CreateInvoiceInput) {
  if (!Types.ObjectId.isValid(invoiceId)) throw new Error('Invalid invoice id');
  if (!Types.ObjectId.isValid(input.customerId)) throw new Error('Invalid customerId');
  if (!Array.isArray(input.items) || input.items.length === 0) throw new Error('At least one line item is required');
  const dueDate = new Date(input.dueDate);
  if (Number.isNaN(dueDate.getTime())) throw new Error('Invalid due date');
  const currency = String(input.currency || 'EUR').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency must be a 3-letter code');
  const customer = await CustomerModel.findById(input.customerId).lean();
  if (!customer) throw new Error('Customer not found');

  const invoice = await InvoiceModel.findById(invoiceId).lean();
  if (!invoice) throw new Error('Invoice not found');
  if (invoice.status !== 'draft') throw new Error('Only draft invoices can be edited');

  const items = input.items.map((it) => ({
    description: String(it.description ?? '').trim(),
    quantity: it.quantity,
    unitPriceCents: it.unitPriceCents,
    lineTotalCents: toCentsFromQtyPrice(it.quantity, it.unitPriceCents)
  }));
  if (items.some((it) => !it.description || !Number.isFinite(it.quantity) || it.quantity <= 0 || !Number.isFinite(it.unitPriceCents) || it.unitPriceCents < 0)) {
    throw new Error('Invalid line items');
  }

  const subtotalCents = items.reduce((acc, item) => acc + item.lineTotalCents, 0);
  const vatDef = getVatCode(input.vatCode);
  const normalizedVatPercent = vatDef.percent;
  const vatAmount = vatCents(subtotalCents, normalizedVatPercent);
  const totalCents = subtotalCents + vatAmount;

  const updated = await InvoiceModel.findByIdAndUpdate(
    invoiceId,
    {
      $set: {
        customerId: new Types.ObjectId(input.customerId),
        currency,
        vatCode: vatDef.code,
        dueDate,
        vatPercent: normalizedVatPercent,
        subtotalCents,
        vatCents: vatAmount,
        totalCents,
        notes: input.notes ?? null,
        items
      }
    },
    { new: true }
  );
  if (!updated) throw new Error('Invoice not found');
  return updated.toObject();
}

export async function issueInvoice(invoiceId: string) {
  const invoice = await InvoiceModel.findById(invoiceId);
  if (!invoice) throw new Error('Invoice not found');
  if (invoice.status !== 'draft') throw new Error('Only draft invoices can be issued');

  const issueDate = new Date();
  const number = await nextInvoiceNumber(issueDate);
  invoice.status = 'issued';
  invoice.issueDate = issueDate;
  invoice.paidDate = null;
  invoice.invoiceNumber = number;

  await invoice.save();
  return invoice.toObject();
}

export async function markInvoicePaid(invoiceId: string, paymentDateRaw: string) {
  const invoice = await InvoiceModel.findById(invoiceId);
  if (!invoice) throw new Error('Invoice not found');
  if (invoice.status !== 'issued') throw new Error('Only issued invoices can be marked paid');

  const paymentDate = new Date(paymentDateRaw);
  if (Number.isNaN(paymentDate.getTime())) throw new Error('Valid payment date is required');

  invoice.status = 'paid';
  invoice.paidDate = paymentDate;
  await invoice.save();
  return invoice.toObject();
}

export async function listInvoices(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [items, total] = await Promise.all([
    InvoiceModel.find()
      .populate('customerId', 'name email businessId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    InvoiceModel.countDocuments()
  ]);

  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  };
}

export async function getInvoiceById(invoiceId: string) {
  return InvoiceModel.findById(invoiceId).populate('customerId', 'name email businessId vatId addressLine1 addressLine2 postalCode city country').lean();
}

export async function getInvoiceStats() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const sixMonthStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [facet] = await InvoiceModel.aggregate([
    {
      $addFields: {
        paidAt: {
          $ifNull: ['$paidDate', { $ifNull: ['$updatedAt', { $ifNull: ['$issueDate', '$createdAt'] }] }]
        }
      }
    },
    {
      $facet: {
        counts: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              draft: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
              issuedUnpaid: { $sum: { $cond: [{ $eq: ['$status', 'issued'] }, 1, 0] } },
              paid: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] } }
            }
          }
        ],
        revenuePaid: [{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$totalCents' } } }],
        monthPaid: [{ $match: { status: 'paid', paidAt: { $gte: monthStart, $lt: nextMonthStart } } }, { $group: { _id: null, total: { $sum: '$totalCents' } } }],
        outstandingIssued: [{ $match: { status: 'issued' } }, { $group: { _id: null, total: { $sum: '$totalCents' } } }],
        monthlyPaid: [
          { $match: { status: 'paid', paidAt: { $gte: sixMonthStart, $lt: nextMonthStart } } },
          { $group: { _id: { year: { $year: '$paidAt' }, month: { $month: '$paidAt' } }, total: { $sum: '$totalCents' } } },
          { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]
      }
    }
  ]);

  const counts = facet?.counts?.[0] ?? { total: 0, draft: 0, issuedUnpaid: 0, paid: 0 };
  const monthlyMap = new Map<string, number>();
  for (const row of facet?.monthlyPaid ?? []) {
    const key = `${row._id.year}-${row._id.month}`;
    monthlyMap.set(key, row.total ?? 0);
  }
  const monthlyPaid = Array.from({ length: 6 }).map((_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    return {
      key,
      label: d.toLocaleString(undefined, { month: 'short' }),
      totalCents: monthlyMap.get(key) ?? 0
    };
  });

  return {
    total: counts.total ?? 0,
    draft: counts.draft ?? 0,
    issuedUnpaid: counts.issuedUnpaid ?? 0,
    paid: counts.paid ?? 0,
    issued: (counts.issuedUnpaid ?? 0) + (counts.paid ?? 0),
    revenuePaidCents: facet?.revenuePaid?.[0]?.total ?? 0,
    thisMonthPaidCents: facet?.monthPaid?.[0]?.total ?? 0,
    outstandingCents: facet?.outstandingIssued?.[0]?.total ?? 0,
    monthlyPaid
  };
}
