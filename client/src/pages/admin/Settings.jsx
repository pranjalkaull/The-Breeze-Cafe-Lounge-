import { useState, useEffect, useRef } from 'react';
import { getSettings, updateSettings, getUsers, createUser, deleteUser, IMG_BASE } from '../../api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import './Settings.css';

const TABS = ['Café Info', 'Financial', 'Payments', 'Appearance', 'Users'];

export default function Settings() {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState(0);
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({});
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'manager' });
  const [addingUser, setAddingUser] = useState(false);
  const logoRef = useRef();

  useEffect(() => {
    getSettings().then(res => {
      setSettings(res.data);
      setForm(res.data);
      if (res.data.logo) setLogoPreview(IMG_BASE + res.data.logo);
    }).catch(() => toast.error('Failed to load settings'));
    if (isAdmin) {
      getUsers().then(res => setUsers(res.data.users || [])).catch(() => {});
    }
  }, []);

  const setF = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== null && v !== undefined && k !== 'logo' && k !== '_id' && k !== '__v') {
          fd.append(k, v);
        }
      });
      if (logoFile) fd.append('image', logoFile);
      const res = await updateSettings(fd);
      setSettings(res.data.settings);
      toast.success('Settings saved!');
    } catch { toast.error('Save failed'); }
    setSaving(false);
  };

  const handleAddUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password) { toast.error('All fields required'); return; }
    setAddingUser(true);
    try {
      await createUser(newUser);
      toast.success('User created!');
      setNewUser({ name: '', email: '', password: '', role: 'manager' });
      getUsers().then(res => setUsers(res.data.users || [])).catch(() => {});
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create user'); }
    setAddingUser(false);
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    try {
      await deleteUser(id);
      setUsers(prev => prev.filter(u => u._id !== id));
      toast.success('User deleted');
    } catch { toast.error('Delete failed'); }
  };

  if (!settings) return <div className="loading-center"><div className="spinner spinner-lg" /></div>;

  return (
    <div className="settings-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your café configuration</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <span className="spinner spinner-sm" /> : null}
          {saving ? 'Saving...' : '💾 Save Settings'}
        </button>
      </div>

      <div className="settings-tabs">
        {TABS.filter((t, i) => i < 4 || isAdmin).map((t, i) => (
          <button key={i} className={`settings-tab${tab === i ? ' active' : ''}`} onClick={() => setTab(i)}>
            {t}
          </button>
        ))}
      </div>

      <div className="settings-body card">
        {tab === 0 && (
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">Café Name</label>
              <input className="form-input" value={form.cafeName || ''} onChange={e => setF('cafeName', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-input" value={form.phone || ''} onChange={e => setF('phone', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Address</label>
              <textarea className="form-textarea" rows={2} value={form.address || ''} onChange={e => setF('address', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={form.email || ''} onChange={e => setF('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Opening Hours</label>
              <input className="form-input" value={form.openingHours || ''} onChange={e => setF('openingHours', e.target.value)} placeholder="9:00 AM - 10:00 PM" />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Café Logo</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {logoPreview && <img src={logoPreview} alt="logo" style={{ width: 70, height: 70, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)' }} />}
                <button type="button" className="btn btn-secondary" onClick={() => logoRef.current?.click()}>
                  📷 Upload Logo
                </button>
                <input ref={logoRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => {
                  const f = e.target.files[0];
                  if (!f) return;
                  setLogoFile(f);
                  const r = new FileReader();
                  r.onload = ev => setLogoPreview(ev.target.result);
                  r.readAsDataURL(f);
                }} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Café Online Status</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                <label className="toggle-switch">
                  <input type="checkbox" checked={!!form.isOnline} onChange={e => setF('isOnline', e.target.checked)} />
                  <span className="toggle-slider" />
                </label>
                <span style={{ color: form.isOnline ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                  {form.isOnline ? '🟢 Open for Orders' : '🔴 Closed'}
                </span>
              </div>
            </div>
          </div>
        )}

        {tab === 1 && (
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">GST %</label>
              <input className="form-input" type="number" min="0" max="100" value={form.gstPercent ?? 5} onChange={e => setF('gstPercent', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Service Charge %</label>
              <input className="form-input" type="number" min="0" max="100" value={form.serviceChargePercent ?? 0} onChange={e => setF('serviceChargePercent', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Currency Symbol</label>
              <input className="form-input" value={form.currency || '₹'} onChange={e => setF('currency', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Delivery</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                <label className="toggle-switch">
                  <input type="checkbox" checked={!!form.isDeliveryEnabled} onChange={e => setF('isDeliveryEnabled', e.target.checked)} />
                  <span className="toggle-slider" />
                </label>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Enable Delivery</span>
              </div>
            </div>
            {form.isDeliveryEnabled && (
              <div className="form-group">
                <label className="form-label">Delivery Charge (₹)</label>
                <input className="form-input" type="number" min="0" value={form.deliveryCharge ?? 0} onChange={e => setF('deliveryCharge', e.target.value)} />
              </div>
            )}
          </div>
        )}

        {tab === 2 && (
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">UPI ID</label>
              <input className="form-input" placeholder="yourname@upi" value={form.upiId || ''} onChange={e => setF('upiId', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">UPI Display Name</label>
              <input className="form-input" placeholder="The Breeze Cafe & Lounge" value={form.upiName || ''} onChange={e => setF('upiName', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Razorpay Key ID</label>
              <input className="form-input" type="password" placeholder="rzp_live_••••••••" value={form.razorpayKeyId || ''} onChange={e => setF('razorpayKeyId', e.target.value)} />
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Your Razorpay key is stored securely and only used for payment processing.</p>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <div className="payment-methods-preview card" style={{ padding: 16 }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 8 }}>Accepted Payment Methods</p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {['💵 Cash', '📱 UPI', '💳 Card'].map(m => (
                    <span key={m} className="badge badge-success">{m}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 3 && (
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">Theme Accent Color</label>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 6 }}>
                <input type="color" value={form.themeColor || '#F5A623'} onChange={e => setF('themeColor', e.target.value)} style={{ width: 60, height: 44, border: 'none', borderRadius: 8, background: 'none', cursor: 'pointer' }} />
                <input className="form-input" value={form.themeColor || '#F5A623'} onChange={e => setF('themeColor', e.target.value)} style={{ maxWidth: 120 }} />
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>Changes the accent color across the admin panel and customer menu.</p>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Color Presets</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                {['#F5A623','#E84393','#4CAF6E','#5B9BD5','#9B59B6','#E05252','#FF6B35','#00BCD4'].map(c => (
                  <button
                    key={c}
                    type="button"
                    style={{ width: 36, height: 36, borderRadius: '50%', background: c, border: form.themeColor === c ? '3px solid #fff' : '3px solid transparent', cursor: 'pointer', boxShadow: form.themeColor === c ? `0 0 12px ${c}` : 'none', transition: 'all 0.2s' }}
                    onClick={() => setF('themeColor', c)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 4 && isAdmin && (
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 16 }}>Team Members</h3>
            <div className="card table-wrapper" style={{ marginBottom: 24 }}>
              <table className="data-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{u.email}</td>
                      <td><span className={`badge ${u.role === 'admin' ? 'badge-accent' : 'badge-info'}`}>{u.role}</span></td>
                      <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 16 }}>Add New User</h3>
            <div className="settings-grid">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" value={newUser.password} onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value }))}>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <button className="btn btn-primary" onClick={handleAddUser} disabled={addingUser}>
                  {addingUser ? <span className="spinner spinner-sm" /> : null}
                  {addingUser ? 'Creating...' : '+ Add User'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
