import { Schema, model, Types } from 'mongoose';

const invoiceItemSchema = new Schema(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0.01 },
    unitPriceCents: { type: Number, required: true, min: 0 },
    lineTotalCents: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const invoiceSchema = new Schema(
  {
    invoiceNumber: { type: String, unique: true, sparse: true },
    customerId: { type: Types.ObjectId, ref: 'Customer', required: true },
    currency: { type: String, required: true, uppercase: true, default: 'EUR' },
    vatCode: { type: String, required: true, default: 'STD' },
    issueDate: { type: Date, default: null },
    paidDate: { type: Date, default: null },
    dueDate: { type: Date, required: true },
    vatPercent: { type: Number, required: true, min: 0 },
    subtotalCents: { type: Number, required: true, min: 0 },
    vatCents: { type: Number, required: true, min: 0 },
    totalCents: { type: Number, required: true, min: 0 },
    notes: { type: String, default: null },
    status: {
      type: String,
      enum: ['draft', 'issued', 'paid'],
      default: 'draft',
      required: true
    },
    items: { type: [invoiceItemSchema], required: true, validate: (v: unknown[]) => v.length > 0 }
  },
  { timestamps: true }
);

invoiceSchema.index({ createdAt: -1 });

export const InvoiceModel = model('Invoice', invoiceSchema);
