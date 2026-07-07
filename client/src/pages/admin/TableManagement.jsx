import { useState, useEffect } from 'react';
import { getTables, createTable, updateTable, deleteTable, getQRDownloadUrl, IMG_BASE } from '../../api';
import { useToast } from '../../context/ToastContext';
import './TableManagement.css';

export default function TableManagement() {
  const toast = useToast();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [tableNum, setTableNum] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchTables = async () => {
    try {
      const res = await getTables();
      setTables(res.data.tables || res.data || []);
    } catch { toast.error('Failed to load tables'); }
    setLoading(false);
  };

  useEffect(() => { fetchTables(); }, []);

  const handleAdd = async () => {
    const n = parseInt(tableNum);
    if (!n || n < 1) { toast.error('Enter a valid table number'); return; }
    if (tables.find(t => t.tableNumber === n)) { toast.error('Table number already exists'); return; }
    setSaving(true);
    try {
      await createTable({ tableNumber: n });
      toast.success(`Table ${n} created with QR code!`);
      setShowModal(false);
      setTableNum('');
      fetchTables();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create table');
    }
    setSaving(false);
  };

  const handleToggle = async (id, currentActive) => {
    try {
      await updateTable(id, { isActive: !currentActive });
      setTables(prev => prev.map(t => t._id === id ? { ...t, isActive: !currentActive } : t));
    } catch { toast.error('Update failed'); }
  };

  const handleDelete = async () => {
    try {
      await deleteTable(deleteId);
      toast.success('Table deleted');
      setDeleteId(null);
      fetchTables();
    } catch { toast.error('Delete failed'); }
  };

  const downloadQR = (table) => {
    const token = localStorage.getItem('cafe_token');
    const url = getQRDownloadUrl(table._id);
    const a = document.createElement('a');
    a.href = url + `?token=${token}`;
    a.download = `QR-Table-${table.tableNumber}.png`;
    a.click();
  };

  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tables & QR Codes</h1>
          <p className="page-subtitle">Manage tables and generate QR codes for customers</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Table</button>
      </div>

      <div className="qr-instructions card" style={{ marginBottom: 24 }}>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          📱 <strong style={{ color: 'var(--accent)' }}>How it works:</strong> Each table gets a unique QR code.
          Print and place the QR code stand on the table. Customers scan it with their phone — no app required.
          The menu opens instantly in the browser with the table number pre-detected.
        </p>
      </div>

      {tables.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🪑</div>
          <div className="empty-state-text">No tables yet</div>
          <div className="empty-state-sub">Add tables to generate QR codes</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ marginTop: 16 }}>+ Add Table</button>
        </div>
      ) : (
        <div className="tables-grid">
          {tables.map(table => (
            <div key={table._id} className={`table-card card${!table.isActive ? ' inactive-table' : ''}`}>
              <div className="table-card-header">
                <div className="table-number-badge">Table {table.tableNumber}</div>
                <label className="toggle-switch">
                  <input type="checkbox" checked={table.isActive} onChange={() => handleToggle(table._id, table.isActive)} />
                  <span className="toggle-slider" />
                </label>
              </div>

              {table.qrCodeUrl && (
                <div className="qr-preview">
                  <img
                    src={IMG_BASE + table.qrCodeUrl}
                    alt={`QR Table ${table.tableNumber}`}
                    className="qr-img"
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                </div>
              )}

              <div className="table-card-url">
                <span>📱 /menu?table={table.tableNumber}</span>
              </div>

              <div className={`table-status ${table.isActive ? 'active' : 'inactive'}`}>
                {table.isActive ? '🟢 Active' : '🔴 Inactive'}
              </div>

              <div className="table-card-actions">
                <button className="btn btn-secondary btn-sm" onClick={() => downloadQR(table)}>
                  ⬇️ Download QR
                </button>
                <button className="btn btn-danger btn-sm btn-icon" onClick={() => setDeleteId(table._id)}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Table Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" style={{ maxWidth: 360 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Table</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Table Number</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  placeholder="e.g. 5"
                  value={tableNum}
                  onChange={e => setTableNum(e.target.value)}
                  autoFocus
                  onKeyDown={e => e.key === 'Enter' && handleAdd()}
                />
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 10 }}>
                A QR code will be automatically generated for this table.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd} disabled={saving}>
                {saving ? <span className="spinner spinner-sm" /> : null}
                {saving ? 'Generating...' : 'Add Table + QR'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal-content" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Delete Table</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setDeleteId(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>Are you sure? The QR code for this table will also be removed.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete Table</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
