export type InvoiceStatus = 'draft' | 'issued' | 'paid';

export interface InvoiceItemInput {
  description: string;
  quantity: number;
  unitPriceCents: number;
}

export interface CreateInvoiceInput {
  customerId: string;
  currency: string;
  dueDate: string;
  vatCode?: string;
  vatPercent: number;
  notes?: string;
  items: InvoiceItemInput[];
}
