import mongoose, { Types } from 'mongoose';
import { CompanyProfileModel } from '../models/company-profile.model.js';
import { CustomerModel } from '../models/customer.model.js';
import { InvoiceModel } from '../models/invoice.model.js';
import { InvoiceSequenceModel } from '../models/invoice-sequence.model.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/openinvoice';

const FIN_CUSTOMERS = [
  'Nordic Pixel',
  'Helsinki Digital',
  'Aurora Build',
  'Lapland Labs',
  'Suomi Retail',
  'Baltic Code',
  'Arctic Logistics',
  'Fjord Data',
  'Tampere Motors',
  'Oulu Robotics',
  'Espoo Media',
  'Turku Trade'
];

const ABROAD_CUSTOMERS = [
  'Berlin Craft',
  'Stockholm Ventures',
  'Copenhagen Studio',
  'Oslo Systems',
  'London Quant',
  'Amsterdam Grid',
  'Paris Atelier',
  'New York Labs'
];

const ITEM_CATALOG = [
  { description: 'Design sprint package', min: 90000, max: 190000 },
  { description: 'Frontend implementation', min: 150000, max: 390000 },
  { description: 'Backend API development', min: 180000, max: 420000 },
  { description: 'PWA optimization', min: 70000, max: 180000 },
  { description: 'QA and test automation', min: 60000, max: 150000 },
  { description: 'Infrastructure setup', min: 120000, max: 260000 },
  { description: 'Consulting workshop', min: 35000, max: 90000 }
];

const VAT_CHOICES = [
  { code: 'VAT_FIN_STANDARD', percent: 24 },
  { code: 'VAT_FIN_REDUCED', percent: 14 },
  { code: 'VAT_EU_RC', percent: 0 },
  { code: 'VAT_EXPORT_0', percent: 0 },
  { code: 'VAT_NOT_SIGNIFICANT', percent: 0 }
];

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

function weightedStatus() {
  const r = Math.random();
  if (r < 0.62) return 'paid' as const;
  if (r < 0.84) return 'issued' as const;
  return 'draft' as const;
}

function dateMonthsAgo(maxMonths: number) {
  const now = new Date();
  const monthDelta = randInt(0, maxMonths);
  const d = new Date(now.getFullYear(), now.getMonth() - monthDelta, randInt(1, 28));
  d.setHours(randInt(8, 17), randInt(0, 59), randInt(0, 59), 0);
  return d;
}

function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function buildLineItem() {
  const cat = pick(ITEM_CATALOG);
  const quantity = randInt(1, 5);
  const unitPriceCents = randInt(cat.min, cat.max);
  return {
    description: cat.description,
    quantity,
    unitPriceCents,
    lineTotalCents: quantity * unitPriceCents
  };
}

async function seed() {
  await mongoose.connect(MONGODB_URI);

  await Promise.all([
    InvoiceModel.deleteMany({}),
    CustomerModel.deleteMany({}),
    InvoiceSequenceModel.deleteMany({})
  ]);

  await CompanyProfileModel.findOneAndUpdate(
    { key: 'default' },
    {
      $set: {
        key: 'default',
        companyName: 'OpenInvoice Oy',
        addressLine1: 'Aleksanterinkatu 12',
        addressLine2: '',
        postalCode: '00100',
        city: 'Helsinki',
        country: 'Finland',
        businessId: '1234567-8',
        vatId: 'FI12345678',
        iban: 'FI21 1234 5600 0007 85',
        bic: 'NDEAFIHH',
        bankName: 'Nordea',
        paymentTermDays: 14,
        lateInterestPercent: 8,
        paymentPolicyText: 'Please include invoice number as payment reference.'
      }
    },
    { upsert: true, new: true }
  );

  const customerDocs = [...FIN_CUSTOMERS, ...ABROAD_CUSTOMERS].map((name, idx) => {
    const fin = idx < FIN_CUSTOMERS.length;
    const domain = fin ? 'fi' : 'com';
    const city = fin ? pick(['Helsinki', 'Espoo', 'Tampere', 'Turku', 'Oulu']) : pick(['Berlin', 'Stockholm', 'London', 'Amsterdam', 'Paris']);
    const country = fin ? 'Finland' : pick(['Germany', 'Sweden', 'United Kingdom', 'Netherlands', 'France']);
    return {
      _id: new Types.ObjectId(),
      name,
      email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.${domain}`,
      businessId: `${randInt(1000000, 9999999)}-${randInt(0, 9)}`,
      vatId: fin ? `FI${randInt(10000000, 99999999)}` : `EU${randInt(10000000, 99999999)}`,
      addressLine1: `${randInt(1, 200)} ${pick(['Main Street', 'Harbor Road', 'Market Lane', 'Tech Avenue'])}`,
      addressLine2: '',
      postalCode: String(randInt(10000, 99999)),
      city,
      country,
      createdAt: dateMonthsAgo(12),
      updatedAt: dateMonthsAgo(6)
    };
  });

  await CustomerModel.collection.insertMany(customerDocs);

  const invoiceDocs: any[] = [];
  const todayStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let seq = 1;
  const invoiceCount = 220;

  for (let i = 0; i < invoiceCount; i += 1) {
    const customer = pick(customerDocs);
    const status = weightedStatus();
    const issueDate = status === 'draft' ? null : dateMonthsAgo(12);
    const dueDate = issueDate ? addDays(issueDate, randInt(7, 30)) : addDays(new Date(), randInt(7, 30));
    const paidDate = status === 'paid' && issueDate ? addDays(issueDate, randInt(1, 25)) : null;
    const items = Array.from({ length: randInt(1, 4) }).map(() => buildLineItem());
    const subtotalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
    const vat = pick(VAT_CHOICES);
    const vatCents = Math.round((subtotalCents * vat.percent) / 100);
    const totalCents = subtotalCents + vatCents;
    const invoiceNumber = status === 'draft' ? null : `INV-${todayStamp}-${String(seq).padStart(4, '0')}`;
    seq += 1;
    const updatedAt = status === 'paid' && paidDate ? paidDate : issueDate ?? new Date();
    const createdAt = issueDate ? addDays(issueDate, -randInt(1, 8)) : dateMonthsAgo(2);
    const id = new Types.ObjectId();

    const invoiceDoc: Record<string, unknown> = {
      _id: id,
      customerId: customer._id,
      currency: 'EUR',
      vatCode: vat.code,
      issueDate,
      paidDate,
      dueDate,
      vatPercent: vat.percent,
      subtotalCents,
      vatCents,
      totalCents,
      notes: 'Thank you for your business.',
      status,
      items,
      createdAt,
      updatedAt
    };
    if (invoiceNumber) invoiceDoc.invoiceNumber = invoiceNumber;
    invoiceDocs.push(invoiceDoc);
  }

  await InvoiceModel.collection.insertMany(invoiceDocs);

  const summary = {
    customers: customerDocs.length,
    invoices: invoiceDocs.length,
    draft: invoiceDocs.filter((i) => i.status === 'draft').length,
    issued: invoiceDocs.filter((i) => i.status === 'issued').length,
    paid: invoiceDocs.filter((i) => i.status === 'paid').length
  };

  console.log('Demo seed complete:', summary);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Demo seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
