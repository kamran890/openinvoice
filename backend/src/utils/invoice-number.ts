import { InvoiceSequenceModel } from '../models/invoice-sequence.model.js';

export async function nextInvoiceNumber(issueDate: Date, prefix = 'INV'): Promise<string> {
  const yyyy = issueDate.getUTCFullYear();
  const mm = String(issueDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(issueDate.getUTCDate()).padStart(2, '0');
  const key = `${yyyy}${mm}${dd}`;

  const seq = await InvoiceSequenceModel.findOneAndUpdate(
    { key },
    { $inc: { value: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const counter = String(seq.value).padStart(4, '0');
  return `${prefix}-${key}-${counter}`;
}
