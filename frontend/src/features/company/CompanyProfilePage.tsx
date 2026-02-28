import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api, type CompanyProfile } from '@/lib/api';
import { notify } from '@/lib/notify';

const defaults: CompanyProfile = {
  companyName: 'OpenInvoice Ltd',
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

export function CompanyProfilePage() {
  const [form, setForm] = useState<CompanyProfile>(defaults);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    api
      .getCompanyProfile()
      .then((profile) => {
        const merged = { ...defaults, ...profile };
        setForm(merged);
        if (!merged.companyName?.trim()) setEditMode(true);
      })
      .catch(() => {
        setEditMode(true);
      });
  }, []);

  function setField<K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function onLogoFileChange(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select an image file', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify('Logo must be under 2MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const source = String(reader.result ?? '');
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 600;
        const maxH = 180;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setField('logoUrl', jpegDataUrl);
        notify('Logo prepared. Save profile to apply.', 'info');
      };
      img.src = source;
    };
    reader.readAsDataURL(file);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.companyName?.trim()) {
      notify('Company name is required', 'error');
      return;
    }
    if (form.iban && form.iban.replace(/\s/g, '').length < 12) {
      notify('IBAN looks too short', 'error');
      return;
    }
    setSaving(true);
    try {
      const saved = await api.upsertCompanyProfile(form);
      setForm({ ...defaults, ...saved });
      setEditMode(false);
      notify('Company profile saved', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  const address = useMemo(
    () => [form.addressLine1, form.addressLine2, [form.postalCode, form.city].filter(Boolean).join(' '), form.country].filter(Boolean).join(', ') || '-',
    [form.addressLine1, form.addressLine2, form.postalCode, form.city, form.country]
  );

  if (!editMode) {
    return (
      <div className="grid">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0 }}>Company Profile</h1>
          <button className="primary" onClick={() => setEditMode(true)}>Edit Profile</button>
        </div>
        <div className="card list-stack">
          {form.logoUrl ? <img src={form.logoUrl} alt="Company logo" style={{ maxWidth: 180, maxHeight: 74, objectFit: 'contain', border: '1px solid #e2e8f0', borderRadius: 8, padding: 8 }} /> : null}
          <div><strong>{form.companyName}</strong></div>
          <div className="muted">{address}</div>
          <div className="muted">Business ID: {form.businessId || '-'} | VAT ID: {form.vatId || '-'}</div>
          <div className="muted">IBAN: {form.iban || '-'} | BIC: {form.bic || '-'}</div>
          <div className="muted">Payment term: {form.paymentTermDays ?? 14} days | Late interest: {form.lateInterestPercent ?? 8}%</div>
          <div className="muted">{form.paymentPolicyText || '-'}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0 }}>Company Profile</h1>
        <button onClick={() => setEditMode(false)}>Cancel</button>
      </div>
      <form className="card form-grid" onSubmit={onSubmit}>
        <label>Company name<input value={form.companyName ?? ''} onChange={(e) => setField('companyName', e.target.value)} required /></label>
        <label>Upload logo image<input type="file" accept="image/*" onChange={(e) => onLogoFileChange(e.target.files?.[0] ?? null)} /></label>
        {form.logoUrl ? <img src={form.logoUrl} alt="Company logo preview" style={{ maxWidth: 180, maxHeight: 74, objectFit: 'contain', border: '1px solid #e2e8f0', borderRadius: 8, padding: 8 }} /> : null}
        <label>Address line 1<input value={form.addressLine1 ?? ''} onChange={(e) => setField('addressLine1', e.target.value)} /></label>
        <label>Address line 2<input value={form.addressLine2 ?? ''} onChange={(e) => setField('addressLine2', e.target.value)} /></label>
        <div className="item-row two">
          <label>Postal code<input value={form.postalCode ?? ''} onChange={(e) => setField('postalCode', e.target.value)} /></label>
          <label>City<input value={form.city ?? ''} onChange={(e) => setField('city', e.target.value)} /></label>
        </div>
        <label>Country<input value={form.country ?? ''} onChange={(e) => setField('country', e.target.value)} /></label>
        <div className="item-row two">
          <label>Business ID<input value={form.businessId ?? ''} onChange={(e) => setField('businessId', e.target.value)} /></label>
          <label>VAT ID<input value={form.vatId ?? ''} onChange={(e) => setField('vatId', e.target.value)} /></label>
        </div>
        <div className="item-row two">
          <label>IBAN<input value={form.iban ?? ''} onChange={(e) => setField('iban', e.target.value)} /></label>
          <label>BIC<input value={form.bic ?? ''} onChange={(e) => setField('bic', e.target.value)} /></label>
        </div>
        <label>Bank name<input value={form.bankName ?? ''} onChange={(e) => setField('bankName', e.target.value)} /></label>
        <div className="item-row two">
          <label>Payment term days<input type="number" min={1} value={form.paymentTermDays ?? 14} onChange={(e) => setField('paymentTermDays', Number(e.target.value))} /></label>
          <label>Late interest %<input type="number" min={0} step={0.1} value={form.lateInterestPercent ?? 8} onChange={(e) => setField('lateInterestPercent', Number(e.target.value))} /></label>
        </div>
        <label>Payment policy<textarea rows={3} value={form.paymentPolicyText ?? ''} onChange={(e) => setField('paymentPolicyText', e.target.value)} /></label>
        <button className="primary" disabled={saving} type="submit">{saving ? 'Saving...' : 'Save company profile'}</button>
      </form>
    </div>
  );
}
