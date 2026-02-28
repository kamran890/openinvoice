import { CompanyProfileModel } from '../models/company-profile.model.js';

export async function getCompanyProfile() {
  let profile = await CompanyProfileModel.findOne({ key: 'default' }).lean();
  if (!profile) {
    const created = await CompanyProfileModel.create({ key: 'default' });
    profile = created.toObject();
  }
  return profile;
}

export async function upsertCompanyProfile(input: Record<string, unknown>) {
  const companyName = String(input.companyName ?? '').trim();
  if (!companyName) throw new Error('Company name is required');
  const logoUrl = String(input.logoUrl ?? '').trim();
  if (logoUrl && !(/^https?:\/\//i.test(logoUrl) || /^data:image\//i.test(logoUrl))) {
    throw new Error('Logo URL must be http(s) or uploaded image data');
  }
  const paymentTermDays = Number(input.paymentTermDays ?? 14);
  const lateInterestPercent = Number(input.lateInterestPercent ?? 8);
  if (!Number.isFinite(paymentTermDays) || paymentTermDays < 1) throw new Error('Payment term must be at least 1 day');
  if (!Number.isFinite(lateInterestPercent) || lateInterestPercent < 0) throw new Error('Late interest must be >= 0');

  const doc = await CompanyProfileModel.findOneAndUpdate(
    { key: 'default' },
    { $set: { ...input, companyName, logoUrl: logoUrl || null, paymentTermDays, lateInterestPercent, key: 'default' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  if (!doc) throw new Error('Failed to save company profile');
  return doc.toObject();
}
