import { CustomerModel } from '../models/customer.model.js';
import { InvoiceModel } from '../models/invoice.model.js';

export async function listNotifications(limit = 20) {
  const [customers, invoices] = await Promise.all([
    CustomerModel.find().sort({ createdAt: -1 }).limit(limit).lean(),
    InvoiceModel.find().sort({ updatedAt: -1 }).limit(limit).lean()
  ]);

  const customerEvents = customers.map((c) => ({
    id: `customer-${c._id}`,
    type: 'customer_created',
    title: `Customer created: ${c.name}`,
    timestamp: c.createdAt
  }));

  const invoiceEvents = invoices.map((i) => ({
    id: `invoice-${i._id}`,
    type: i.status === 'issued' ? 'invoice_issued' : i.status === 'paid' ? 'invoice_paid' : 'invoice_draft',
    title: `${i.status === 'issued' ? 'Invoice issued' : i.status === 'paid' ? 'Invoice paid' : 'Draft invoice'}: ${i.invoiceNumber ?? String(i._id).slice(-6)}`,
    timestamp: i.updatedAt
  }));

  return [...customerEvents, ...invoiceEvents]
    .sort((a, b) => new Date(b.timestamp as Date).getTime() - new Date(a.timestamp as Date).getTime())
    .slice(0, limit);
}
