const DEFAULT_API_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api`;
const API_BASE = (import.meta.env.VITE_API_BASE ?? DEFAULT_API_BASE).replace(/\/$/, '');

export type VatCode = { code: string; label: string; percent: number; note: string };
export type CompanyProfile = {
  companyName: string;
  logoUrl?: string | null;
  addressLine1?: string;
  addressLine2?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  businessId?: string;
  vatId?: string;
  iban?: string;
  bic?: string;
  bankName?: string;
  paymentTermDays?: number;
  lateInterestPercent?: number;
  paymentPolicyText?: string;
};

export type Customer = {
  _id: string;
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

export type InvoiceStats = {
  total: number;
  draft: number;
  issuedUnpaid: number;
  paid: number;
  issued: number;
  revenuePaidCents: number;
  thisMonthPaidCents: number;
  outstandingCents: number;
  monthlyPaid: Array<{ key: string; label: string; totalCents: number }>;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed with ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  listCustomers: (page = 1, pageSize = 20) => request<{ items: Customer[]; total: number; totalPages: number; page: number; pageSize: number }>(`/customers?page=${page}&pageSize=${pageSize}`),
  listCustomersAll: () => request<{ items: Customer[]; total: number; totalPages: number; page: number; pageSize: number }>(`/customers?page=1&pageSize=200`),
  createCustomer: (payload: { name: string; email: string; businessId?: string | null; vatId?: string | null; addressLine1?: string | null; addressLine2?: string | null; postalCode?: string | null; city?: string | null; country?: string | null }) =>
    request('/customers', { method: 'POST', body: JSON.stringify(payload) }),
  customerStats: () => request<{ total: number; domestic: number; abroad: number }>('/customers/stats'),
  updateCustomer: (id: string, payload: { name: string; email: string; businessId?: string | null; vatId?: string | null; addressLine1?: string | null; addressLine2?: string | null; postalCode?: string | null; city?: string | null; country?: string | null }) =>
    request(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  listInvoices: (page = 1, pageSize = 20) => request<{ items: any[]; total: number; totalPages: number; page: number; pageSize: number }>(`/invoices?page=${page}&pageSize=${pageSize}`),
  invoiceStats: () => request<InvoiceStats>('/invoices/stats'),
  getInvoice: (id: string) => request<any>(`/invoices/${id}`),
  listVatCodes: () => request<Array<VatCode>>('/invoices/vat-codes'),
  createInvoice: (payload: unknown) => request('/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  updateDraftInvoice: (id: string, payload: unknown) => request(`/invoices/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  issueInvoice: (id: string) => request(`/invoices/${id}/issue`, { method: 'POST', body: '{}' }),
  markInvoicePaid: (id: string, paymentDate: string) => request(`/invoices/${id}/pay`, { method: 'POST', body: JSON.stringify({ paymentDate }) }),
  emailInvoice: (id: string, to: string) => request(`/invoices/${id}/email`, { method: 'POST', body: JSON.stringify({ to }) }),
  listNotifications: () => request<Array<{ id: string; type: string; title: string; timestamp: string }>>('/notifications?limit=30'),
  getCompanyProfile: () => request<CompanyProfile>('/company-profile'),
  upsertCompanyProfile: (payload: Partial<CompanyProfile>) => request<CompanyProfile>('/company-profile', { method: 'PUT', body: JSON.stringify(payload) }),
  invoicePdfUrl: (id: string) => `${API_BASE}/invoices/${id}/pdf`
};
