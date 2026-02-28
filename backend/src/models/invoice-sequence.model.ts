import { Schema, model } from 'mongoose';

const sequenceSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Number, required: true }
  },
  { timestamps: true }
);

export const InvoiceSequenceModel = model('InvoiceSequence', sequenceSchema);
