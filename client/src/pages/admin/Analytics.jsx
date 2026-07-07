import { useState, useEffect, useRef, useCallback } from 'react';
import { getAnalyticsSales, getPopularItems, getRevenueByCategory, getPeakHours, getAnalyticsSummary } from '../../api';
import './Analytics.css';

function drawLineChart(canvas, labels, data, color = '#F5A623') {
  if (!canvas || !data.length) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const pad = { top: 20, right: 20, bottom: 40, left: 60 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;
  const max = Math.max(...data, 1);

  ctx.clearRect(0, 0, W, H);

  // Gradient fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
  grad.addColorStop(0, color + '44');
  grad.addColorStop(1, color + '00');

  // Grid lines
  ctx.strokeStyle = 'rgba(245,166,35,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + chartW, y); ctx.stroke();
    ctx.fillStyle = 'rgba(168,152,128,0.6)';
    ctx.font = '10px Outfit, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(max * (1 - i / 4)).toLocaleString(), pad.left - 6, y + 4);
  }

  if (data.length < 2) return;
  const xStep = chartW / (data.length - 1);

  // Fill
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top + chartH);
  data.forEach((v, i) => {
    const x = pad.left + i * xStep;
    const y = pad.top + chartH - (v / max) * chartH;
    if (i === 0) ctx.lineTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.lineTo(pad.left + (data.length - 1) * xStep, pad.top + chartH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = pad.left + i * xStep;
    const y = pad.top + chartH - (v / max) * chartH;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Dots
  data.forEach((v, i) => {
    const x = pad.left + i * xStep;
    const y = pad.top + chartH - (v / max) * chartH;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  // Labels
  ctx.fillStyle = 'rgba(168,152,128,0.7)';
  ctx.font = '9px Outfit, sans-serif';
  ctx.textAlign = 'center';
  const step = Math.max(1, Math.floor(labels.length / 7));
  labels.forEach((l, i) => {
    if (i % step === 0) {
      ctx.fillText(l, pad.left + i * xStep, pad.top + chartH + 20);
    }
  });
}

function drawBarChart(canvas, labels, data, color = '#5B9BD5') {
  if (!canvas || !data.length) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const pad = { top: 20, right: 20, bottom: 50, left: 50 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;
  const max = Math.max(...data, 1);
  const barW = Math.max(4, (chartW / data.length) * 0.6);

  ctx.clearRect(0, 0, W, H);

  // Grid
  ctx.strokeStyle = 'rgba(245,166,35,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + chartW, y); ctx.stroke();
    ctx.fillStyle = 'rgba(168,152,128,0.6)';
    ctx.font = '10px Outfit, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(max * (1 - i / 4)), pad.left - 6, y + 4);
  }

  data.forEach((v, i) => {
    const x = pad.left + (i / data.length) * chartW + (chartW / data.length) * 0.2;
    const barH = (v / max) * chartH;
    const y = pad.top + chartH - barH;
    const grad = ctx.createLinearGradient(0, y, 0, y + barH);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color + '55');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [3, 3, 0, 0]);
    ctx.fill();
    // Label
    ctx.fillStyle = 'rgba(168,152,128,0.7)';
    ctx.font = '8px Outfit, sans-serif';
    ctx.textAlign = 'center';
    const label = labels[i] || '';
    ctx.fillText(label.slice(0, 5), x + barW / 2, pad.top + chartH + 14);
  });
}

export default function Analytics() {
  const [period, setPeriod] = useState('daily');
  const [salesData, setSalesData] = useState([]);
  const [popular, setPopular] = useState([]);
  const [catRevenue, setCatRevenue] = useState([]);
  const [peakHours, setPeakHours] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const revenueCanvasRef = useRef();
  const ordersCanvasRef = useRef();
  const peakCanvasRef = useRef();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, sales, pop, cat, peak] = await Promise.all([
        getAnalyticsSummary(),
        getAnalyticsSales(period),
        getPopularItems(),
        getRevenueByCategory(),
        getPeakHours(),
      ]);
      setSummary(s.data);
      setSalesData(sales.data.data || []);
      setPopular(pop.data.items || []);
      setCatRevenue(cat.data.data || []);
      setPeakHours(peak.data.data || []);
    } catch { /* silent */ }
    setLoading(false);
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!salesData.length) return;
    const labels = salesData.map(d => d.label || d._id);
    drawLineChart(revenueCanvasRef.current, labels, salesData.map(d => d.revenue));
    drawBarChart(ordersCanvasRef.current, labels, salesData.map(d => d.orderCount), '#5B9BD5');
  }, [salesData]);

  useEffect(() => {
    if (!peakHours.length) return;
    const hrs = Array.from({ length: 24 }, (_, i) => {
      const found = peakHours.find(p => p.hour === i);
      return found?.count || 0;
    });
    const labels = Array.from({ length: 24 }, (_, i) => `${i}h`);
    drawBarChart(peakCanvasRef.current, labels, hrs, '#4CAF6E');
  }, [peakHours]);

  const maxPop = popular[0]?.totalQuantity || 1;
  const maxCat = catRevenue[0]?.totalRevenue || 1;

  return (
    <div className="analytics-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Sales performance and insights</p>
        </div>
        <div className="period-toggle">
          {['daily', 'weekly', 'monthly'].map(p => (
            <button
              key={p}
              className={`period-btn${period === p ? ' active' : ''}`}
              onClick={() => setPeriod(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="analytics-stats">
          {[
            { label: "Total Revenue", value: `₹${summary.totalRevenue?.toFixed(0) || 0}`, icon: '💰' },
            { label: "Total Orders", value: summary.totalOrders || 0, icon: '📋' },
            { label: "Today's Revenue", value: `₹${summary.todayRevenue?.toFixed(0) || 0}`, icon: '📅' },
            { label: "Avg Order Value", value: summary.totalOrders ? `₹${(summary.totalRevenue / summary.totalOrders).toFixed(0)}` : '₹0', icon: '📊' },
          ].map((s, i) => (
            <div key={i} className="stat-card">
              <span className="stat-icon">{s.icon}</span>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="loading-center"><div className="spinner spinner-lg" /></div>
      ) : (
        <>
          {/* Revenue Chart */}
          <div className="chart-grid-2">
            <div className="card chart-card">
              <h3 className="chart-title">💰 Revenue ({period})</h3>
              <canvas ref={revenueCanvasRef} width={560} height={220} className="chart-canvas" />
            </div>
            <div className="card chart-card">
              <h3 className="chart-title">📋 Orders ({period})</h3>
              <canvas ref={ordersCanvasRef} width={560} height={220} className="chart-canvas" />
            </div>
          </div>

          <div className="chart-grid-2">
            {/* Popular Items */}
            <div className="card chart-card">
              <h3 className="chart-title">⭐ Top Selling Items</h3>
              {popular.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-text">No data yet</div></div>
              ) : (
                <div className="popular-analytics">
                  {popular.map((item, i) => (
                    <div key={i} className="analytics-bar-row">
                      <span className="analytics-rank">#{i + 1}</span>
                      <span className="analytics-label">{item.name}</span>
                      <div className="analytics-bar-wrap">
                        <div className="analytics-bar" style={{ width: `${(item.totalQuantity / maxPop) * 100}%`, background: 'var(--accent)' }} />
                      </div>
                      <span className="analytics-value">{item.totalQuantity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Revenue by Category */}
            <div className="card chart-card">
              <h3 className="chart-title">🗂️ Revenue by Category</h3>
              {catRevenue.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-text">No data yet</div></div>
              ) : (
                <div className="popular-analytics">
                  {catRevenue.map((cat, i) => (
                    <div key={i} className="analytics-bar-row">
                      <span className="analytics-label">{cat.category || 'Unknown'}</span>
                      <div className="analytics-bar-wrap">
                        <div className="analytics-bar" style={{ width: `${(cat.totalRevenue / maxCat) * 100}%`, background: 'var(--info)' }} />
                      </div>
                      <span className="analytics-value">₹{cat.totalRevenue?.toFixed(0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Peak Hours */}
          <div className="card chart-card" style={{ marginTop: 20 }}>
            <h3 className="chart-title">🕐 Peak Ordering Hours</h3>
            <canvas ref={peakCanvasRef} width={900} height={200} className="chart-canvas" style={{ maxWidth: '100%' }} />
          </div>
        </>
      )}
    </div>
  );
}
