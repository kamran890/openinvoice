import { Bell, ChartNoAxesColumn, CircleAlert, CircleCheckBig, FilePenLine, FileText, Files, Mail, Settings, Upload, UserPlus, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CustomersPage } from '@/features/customers/CustomersPage';
import { InvoicesPage } from '@/features/invoices/InvoicesPage';
import { NewInvoicePage } from '@/features/invoices/NewInvoicePage';
import { api, type CompanyProfile } from '@/lib/api';
import type { NoticeEventDetail } from '@/lib/notify';
import { notify } from '@/lib/notify';

type Toast = { id: number; message: string; level: 'info' | 'success' | 'error' };

const profileDefaults: CompanyProfile = {
  companyName: '',
  logoUrl: '',
  addressLine1: '',
  addressLine2: '',
  postalCode: '',
  city: '',
  country: 'Finland',
  businessId: '',
  vatId: '',
  iban: '',
  bic: '',
  bankName: '',
  paymentTermDays: 14,
  lateInterestPercent: 8,
  paymentPolicyText: ''
};

const COUNTRIES = ['Finland', 'Sweden', 'Norway', 'Denmark', 'Estonia', 'Germany', 'Netherlands', 'France', 'United Kingdom', 'United States'];

function linkClass(isActive: boolean) {
  return `nav-link ${isActive ? 'active' : ''}`;
}

function notificationVisual(type: string) {
  if (type.includes('paid')) {
    return { cls: 'paid', icon: <CircleCheckBig size={15} />, label: 'Invoice paid' };
  }
  if (type.includes('issued')) {
    return { cls: 'issued', icon: <FilePenLine size={15} />, label: 'Invoice issued' };
  }
  if (type.includes('draft')) {
    return { cls: 'draft', icon: <FilePenLine size={15} />, label: 'Invoice draft' };
  }
  if (type.includes('email')) {
    return { cls: 'email', icon: <Mail size={15} />, label: 'Invoice emailed' };
  }
  if (type.includes('customer')) {
    return { cls: 'customer', icon: <UserPlus size={15} />, label: 'Customer update' };
  }
  return { cls: 'general', icon: <Bell size={15} />, label: type.replace(/_/g, ' ') };
}

function toastVisual(level: Toast['level']) {
  if (level === 'success') return { icon: <CircleCheckBig size={16} />, cls: 'success' };
  if (level === 'error') return { icon: <CircleAlert size={16} />, cls: 'error' };
  return { icon: <FileText size={16} />, cls: 'info' };
}

export function App() {
  const [notifications, setNotifications] = useState<Array<{ id: string; type: string; title: string; timestamp: string }>>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState<CompanyProfile>(profileDefaults);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const location = useLocation();

  useEffect(() => {
    const pull = () => {
      api.listNotifications().then((rows) => setNotifications(rows.map((r) => ({ id: r.id, type: r.type, title: r.title, timestamp: r.timestamp })))).catch(() => {});
    };
    pull();
    const timer = window.setInterval(pull, 20000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    function onUpdate(event: Event) {
      const detail = (event as CustomEvent<{ registration?: ServiceWorkerRegistration }>).detail;
      if (detail?.registration) setSwRegistration(detail.registration);
    }

    window.addEventListener('openinvoice:update-available', onUpdate as EventListener);
    return () => window.removeEventListener('openinvoice:update-available', onUpdate as EventListener);
  }, []);

  useEffect(() => {
    function onNotice(event: Event) {
      const detail = (event as CustomEvent<NoticeEventDetail>).detail;
      const toast: Toast = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        message: detail.message,
        level: detail.level ?? 'info'
      };
      setToasts((prev) => [toast, ...prev].slice(0, 4));
      window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toast.id)), 3200);
    }

    window.addEventListener('openinvoice:notice', onNotice as EventListener);
    return () => window.removeEventListener('openinvoice:notice', onNotice as EventListener);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    api.getCompanyProfile().then((profile) => setProfileForm({ ...profileDefaults, ...profile })).catch(() => {});
  }, [profileOpen]);

  function applyAppUpdate() {
    swRegistration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
  }

  function updateProfileField<K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) {
    setProfileForm((prev) => ({ ...prev, [key]: value }));
  }

  function onLogoFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please upload an image file', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const source = String(reader.result ?? '');
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(600 / img.width, 180 / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        updateProfileField('logoUrl', canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = source;
    };
    reader.readAsDataURL(file);
  }

  async function saveProfile() {
    if (!profileForm.companyName?.trim()) {
      notify('Company name is required', 'error');
      return;
    }
    try {
      await api.upsertCompanyProfile(profileForm);
      notify('Profile updated', 'success');
      setProfileOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Profile update failed', 'error');
    }
  }

  const tabs = useMemo(
    () => [
      { to: '/', label: 'Dashboard', icon: <ChartNoAxesColumn size={16} /> },
      { to: '/customers', label: 'Customers', icon: <Users size={16} /> },
      { to: '/invoices', label: 'Invoices', icon: <Files size={16} /> }
    ],
    []
  );

  return (
    <>
      <div className="topbar">
        <div className="topbar-title brand-wrap"><span className="brand-open">Open</span><span className="brand-invoice">Invoice</span></div>
        <button className="icon-btn" onClick={() => setNotifOpen((v) => !v)} aria-label="Notifications">
          <Bell size={16} />
        </button>
      </div>
      {swRegistration && (
        <div className="update-banner" role="status" aria-live="polite">
          <span>A new version is available.</span>
          <button className="primary" onClick={applyAppUpdate}>Update now</button>
        </div>
      )}

      <div className="layout with-topbar">
        <aside className="sidebar">
          <nav>
            {tabs.map((tab) => (
              <NavLink key={tab.to} className={({ isActive }) => linkClass(isActive)} to={tab.to} end={tab.to === '/'}>
                <span className="nav-ic">{tab.icon}</span>
                <span>{tab.label}</span>
              </NavLink>
            ))}
          </nav>
          <button className="nav-settings" onClick={() => setProfileOpen(true)}><Settings size={16} /> Settings</button>
        </aside>

        <main className="main">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/invoices/new" element={<NewInvoicePage />} />
          </Routes>
        </main>
      </div>

      <footer className="app-footer">
        OpenInvoice. MIT License. <a href="https://github.com/example/openinvoice" target="_blank" rel="noreferrer">GitHub</a>
      </footer>

      <nav className="mobile-bottom-nav">
        {tabs.map((tab) => {
          const active = location.pathname === tab.to;
          return (
            <NavLink key={tab.to} className={`mobile-tab ${active ? 'active' : ''}`} to={tab.to} end={tab.to === '/'}>
              {tab.icon}
              <small>{tab.label.replace(' Invoice', '')}</small>
            </NavLink>
          );
        })}
        <button className="mobile-tab mobile-settings" onClick={() => setProfileOpen(true)}>
          <Settings size={16} />
          <small>Settings</small>
        </button>
      </nav>

      <aside className={`notif-drawer ${notifOpen ? 'open' : ''}`}>
        <div className="notif-head">
          <strong>Notifications</strong>
          <button onClick={() => setNotifOpen(false)}>Close</button>
        </div>
        <div className="notif-list">
          {notifications.map((n) => (
            <article key={n.id} className={`notif-item ${notificationVisual(n.type).cls}`}>
              <p className="notif-title">
                <span className={`notif-ic ${notificationVisual(n.type).cls}`}>
                  {notificationVisual(n.type).icon}
                </span>
                {n.title}
              </p>
              <span className={`notif-pill ${notificationVisual(n.type).cls}`}>
                {notificationVisual(n.type).label}
              </span>
              <small>{new Date(n.timestamp).toLocaleString()}</small>
            </article>
          ))}
          {!notifications.length && <p className="muted">No notifications yet.</p>}
        </div>
      </aside>

      <aside className={`entity-drawer profile-drawer ${profileOpen ? 'open' : ''}`}>
        <div className="notif-head">
          <strong>Company Settings</strong>
          <button onClick={() => setProfileOpen(false)}>Close</button>
        </div>
        <div className="form-grid">
          <label>Company name<input value={profileForm.companyName ?? ''} onChange={(e) => updateProfileField('companyName', e.target.value)} /></label>
          <label className="dropzone">
            <Upload size={16} /> Drag/drop or click to upload logo
            <input
              type="file"
              accept="image/*"
              onChange={(e) => onLogoFile(e.target.files?.[0] ?? null)}
              onDrop={(e) => onLogoFile(e.dataTransfer?.files?.[0] ?? null)}
            />
          </label>
          {profileForm.logoUrl ? <img src={profileForm.logoUrl} alt="logo preview" style={{ maxWidth: 170, maxHeight: 70, objectFit: 'contain' }} /> : null}
          <label>Business ID<input value={profileForm.businessId ?? ''} onChange={(e) => updateProfileField('businessId', e.target.value)} /></label>
          <label>VAT ID<input value={profileForm.vatId ?? ''} onChange={(e) => updateProfileField('vatId', e.target.value)} /></label>
          <label>IBAN<input value={profileForm.iban ?? ''} onChange={(e) => updateProfileField('iban', e.target.value)} /></label>
          <label>BIC<input value={profileForm.bic ?? ''} onChange={(e) => updateProfileField('bic', e.target.value)} /></label>
          <label>Address line 1<input value={profileForm.addressLine1 ?? ''} onChange={(e) => updateProfileField('addressLine1', e.target.value)} /></label>
          <label>Address line 2<input value={profileForm.addressLine2 ?? ''} onChange={(e) => updateProfileField('addressLine2', e.target.value)} /></label>
          <label>City<input value={profileForm.city ?? ''} onChange={(e) => updateProfileField('city', e.target.value)} /></label>
          <label>Postal code<input value={profileForm.postalCode ?? ''} onChange={(e) => updateProfileField('postalCode', e.target.value)} /></label>
          <label>Country
            <select value={profileForm.country ?? 'Finland'} onChange={(e) => updateProfileField('country', e.target.value)}>
              {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
            </select>
          </label>
          <div className="action-row mobile-safe-actions">
            <button onClick={saveProfile} className="primary">Save</button>
          </div>
        </div>
      </aside>

      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${toastVisual(t.level).cls}`}>
            <span className="toast-ic">{toastVisual(t.level).icon}</span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}
