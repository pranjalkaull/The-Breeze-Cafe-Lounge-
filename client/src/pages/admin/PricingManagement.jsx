import { useState, useEffect } from 'react';
import { getProducts, getCategories, updateProduct } from '../../api';
import { useToast } from '../../context/ToastContext';
import './PricingManagement.css';

export default function PricingManagement() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState('');
  const [editId, setEditId] = useState(null);
  const [priceForm, setPriceForm] = useState({ price: '', discountedPrice: '', discountStartTime: '', discountEndTime: '' });
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    try {
      const [p, c] = await Promise.all([getProducts(), getCategories()]);
      setProducts(p.data.products || p.data || []);
      setCategories(c.data.categories || c.data || []);
    } catch { toast.error('Failed to load'); }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const openEdit = (product) => {
    setEditId(product._id);
    setPriceForm({
      price: product.price,
      discountedPrice: product.discountedPrice || '',
      discountStartTime: product.discountStartTime ? product.discountStartTime.slice(0, 16) : '',
      discountEndTime: product.discountEndTime ? product.discountEndTime.slice(0, 16) : '',
    });
  };

  const handleSave = async () => {
    if (!priceForm.price || isNaN(priceForm.price)) { toast.error('Valid price required'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('price', priceForm.price);
      if (priceForm.discountedPrice) fd.append('discountedPrice', priceForm.discountedPrice);
      if (priceForm.discountStartTime) fd.append('discountStartTime', priceForm.discountStartTime);
      if (priceForm.discountEndTime) fd.append('discountEndTime', priceForm.discountEndTime);
      await updateProduct(editId, fd);
      toast.success('Price updated!');
      setEditId(null);
      fetchAll();
    } catch { toast.error('Update failed'); }
    setSaving(false);
  };

  const filtered = filterCat
    ? products.filter(p => (p.category?._id || p.category) === filterCat)
    : products;

  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>;

  return (
    <div className="pricing-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Pricing Management</h1>
          <p className="page-subtitle">Update prices and schedule promotions</p>
        </div>
        <select className="form-select" value={filterCat} onChange={e => setFilterCat(e.target.value)} style={{ minWidth: 180 }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
        </select>
      </div>

      <div className="pricing-info card" style={{ marginBottom: 20 }}>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          💡 <strong>Scheduled Discounts:</strong> Set a discounted price with start and end times.
          The discounted price automatically activates on the customer menu during the scheduled window.
          GST is configured per-product in Menu Management.
        </p>
      </div>

      <div className="card table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Base Price</th>
              <th>Discount Price</th>
              <th>Discount Window</th>
              <th>GST %</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>No products</td></tr>
            ) : filtered.map(product => (
              <tr key={product._id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`veg-dot ${product.isVeg ? 'veg' : 'nonveg'}`} />
                    <strong>{product.name}</strong>
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {product.category?.name || '—'}
                </td>
                <td>
                  {editId === product._id ? (
                    <input
                      className="form-input"
                      type="number"
                      style={{ maxWidth: 90 }}
                      value={priceForm.price}
                      onChange={e => setPriceForm(f => ({ ...f, price: e.target.value }))}
                    />
                  ) : (
                    <strong style={{ color: 'var(--accent)' }}>₹{product.price}</strong>
                  )}
                </td>
                <td>
                  {editId === product._id ? (
                    <input
                      className="form-input"
                      type="number"
                      style={{ maxWidth: 90 }}
                      placeholder="Optional"
                      value={priceForm.discountedPrice}
                      onChange={e => setPriceForm(f => ({ ...f, discountedPrice: e.target.value }))}
                    />
                  ) : (
                    product.discountedPrice
                      ? <span className="badge badge-success">₹{product.discountedPrice}</span>
                      : <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>
                  )}
                </td>
                <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {editId === product._id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <input className="form-input" type="datetime-local" style={{ fontSize: '0.75rem' }} value={priceForm.discountStartTime} onChange={e => setPriceForm(f => ({ ...f, discountStartTime: e.target.value }))} />
                      <input className="form-input" type="datetime-local" style={{ fontSize: '0.75rem' }} value={priceForm.discountEndTime} onChange={e => setPriceForm(f => ({ ...f, discountEndTime: e.target.value }))} />
                    </div>
                  ) : (
                    product.discountStartTime
                      ? `${new Date(product.discountStartTime).toLocaleDateString()} → ${new Date(product.discountEndTime).toLocaleDateString()}`
                      : '—'
                  )}
                </td>
                <td>
                  <span className="badge badge-muted">{product.gstPercent || 5}%</span>
                </td>
                <td>
                  {editId === product._id ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
                        {saving ? '...' : 'Save'}
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditId(null)}>Cancel</button>
                    </div>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(product)}>✏️ Edit</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
