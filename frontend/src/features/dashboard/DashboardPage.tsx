import { BarChart3, CircleDollarSign, FileClock, PieChart } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { api } from '@/lib/api';

function money(cents: number) {
  return `€${(cents / 100).toFixed(2)}`;
}

export function DashboardPage() {
  const [loadingStats, setLoadingStats] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    month: 0,
    outstanding: 0,
    issuedCount: 0,
    draftCount: 0,
    paidCount: 0,
    monthlyPaid: [] as Array<{ key: string; label: string; totalCents: number }>
  });
  const revenueRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<HTMLCanvasElement | null>(null);
  const [revenueHover, setRevenueHover] = useState<{ x: number; y: number; label: string; value: number } | null>(null);
  const [statusHover, setStatusHover] = useState<{ x: number; y: number; label: string; value: number } | null>(null);
  const hasRevenueData = stats.monthlyPaid.some((m) => m.totalCents > 0);
  const hasStatusData = stats.issuedCount + stats.draftCount + stats.paidCount > 0;

  useEffect(() => {
    setLoadingStats(true);
    api.invoiceStats()
      .then((s) => {
        setStats({
          total: s.revenuePaidCents,
          month: s.thisMonthPaidCents,
          outstanding: s.outstandingCents,
          issuedCount: s.issuedUnpaid,
          draftCount: s.draft,
          paidCount: s.paid,
          monthlyPaid: s.monthlyPaid
        });
      })
      .catch(() => {})
      .finally(() => setLoadingStats(false));
  }, []);

  useEffect(() => {
    const canvas = revenueRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const months = stats.monthlyPaid.map((x) => ({ ...x, value: x.totalCents }));
    const max = Math.max(...months.map((m) => m.value), 1);
    const pad = 22;
    const chartW = width - pad * 2;
    const chartH = height - pad * 2;
    const barW = (chartW / months.length) * 0.56;
    ctx.strokeStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(pad, height - pad);
    ctx.lineTo(width - pad, height - pad);
    ctx.stroke();
    months.forEach((m, idx) => {
      const x = pad + (idx + 0.22) * (chartW / months.length);
      const h = (m.value / max) * (chartH - 20);
      const y = height - pad - h;
      const g = ctx.createLinearGradient(0, y, 0, height - pad);
      g.addColorStop(0, '#0f766e');
      g.addColorStop(1, '#22d3ee');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, barW, h);
      if (revenueHover && revenueHover.label === m.label) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, barW + 2, h + 2);
      }
      ctx.fillStyle = '#64748b';
      ctx.font = '12px Manrope, Inter';
      ctx.fillText(m.label, x, height - 6);
    });
  }, [stats.monthlyPaid, revenueHover]);

  useEffect(() => {
    const canvas = statusRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const values = [stats.issuedCount, stats.draftCount, stats.paidCount];
    const total = Math.max(values.reduce((a, b) => a + b, 0), 1);
    const colors = ['#10b981', '#f59e0b', '#3b82f6'];
    const cx = width / 2;
    const cy = height / 2;
    const r = Math.min(width, height) * 0.34;
    const lw = 24;
    let start = -Math.PI / 2;
    values.forEach((v, i) => {
      const angle = (v / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = statusHover && statusHover.label === (['Issued', 'Draft', 'Paid'][i]) ? lw + 4 : lw;
      ctx.lineCap = 'round';
      ctx.arc(cx, cy, r, start, start + angle);
      ctx.stroke();
      start += angle;
    });
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 13px Manrope, Inter';
    ctx.textAlign = 'center';
    ctx.fillText(String(total), cx, cy + 4);
  }, [stats, statusHover]);

  function onRevenueMove(e: MouseEvent<HTMLCanvasElement>) {
    const canvas = revenueRef.current;
    if (!canvas || stats.monthlyPaid.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const pad = 22;
    const chartW = width - pad * 2;
    const chartH = height - pad * 2;
    const months = stats.monthlyPaid.map((m) => ({ label: m.label, value: m.totalCents }));
    const max = Math.max(...months.map((m) => m.value), 1);
    const barW = (chartW / months.length) * 0.56;
    let hit: { x: number; y: number; label: string; value: number } | null = null;
    months.forEach((m, idx) => {
      const bx = pad + (idx + 0.22) * (chartW / months.length);
      const h = (m.value / max) * (chartH - 20);
      const by = height - pad - h;
      if (x >= bx && x <= bx + barW && y >= by && y <= height - pad) {
        hit = { x: Math.min(width - 4, bx + barW / 2), y: Math.max(8, by - 8), label: m.label, value: m.value };
      }
    });
    setRevenueHover(hit);
  }

  function onStatusMove(e: MouseEvent<HTMLCanvasElement>) {
    const canvas = statusRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const labels = ['Issued', 'Draft', 'Paid'];
    const values = [stats.issuedCount, stats.draftCount, stats.paidCount];
    const total = Math.max(values.reduce((a, b) => a + b, 0), 1);
    const cx = width / 2;
    const cy = height / 2;
    const r = Math.min(width, height) * 0.34;
    const lw = 24;
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < r - lw / 2 || dist > r + lw / 2) {
      setStatusHover(null);
      return;
    }
    let theta = Math.atan2(dy, dx);
    theta = theta < -Math.PI / 2 ? theta + Math.PI * 2 : theta;
    let start = -Math.PI / 2;
    for (let i = 0; i < values.length; i += 1) {
      const angle = (values[i] / total) * Math.PI * 2;
      const end = start + angle;
      if (theta >= start && theta <= end) {
        setStatusHover({ x: Math.min(width - 10, x + 10), y: Math.max(10, y - 8), label: labels[i], value: values[i] });
        return;
      }
      start = end;
    }
    setStatusHover(null);
  }

  return (
    <div className="grid">
      <h1 style={{ margin: 0 }}>Dashboard</h1>

      <div className="grid kpi three">
        <div className="card kpi"><span className="muted"><CircleDollarSign size={14} /> Revenue</span><strong>{loadingStats ? <span className="skeleton-text" /> : money(stats.total)}</strong></div>
        <div className="card kpi"><span className="muted"><CircleDollarSign size={14} /> This Month</span><strong>{loadingStats ? <span className="skeleton-text" /> : money(stats.month)}</strong></div>
        <div className="card kpi"><span className="muted"><FileClock size={14} /> Outstanding</span><strong>{loadingStats ? <span className="skeleton-text" /> : money(stats.outstanding)}</strong></div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Revenue (6 months)</h3>
        <div className="chart-wrap">
          <canvas
            ref={revenueRef}
            className="chart"
            onMouseMove={onRevenueMove}
            onMouseLeave={() => setRevenueHover(null)}
          />
          {!hasRevenueData && (
            <div className="chart-empty">
              <BarChart3 size={22} />
              <strong>No revenue data yet</strong>
              <span className="muted">Mark invoices paid to populate this chart.</span>
            </div>
          )}
          {revenueHover && (
            <div className="chart-tooltip" style={{ left: revenueHover.x, top: revenueHover.y }}>
              {revenueHover.label}: {money(revenueHover.value)}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Invoice Status</h3>
        <div className="chart-wrap">
          <canvas
            ref={statusRef}
            className="chart"
            onMouseMove={onStatusMove}
            onMouseLeave={() => setStatusHover(null)}
          />
          {!hasStatusData && (
            <div className="chart-empty">
              <PieChart size={22} />
              <strong>No invoice status data</strong>
              <span className="muted">Create invoices to see status distribution.</span>
            </div>
          )}
          {statusHover && (
            <div className="chart-tooltip" style={{ left: statusHover.x, top: statusHover.y }}>
              {statusHover.label}: {statusHover.value}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
