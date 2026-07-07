import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAnalyticsSummary, getLiveOrders, getPopularItems } from '../../api';
import './Dashboard.css';

function timeAgo(date) {
  const secs = Math.floor((Date.now() - new Date(date)) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

const STATUS_COLORS = {
  received: 'var(--warning)',
  preparing: 'var(--info)',
  ready: 'var(--success)',
  served: 'var(--text-muted)',
  cancelled: 'var(--danger)',
};

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [liveOrders, setLiveOrders] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loadingSummary, setLoadingSummary] = useState(true);

  const fetchData = async () => {
    try {
      const [s, l, p] = await Promise.all([
        getAnalyticsSummary(),
        getLiveOrders(),
        getPopularItems(),
      ]);
      setSummary(s.data);
      setLiveOrders(l.data.orders || []);
      setPopular((p.data.items || []).slice(0, 6));
    } catch { /* silent */ }
    setLoadingSummary(false);
  };

  useEffect(() => {
    fetchData();
    const id = setInterval(() => {
      getLiveOrders().then(r => setLiveOrders(r.data.orders || [])).catch(() => {});
    }, 3000);
    return () => clearInterval(id);
  }, []);

  const stats = [
    { label: "Today's Revenue", value: summary ? `₹${summary.todayRevenue?.toFixed(0) || 0}` : '—', icon: '💰', color: 'var(--accent)' },
    { label: 'Orders Today', value: summary?.todayOrders ?? '—', icon: '📋', color: 'var(--info)' },
    { label: 'Pending Orders', value: summary?.pendingOrders ?? '—', icon: '⏳', color: 'var(--warning)' },
    { label: 'Completed Today', value: summary?.completedToday ?? '—', icon: '✅', color: 'var(--success)' },
  ];

  const maxPopular = popular[0]?.totalQuantity || 1;

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's what's happening today.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/admin/menu" className="btn btn-primary btn-sm">+ Add Product</Link>
          <Link to="/admin/orders" className="btn btn-secondary btn-sm">View Orders</Link>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        {stats.map((s, i) => (
          <div className="stat-card" key={i} style={{ '--stat-color': s.color }}>
            <div className="stat-icon-wrap">
              <span className="stat-icon">{s.icon}</span>
            </div>
            <div className="stat-value" style={{ color: s.color }}>
              {loadingSummary ? <span className="spinner spinner-sm" /> : s.value}
            </div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        {/* Live Orders */}
        <div className="card dashboard-card">
          <div className="card-head">
            <span>🔴 Live Orders</span>
            <span className="live-dot" />
          </div>
          {liveOrders.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🎉</div>
              <div className="empty-state-text">No active orders</div>
              <div className="empty-state-sub">Orders placed by customers will appear here</div>
            </div>
          ) : (
            <div className="live-orders-list">
              {liveOrders.slice(0, 8).map(order => (
                <div key={order._id} className="live-order-card">
                  <div className="live-order-header">
                    <span className="live-order-table">Table {order.tableNumber}</span>
                    <span
                      className="badge"
                      style={{
                        background: `${STATUS_COLORS[order.status]}22`,
                        color: STATUS_COLORS[order.status],
                        borderColor: `${STATUS_COLORS[order.status]}44`,
                        border: '1px solid',
                      }}
                    >
                      {order.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="live-order-items">
                    {order.items.map((item, j) => (
                      <span key={j}>{item.name} ×{item.quantity}</span>
                    ))}
                  </div>
                  <div className="live-order-footer">
                    <span className="live-order-total">₹{order.total?.toFixed(0)}</span>
                    <span className="live-order-time">{timeAgo(order.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link to="/admin/orders" className="btn btn-ghost btn-sm" style={{ marginTop: 12, width: '100%', justifyContent: 'center' }}>
            View All Orders →
          </Link>
        </div>

        {/* Popular Items */}
        <div className="card dashboard-card">
          <div className="card-head"><span>⭐ Popular Items</span></div>
          {popular.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <div className="empty-state-text">No data yet</div>
            </div>
          ) : (
            <div className="popular-list">
              {popular.map((item, i) => (
                <div key={i} className="popular-item">
                  <div className="popular-rank">#{i + 1}</div>
                  <div className="popular-info">
                    <div className="popular-name">{item.name}</div>
                    <div className="popular-bar-wrap">
                      <div
                        className="popular-bar"
                        style={{ width: `${(item.totalQuantity / maxPopular) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="popular-count">{item.totalQuantity} sold</div>
                </div>
              ))}
            </div>
          )}
          <Link to="/admin/analytics" className="btn btn-ghost btn-sm" style={{ marginTop: 12, width: '100%', justifyContent: 'center' }}>
            Full Analytics →
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h3 className="quick-title">Quick Actions</h3>
        <div className="quick-grid">
          {[
            { icon: '➕', label: 'Add Product', to: '/admin/menu' },
            { icon: '🗂️', label: 'Manage Categories', to: '/admin/categories' },
            { icon: '🪑', label: 'Table & QR', to: '/admin/tables' },
            { icon: '💰', label: 'Update Prices', to: '/admin/pricing' },
            { icon: '📈', label: 'Analytics', to: '/admin/analytics' },
            { icon: '⚙️', label: 'Settings', to: '/admin/settings' },
          ].map(a => (
            <Link key={a.to} to={a.to} className="quick-card card card-hover">
              <span className="quick-icon">{a.icon}</span>
              <span className="quick-label">{a.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
