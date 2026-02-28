import { CalendarCheck2, CircleDot, Download, Eye, FileSearch, FileText, PencilLine, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';

export function InvoicesPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState<{ items: any[]; totalPages: number; total: number }>({ items: [], totalPages: 1, total: 0 });
  const [stats, setStats] = useState({ total: 0, draft: 0, issued: 0 });
  const [loadingList, setLoadingList] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [payingInvoiceLabel, setPayingInvoiceLabel] = useState<string>('');
  const [payDrawerOpen, setPayDrawerOpen] = useState(false);
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));

  async function load(targetPage: number, targetPageSize = pageSize) {
    setLoadingList(true);
    try {
      const res = await api.listInvoices(targetPage, targetPageSize);
      setData({ items: res.items, totalPages: res.totalPages, total: res.total });
    } finally {
      setLoadingList(false);
    }
  }

  async function loadStats() {
    setLoadingStats(true);
    try {
      const s = await api.invoiceStats();
      setStats({ total: s.total, draft: s.draft, issued: s.issued });
    } finally {
      setLoadingStats(false);
    }
  }

  useEffect(() => {
    load(page, pageSize).catch((err) => notify(err instanceof Error ? err.message : 'Load failed', 'error'));
  }, [page, pageSize]);

  useEffect(() => {
    loadStats().catch(() => {});
  }, [data.total]);

  async function onIssue(id: string) {
    try {
      await api.issueInvoice(id);
      notify('Invoice issued', 'success');
      await Promise.all([load(page, pageSize), loadStats()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Issue failed', 'error');
    }
  }

  async function onMarkPaid() {
    if (!payingInvoiceId) return;
    if (!paymentDate) {
      notify('Select payment date', 'error');
      return;
    }
    try {
      await api.markInvoicePaid(payingInvoiceId, paymentDate);
      notify('Invoice marked as paid', 'success');
      setPayingInvoiceId(null);
      setPayDrawerOpen(false);
      await Promise.all([load(page, pageSize), loadStats()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Mark paid failed', 'error');
    }
  }

  function openPayDrawer(invoice: any) {
    setPayingInvoiceId(invoice._id);
    setPayingInvoiceLabel(invoice.invoiceNumber ?? `DRAFT-${invoice._id.slice(-4)}`);
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPayDrawerOpen(true);
  }

  async function onDownload(id: string, fallbackName?: string) {
    try {
      const response = await fetch(api.invoicePdfUrl(id));
      if (!response.ok) throw new Error('Failed to download PDF');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(fallbackName ?? `invoice-${id.slice(-6)}`).replace(/\s+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify('PDF downloaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Download failed', 'error');
    }
  }

  function statusBadge(status: string) {
    return <span className={`status-badge ${status}`}>{status}</span>;
  }

  return (
    <div className="grid">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0 }}>Invoices</h1>
        <button className="primary" onClick={() => navigate('/invoices/new')}>+ Create New Invoice</button>
      </div>

      <div className="card">
        <div className="grid kpi three" style={{ marginBottom: 12 }}>
          <div className="card kpi"><span className="muted"><FileText size={14} /> Total Invoices</span><strong>{loadingStats ? <span className="skeleton-text" /> : stats.total}</strong></div>
          <div className="card kpi"><span className="muted"><CircleDot size={14} /> Draft</span><strong>{loadingStats ? <span className="skeleton-text" /> : stats.draft}</strong></div>
          <div className="card kpi"><span className="muted"><CircleDot size={14} /> Issued</span><strong>{loadingStats ? <span className="skeleton-text" /> : stats.issued}</strong></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="muted">Items per page</span>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="table-scroll invoice-table-desktop">
          <table className="table">
            <thead>
              <tr><th>#</th><th>Status</th><th>VAT</th><th>Total</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {!loadingList && data.items.map((inv) => (
                <tr key={inv._id}>
                  <td>{inv.invoiceNumber ?? `DRAFT-${inv._id.slice(-4)}`}</td>
                  <td>{statusBadge(inv.status)}</td>
                  <td>{inv.vatPercent}%</td>
                  <td>€{(inv.totalCents / 100).toFixed(2)}</td>
                  <td>
                    <div className="action-row">
                      {inv.status === 'draft' && <button className="action-btn" onClick={() => navigate(`/invoices/new?draft=${inv._id}`)}><PencilLine size={14} /> Edit</button>}
                      {inv.status === 'draft' && <button className="action-btn" onClick={() => onIssue(inv._id)}><Send size={14} /> Issue</button>}
                      {inv.status === 'issued' && <button className="action-btn" onClick={() => openPayDrawer(inv)}><CalendarCheck2 size={14} /> Mark as paid</button>}
                      <button className="action-btn" onClick={() => setPreviewId(inv._id)}><Eye size={14} /> Preview</button>
                      <button className="action-btn" onClick={() => onDownload(inv._id, inv.invoiceNumber ?? `draft-${inv._id.slice(-4)}`)}><Download size={14} /> Download</button>
                    </div>
                  </td>
                </tr>
              ))}
              {loadingList && Array.from({ length: 6 }).map((_, idx) => (
                <tr key={`inv-skeleton-${idx}`}>
                  <td colSpan={5}><div className="skeleton-line" /></td>
                </tr>
              ))}
              {!loadingList && !data.items.length && (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <FileSearch size={22} />
                      <strong>No invoices yet</strong>
                      <span className="muted">Create your first invoice to see rows here.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="invoice-mobile-list">
          {!loadingList && data.items.map((inv) => (
            <article key={inv._id} className="invoice-mobile-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                <strong>{inv.invoiceNumber ?? `DRAFT-${inv._id.slice(-4)}`}</strong>
                {statusBadge(inv.status)}
              </div>
              <div className="muted">VAT: {inv.vatPercent}%</div>
              <div className="muted">Total: €{(inv.totalCents / 100).toFixed(2)}</div>
              <div className="action-row" style={{ marginTop: 8 }}>
                {inv.status === 'draft' && <button className="action-btn" onClick={() => navigate(`/invoices/new?draft=${inv._id}`)}><PencilLine size={14} /></button>}
                {inv.status === 'draft' && <button className="action-btn" onClick={() => onIssue(inv._id)}><Send size={14} /></button>}
                {inv.status === 'issued' && <button className="action-btn" onClick={() => openPayDrawer(inv)}><CalendarCheck2 size={14} /></button>}
                <button className="action-btn" onClick={() => setPreviewId(inv._id)}><Eye size={14} /></button>
                <button className="action-btn" onClick={() => onDownload(inv._id, inv.invoiceNumber ?? `draft-${inv._id.slice(-4)}`)}><Download size={14} /></button>
              </div>
            </article>
          ))}
          {loadingList && Array.from({ length: 4 }).map((_, idx) => (
            <article key={`inv-mobile-skeleton-${idx}`} className="invoice-mobile-card">
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
              <div className="skeleton-line short" />
            </article>
          ))}
          {!loadingList && !data.items.length && (
            <article className="invoice-mobile-card empty-state">
              <FileSearch size={22} />
              <strong>No invoices yet</strong>
              <span className="muted">Create your first invoice to get started.</span>
            </article>
          )}
        </div>

        <div className="action-row mobile-safe-actions" style={{ marginTop: 12 }}>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Prev</button>
          <span className="muted">Page {page} / {data.totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))} disabled={page >= data.totalPages}>Next</button>
        </div>
      </div>

      {previewId && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <strong>Invoice Preview</strong>
            <button onClick={() => setPreviewId(null)}>Close Preview</button>
          </div>
          <iframe className="pdf-frame" title="Invoice PDF preview" src={api.invoicePdfUrl(previewId)} />
        </div>
      )}

      <aside className={`entity-drawer pay-drawer ${payDrawerOpen ? 'open' : ''}`}>
        <div className="notif-head">
          <strong>Mark as paid</strong>
          <button onClick={() => setPayDrawerOpen(false)}>Close</button>
        </div>
        <div className="list-card">
          <div className="item-head">Invoice</div>
          <strong>{payingInvoiceLabel || '-'}</strong>
        </div>
        <div className="form-grid" style={{ marginTop: 12 }}>
          <label>Payment date
            <span className="date-input-wrap">
              <CalendarCheck2 size={16} />
              <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
            </span>
          </label>
        </div>
        <div className="action-row mobile-safe-actions" style={{ marginTop: 14 }}>
          <button className="primary" onClick={onMarkPaid} disabled={!payingInvoiceId}><CalendarCheck2 size={14} /> Mark as paid</button>
          <button onClick={() => setPayDrawerOpen(false)}>Cancel</button>
        </div>
      </aside>
    </div>
  );
}
