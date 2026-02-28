import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Building2, ClipboardList, Eye, FileText } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { api, type VatCode } from '@/lib/api';
import { notify } from '@/lib/notify';

type LineItem = { description: string; quantity: number; unitPriceCents: number };

function eur(cents: number) {
  return `EUR ${(cents / 100).toFixed(2)}`;
}

export function NewInvoicePage() {
  const [params] = useSearchParams();
  const draftId = params.get('draft');
  const [customers, setCustomers] = useState<Array<any>>([]);
  const [customerId, setCustomerId] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [dueDate, setDueDate] = useState('');
  const [vatCodes, setVatCodes] = useState<VatCode[]>([]);
  const [vatCode, setVatCode] = useState('STD');
  const [vatPercent, setVatPercent] = useState(25.5);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<LineItem[]>([{ description: 'Consulting', quantity: 4, unitPriceCents: 9500 }]);
  const [step, setStep] = useState(1);
  const [lastInvoiceId, setLastInvoiceId] = useState<string | null>(draftId);

  useEffect(() => {
    const loader: Promise<any>[] = [api.listCustomersAll(), api.listVatCodes(), api.getCompanyProfile()];
    if (draftId) loader.push(api.getInvoice(draftId));
    Promise.all(loader)
      .then((res) => {
        const customerRes = res[0];
        const codes = res[1];
        const profile = res[2];
        const existingDraft = draftId ? res[3] : null;
        const rows = customerRes.items;
        setCustomers(rows);
        setVatCodes(codes);

        const code = codes.find((c: VatCode) => c.code === 'STD') ?? codes[0];
        if (code) {
          setVatCode(code.code);
          setVatPercent(code.percent);
        }

        const paymentDays = Number(profile.paymentTermDays ?? 14);
        setDueDate(new Date(Date.now() + paymentDays * 86400000).toISOString().slice(0, 10));

        if (rows[0]) {
          setCustomerId(rows[0]._id);
        }

        if (existingDraft) {
          setCustomerId(existingDraft.customerId?._id ?? '');
          setCurrency(existingDraft.currency ?? 'EUR');
          setDueDate(String(existingDraft.dueDate ?? '').slice(0, 10));
          setVatCode(existingDraft.vatCode ?? 'STD');
          setVatPercent(Number(existingDraft.vatPercent ?? 0));
          setNotes(existingDraft.notes ?? '');
          setItems((existingDraft.items ?? []).map((it: any) => ({ description: it.description, quantity: it.quantity, unitPriceCents: it.unitPriceCents })));
          setLastInvoiceId(existingDraft._id);
        }
      })
      .catch(() => {
        setDueDate(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
      });
  }, [draftId]);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, i) => sum + Math.round(i.quantity * i.unitPriceCents), 0);
    const vat = Math.round((subtotal * vatPercent) / 100);
    return { subtotal, vat, total: subtotal + vat };
  }, [items, vatPercent]);

  function updateItem(index: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((prev) => [...prev, { description: '', quantity: 1, unitPriceCents: 10000 }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function onGenerate(e: FormEvent) {
    e.preventDefault();
    if (!customerId) {
      notify('Please select a customer', 'error');
      return;
    }
    if (!dueDate || Number.isNaN(new Date(dueDate).getTime())) {
      notify('Please choose a valid due date', 'error');
      return;
    }
    if (items.length === 0) {
      notify('Add at least one line item', 'error');
      return;
    }
    if (items.some((it) => !it.description.trim() || it.quantity <= 0 || it.unitPriceCents < 0)) {
      notify('Check line items: description, quantity and unit price are required', 'error');
      return;
    }

    try {
      const payload = { customerId, currency, dueDate, vatCode, vatPercent, notes, items };
      const created: any = lastInvoiceId ? await api.updateDraftInvoice(lastInvoiceId, payload) : await api.createInvoice(payload);
      setLastInvoiceId(created._id);
      notify(lastInvoiceId ? 'Draft invoice updated' : 'Draft invoice created', 'success');
      setStep(4);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save draft failed', 'error');
    }
  }

  async function onDownloadDraft() {
    if (!lastInvoiceId) return;
    try {
      const response = await fetch(api.invoicePdfUrl(lastInvoiceId));
      if (!response.ok) throw new Error('Failed to download PDF');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `draft-${lastInvoiceId.slice(-6)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify('Draft PDF downloaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Download failed', 'error');
    }
  }

  return (
    <div className="grid">
      <h1>{draftId ? 'Edit Draft Invoice' : 'New Invoice'}</h1>
      <div className="wizard-progress">
        <div className="wizard-progress-fill" style={{ width: `${(step / 4) * 100}%` }} />
      </div>
      <div className="stepper">
        <button type="button" className={step === 1 ? 'active' : ''} onClick={() => setStep(1)}><Building2 size={14} /> 1. Company</button>
        <button type="button" className={step === 2 ? 'active' : ''} onClick={() => setStep(2)}><FileText size={14} /> 2. VAT Code</button>
        <button type="button" className={step === 3 ? 'active' : ''} onClick={() => setStep(3)}><ClipboardList size={14} /> 3. Items</button>
        <button type="button" className={step === 4 ? 'active' : ''} onClick={() => setStep(4)}><Eye size={14} /> 4. Review</button>
      </div>

      <form className="card form-grid" onSubmit={onGenerate}>
        {step === 1 && (
          <>
            <label>Customer
              <select value={customerId} onChange={(e) => {
                setCustomerId(e.target.value);
              }} required>
                {customers.map((c) => (<option key={c._id} value={c._id}>{c.name} ({c.email})</option>))}
              </select>
            </label>
            <label>Currency
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="SEK">SEK</option>
                <option value="NOK">NOK</option>
                <option value="GBP">GBP</option>
              </select>
            </label>
            <label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
          </>
        )}

        {step === 2 && (
          <>
            <label>VAT code
              <select
                value={vatCode}
                onChange={(e) => {
                  const next = e.target.value;
                  setVatCode(next);
                  const def = vatCodes.find((c) => c.code === next);
                  if (def) setVatPercent(def.percent);
                }}
              >
                {vatCodes.map((v) => (<option key={v.code} value={v.code}>{v.label}</option>))}
              </select>
            </label>
            <label>VAT % (from code)<input type="number" value={vatPercent} readOnly /></label>
            {vatCodes.length > 0 && <p className="muted">{vatCodes.find((v) => v.code === vatCode)?.note}</p>}
          </>
        )}

        {step === 3 && (
          <>
            <div className="item-row item-head">
              <div>Description</div>
              <div>Quantity</div>
              <div>Unit Price</div>
              <div />
            </div>
            <div className="items-list">
              {items.map((item, i) => (
                <div key={i} className="item-row">
                  <input placeholder="Description" value={item.description} onChange={(e) => updateItem(i, { description: e.target.value })} />
                  <input type="number" min={0.01} step={0.01} value={item.quantity} onChange={(e) => updateItem(i, { quantity: Number(e.target.value) })} />
                  <input type="number" min={0} step={0.01} value={(item.unitPriceCents / 100).toFixed(2)} onChange={(e) => updateItem(i, { unitPriceCents: Math.round(Number(e.target.value) * 100) })} />
                  <button type="button" onClick={() => removeItem(i)}>Remove</button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addItem}>+ Add item</button>
            <label>Notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} /></label>
          </>
        )}

        {step === 4 && (
          <>
            <div className="card" style={{ background: '#f8fafc' }}>
              <strong>Summary</strong>
              <p className="muted">Currency: {currency}</p>
              <p className="muted">VAT code: {vatCodes.find((v) => v.code === vatCode)?.label ?? vatCode}</p>
              <p className="muted">Subtotal: {eur(totals.subtotal)}</p>
              <p className="muted">VAT: {eur(totals.vat)}</p>
              <p><strong>Total: {eur(totals.total)}</strong></p>
            </div>
            {lastInvoiceId && (
              <div className="card form-grid">
                <div className="draft-ready-head">
                  <div>
                    <strong>Draft ready</strong>
                    <p className="muted" style={{ margin: '4px 0 0' }}>Preview is shown below. You can update fields and save again.</p>
                  </div>
                  <div className="action-row mobile-safe-actions">
                    <button type="submit" className="primary">Save Draft</button>
                    <button type="button" onClick={onDownloadDraft}>Download PDF</button>
                  </div>
                </div>
                <iframe className="pdf-frame" title="Draft PDF preview" src={api.invoicePdfUrl(lastInvoiceId)} />
              </div>
            )}
          </>
        )}

        <div className="action-row mobile-safe-actions">
          {step < 4 && (
            <button
              type="button"
              onClick={() => {
                if (step === 1) {
                  if (!customerId) {
                    notify('Select a customer before continuing', 'error');
                    return;
                  }
                  if (!dueDate) {
                    notify('Select due date before continuing', 'error');
                    return;
                  }
                }
                if (step === 3 && items.some((it) => !it.description.trim() || it.quantity <= 0)) {
                  notify('Fix line items before continuing', 'error');
                  return;
                }
                setStep((s) => Math.min(4, s + 1));
              }}
            >
              Next
            </button>
          )}
          {step === 4 && !lastInvoiceId && <button className="primary" type="submit">Generate Draft Invoice</button>}
        </div>
      </form>
    </div>
  );
}
