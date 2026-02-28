import { Schema, model } from 'mongoose';

const companyProfileSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    companyName: { type: String, default: 'OpenInvoice Ltd' },
    logoUrl: { type: String, default: null },
    addressLine1: { type: String, default: '' },
    addressLine2: { type: String, default: '' },
    postalCode: { type: String, default: '' },
    city: { type: String, default: '' },
    country: { type: String, default: 'Finland' },
    businessId: { type: String, default: '' },
    vatId: { type: String, default: '' },
    iban: { type: String, default: '' },
    bic: { type: String, default: '' },
    bankName: { type: String, default: '' },
    paymentTermDays: { type: Number, default: 14, min: 1 },
    lateInterestPercent: { type: Number, default: 8, min: 0 },
    paymentPolicyText: { type: String, default: 'Please pay within agreed payment terms.' }
  },
  { timestamps: true }
);

export const CompanyProfileModel = model('CompanyProfile', companyProfileSchema);
