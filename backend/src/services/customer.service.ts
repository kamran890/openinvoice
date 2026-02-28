import { CustomerModel } from '../models/customer.model.js';

type CreateCustomerInput = {
  name: string;
  email: string;
  businessId?: string | null;
  vatId?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  postalCode?: string | null;
  city?: string | null;
  country?: string | null;
};

function normalizeCustomerInput(input: CreateCustomerInput) {
  const normalizedCountry = String(input.country ?? '').trim();
  return {
    name: String(input.name ?? '').trim(),
    email: String(input.email ?? '').trim().toLowerCase(),
    businessId: input.businessId ?? null,
    vatId: input.vatId ?? null,
    addressLine1: input.addressLine1 ?? null,
    addressLine2: input.addressLine2 ?? null,
    postalCode: input.postalCode ?? null,
    city: input.city ?? null,
    country: normalizedCountry || 'Finland'
  };
}

export async function createCustomer(input: CreateCustomerInput) {
  const normalized = normalizeCustomerInput(input);
  if (!normalized.name) throw new Error('Customer name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) throw new Error('Valid customer email is required');

  const doc = await CustomerModel.create(normalized);
  return doc.toObject();
}

export async function updateCustomer(customerId: string, input: CreateCustomerInput) {
  const normalized = normalizeCustomerInput(input);
  if (!normalized.name) throw new Error('Customer name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) throw new Error('Valid customer email is required');

  const doc = await CustomerModel.findByIdAndUpdate(customerId, { $set: normalized }, { new: true });
  if (!doc) throw new Error('Customer not found');
  return doc.toObject();
}

export async function listCustomers(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [items, total] = await Promise.all([
    CustomerModel.find().sort({ createdAt: -1 }).skip(skip).limit(pageSize).lean(),
    CustomerModel.countDocuments()
  ]);
  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  };
}

export async function getCustomerStats() {
  const [total, domestic] = await Promise.all([
    CustomerModel.countDocuments(),
    CustomerModel.countDocuments({
      $or: [
        { country: { $regex: /^finland$/i } },
        { country: null },
        { country: '' }
      ]
    })
  ]);
  return {
    total,
    domestic,
    abroad: Math.max(0, total - domestic)
  };
}
