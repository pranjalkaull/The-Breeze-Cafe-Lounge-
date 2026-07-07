import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getLiveOrders, getSettings } from '../../api';
import './AdminLayout.css';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/menu', label: 'Menu', icon: '🍽️' },
  { to: '/admin/categories', label: 'Categories', icon: '🗂️' },
  { to: '/admin/orders', label: 'Orders', icon: '📋', badge: true },
  { to: '/admin/tables', label: 'Tables & QR', icon: '🪑' },
  { to: '/admin/analytics', label: 'Analytics', icon: '📈' },
  { to: '/admin/pricing', label: 'Pricing', icon: '💰' },
  { to: '/admin/settings', label: 'Settings', icon: '⚙️' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [liveCount, setLiveCount] = useState(0);
  const [cafeName, setCafeName] = useState('The Breeze Cafe & Lounge');

  useEffect(() => {
    getSettings().then(r => setCafeName(r.data.cafeName || 'The Breeze Cafe & Lounge')).catch(() => {});
  }, []);

  useEffect(() => {
    const poll = () => {
      getLiveOrders()
        .then(r => setLiveCount((r.data.orders || []).filter(o => o.status !== 'served').length))
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="admin-shell">
      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`admin-sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <span className="sidebar-logo">☕</span>
          <div className="sidebar-brand-text">
            <span className="sidebar-cafe-name">{cafeName}</span>
            <span className="sidebar-admin-tag">Admin Panel</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-label">{item.label}</span>
              {item.badge && liveCount > 0 && (
                <span className="sidebar-badge">{liveCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {user?.name?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name}</span>
              <span className="sidebar-user-role">{user?.role}</span>
            </div>
          </div>
          <button className="sidebar-logout" onClick={handleLogout} title="Logout">
            🚪
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="admin-main">
        <header className="admin-header">
          <button
            className="hamburger"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>
          <div className="admin-header-right">
            {liveCount > 0 && (
              <span className="header-live-badge">
                🔴 {liveCount} live order{liveCount !== 1 ? 's' : ''}
              </span>
            )}
            <span className="header-user">👤 {user?.name}</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
