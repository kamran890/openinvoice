import { Eye, Globe2, Home, PencilLine, Plus, UserRoundX, Users } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api, type Customer } from '@/lib/api';
import { notify } from '@/lib/notify';

type CustomerForm = {
  name: string;
  email: string;
  businessId: string;
  vatId: string;
  addressLine1: string;
  addressLine2: string;
  postalCode: string;
  city: string;
  country: string;
};

const defaults: CustomerForm = {
  name: '',
  email: '',
  businessId: '',
  vatId: '',
  addressLine1: '',
  addressLine2: '',
  postalCode: '',
  city: '',
  country: 'Finland'
};

const COUNTRIES = ['Finland', 'Sweden', 'Norway', 'Denmark', 'Estonia', 'Germany', 'Netherlands', 'France', 'United Kingdom', 'United States'];

export function CustomersPage() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ total: 0, domestic: 0, abroad: 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mode, setMode] = useState<'create' | 'view' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CustomerForm>(defaults);

  const title = useMemo(() => {
    if (mode === 'view') return 'View Customer';
    if (mode === 'edit') return 'Edit Customer';
    return 'Add Customer';
  }, [mode]);

  const load = async (targetPage = page, targetPageSize = pageSize) => {
    setLoadingRows(true);
    try {
      const res = await api.listCustomers(targetPage, targetPageSize);
      setRows(res.items);
      setTotalPages(res.totalPages);
      setTotal(res.total);
    } finally {
      setLoadingRows(false);
    }
  };

  useEffect(() => {
    load(page, pageSize).catch((err) => notify(err instanceof Error ? err.message : 'Load failed', 'error'));
  }, [page, pageSize]);

  useEffect(() => {
    setLoadingStats(true);
    api.customerStats().then(setStats).catch(() => {}).finally(() => setLoadingStats(false));
  }, [total]);

  function updateField<K extends keyof CustomerForm>(key: K, value: CustomerForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function openCreate() {
    setMode('create');
    setEditingId(null);
    setForm(defaults);
    setDrawerOpen(true);
  }

  function openWith(modeValue: 'view' | 'edit', customer: Customer) {
    setMode(modeValue);
    setEditingId(customer._id);
    setForm({
      name: customer.name ?? '',
      email: customer.email ?? '',
      businessId: customer.businessId ?? '',
      vatId: customer.vatId ?? '',
      addressLine1: customer.addressLine1 ?? '',
      addressLine2: customer.addressLine2 ?? '',
      postalCode: customer.postalCode ?? '',
      city: customer.city ?? '',
      country: customer.country ?? 'Finland'
    });
    setDrawerOpen(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('Name is required', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      notify('Enter a valid email', 'error');
      return;
    }
    try {
      if (mode === 'edit' && editingId) {
        await api.updateCustomer(editingId, form);
        notify('Customer updated', 'success');
      } else {
        await api.createCustomer(form);
        notify('Customer created', 'success');
      }
      setDrawerOpen(false);
      setForm(defaults);
      setEditingId(null);
      setPage(1);
      await load(1, pageSize);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  }

  const readOnly = mode === 'view';

  return (
    <div className="grid">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0 }}>Customers</h1>
        <button className="primary" onClick={openCreate}><Plus size={14} /> Add New Customer</button>
      </div>

      <div className="grid kpi three">
        <div className="card kpi"><span className="muted"><Users size={14} /> Total Customers</span><strong>{loadingStats ? <span className="skeleton-text" /> : stats.total}</strong></div>
        <div className="card kpi"><span className="muted"><Home size={14} /> Domestic Customers</span><strong>{loadingStats ? <span className="skeleton-text" /> : stats.domestic}</strong></div>
        <div className="card kpi"><span className="muted"><Globe2 size={14} /> Abroad Customers</span><strong>{loadingStats ? <span className="skeleton-text" /> : stats.abroad}</strong></div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="muted">Items per page</span>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        <div className="table-scroll customer-table-desktop">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Business ID</th>
                <th>VAT ID</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loadingRows && rows.map((c) => (
                <tr key={c._id}>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.businessId || '-'}</td>
                  <td>{c.vatId || '-'}</td>
                  <td>
                    <div className="action-row">
                      <button className="action-btn" onClick={() => openWith('view', c)}><Eye size={14} /> View</button>
                      <button className="action-btn" onClick={() => openWith('edit', c)}><PencilLine size={14} /> Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
              {loadingRows && Array.from({ length: 6 }).map((_, idx) => (
                <tr key={`cust-skeleton-${idx}`}>
                  <td colSpan={5}><div className="skeleton-line" /></td>
                </tr>
              ))}
              {!loadingRows && !rows.length && (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <UserRoundX size={22} />
                      <strong>No customers yet</strong>
                      <span className="muted">Add your first customer to start invoicing.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="customer-mobile-list">
          {!loadingRows && rows.map((c) => (
            <article key={c._id} className="invoice-mobile-card">
              <strong>{c.name}</strong>
              <div className="muted">{c.email}</div>
              <div className="muted">Business ID: {c.businessId || '-'}</div>
              <div className="muted">VAT ID: {c.vatId || '-'}</div>
              <div className="action-row" style={{ marginTop: 8 }}>
                <button className="action-btn" onClick={() => openWith('view', c)}><Eye size={14} /></button>
                <button className="action-btn" onClick={() => openWith('edit', c)}><PencilLine size={14} /></button>
              </div>
            </article>
          ))}
          {loadingRows && Array.from({ length: 4 }).map((_, idx) => (
            <article key={`cust-mobile-skeleton-${idx}`} className="invoice-mobile-card">
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
              <div className="skeleton-line short" />
            </article>
          ))}
          {!loadingRows && !rows.length && (
            <article className="invoice-mobile-card empty-state">
              <UserRoundX size={22} />
              <strong>No customers yet</strong>
              <span className="muted">Tap Add New Customer to begin.</span>
            </article>
          )}
        </div>

        <div className="action-row mobile-safe-actions" style={{ marginTop: 12 }}>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Prev</button>
          <span className="muted">Page {page} / {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>Next</button>
        </div>
      </div>

      <aside className={`entity-drawer customer-drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="notif-head">
          <strong>{title}</strong>
          <button onClick={() => setDrawerOpen(false)}>Close</button>
        </div>
        <form className="form-grid" onSubmit={onSubmit}>
          <label>Name<input value={form.name} onChange={(e) => updateField('name', e.target.value)} readOnly={readOnly} required /></label>
          <label>Email<input value={form.email} onChange={(e) => updateField('email', e.target.value)} readOnly={readOnly} required /></label>
          <label>Business ID<input value={form.businessId} onChange={(e) => updateField('businessId', e.target.value)} readOnly={readOnly} /></label>
          <label>VAT ID<input value={form.vatId} onChange={(e) => updateField('vatId', e.target.value)} readOnly={readOnly} /></label>
          <label>Address line 1<input value={form.addressLine1} onChange={(e) => updateField('addressLine1', e.target.value)} readOnly={readOnly} /></label>
          <label>Address line 2<input value={form.addressLine2} onChange={(e) => updateField('addressLine2', e.target.value)} readOnly={readOnly} /></label>
          <label>Postal code<input value={form.postalCode} onChange={(e) => updateField('postalCode', e.target.value)} readOnly={readOnly} /></label>
          <label>City<input value={form.city} onChange={(e) => updateField('city', e.target.value)} readOnly={readOnly} /></label>
          <label>Country
            <select value={form.country} onChange={(e) => updateField('country', e.target.value)} disabled={readOnly}>
              {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
            </select>
          </label>
          {!readOnly && (
            <div className="action-row mobile-safe-actions">
              <button className="primary" type="submit">{mode === 'edit' ? 'Save Changes' : 'Create Customer'}</button>
            </div>
          )}
        </form>
      </aside>
    </div>
  );
}
