import { useState, useEffect, useRef } from 'react';
import {
  getProducts, getCategories, createProduct, updateProduct,
  deleteProduct, toggleProductAvailability, reorderProducts, IMG_BASE
} from '../../api';
import { useToast } from '../../context/ToastContext';
import './MenuManagement.css';

const EMPTY_FORM = {
  name: '', description: '', price: '', category: '',
  isVeg: true, isAvailable: true, gstPercent: 5,
  badges: [], discountedPrice: '', discountStartTime: '', discountEndTime: '',
};

export default function MenuManagement() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterAvail, setFilterAvail] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  const fileRef = useRef();

  const fetchAll = async () => {
    try {
      const [p, c] = await Promise.all([getProducts(), getCategories()]);
      setProducts(p.data.products || p.data || []);
      setCategories(c.data.categories || c.data || []);
    } catch { toast.error('Failed to load data'); }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const openAdd = () => {
    setEditProduct(null);
    setForm({ ...EMPTY_FORM, category: categories[0]?._id || '' });
    setImageFile(null);
    setImagePreview('');
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditProduct(p);
    setForm({
      name: p.name, description: p.description || '', price: p.price,
      category: p.category?._id || p.category || '',
      isVeg: p.isVeg, isAvailable: p.isAvailable,
      gstPercent: p.gstPercent || 5, badges: p.badges || [],
      discountedPrice: p.discountedPrice || '',
      discountStartTime: p.discountStartTime ? p.discountStartTime.slice(0, 16) : '',
      discountEndTime: p.discountEndTime ? p.discountEndTime.slice(0, 16) : '',
    });
    setImageFile(null);
    setImagePreview(p.image ? IMG_BASE + p.image : '');
    setShowModal(true);
  };

  const handleImageChange = (file) => {
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = e => setImagePreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const toggleBadge = (badge) => {
    setForm(f => ({
      ...f,
      badges: f.badges.includes(badge)
        ? f.badges.filter(b => b !== badge)
        : [...f.badges, badge],
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Product name is required'); return; }
    if (!form.price || isNaN(form.price)) { toast.error('Valid price is required'); return; }
    if (!form.category) { toast.error('Please select a category'); return; }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('description', form.description);
      fd.append('price', form.price);
      fd.append('category', form.category);
      fd.append('isVeg', form.isVeg);
      fd.append('isAvailable', form.isAvailable);
      fd.append('gstPercent', form.gstPercent);
      fd.append('badges', JSON.stringify(form.badges));
      if (form.discountedPrice) fd.append('discountedPrice', form.discountedPrice);
      if (form.discountStartTime) fd.append('discountStartTime', form.discountStartTime);
      if (form.discountEndTime) fd.append('discountEndTime', form.discountEndTime);
      if (imageFile) fd.append('image', imageFile);

      if (editProduct) {
        await updateProduct(editProduct._id, fd);
        toast.success('Product updated!');
      } else {
        await createProduct(fd);
        toast.success('Product added!');
      }
      setShowModal(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
    setSaving(false);
  };

  const handleToggle = async (id) => {
    try {
      await toggleProductAvailability(id);
      setProducts(prev => prev.map(p =>
        p._id === id ? { ...p, isAvailable: !p.isAvailable } : p
      ));
    } catch { toast.error('Failed to toggle availability'); }
  };

  const handleDelete = async () => {
    try {
      await deleteProduct(deleteId);
      toast.success('Product deleted');
      setDeleteId(null);
      fetchAll();
    } catch { toast.error('Delete failed'); }
  };

  // Drag and Drop
  const handleDragStart = (id) => setDraggingId(id);
  const handleDrop = async (targetId) => {
    if (!draggingId || draggingId === targetId) { setDraggingId(null); return; }
    const filtered = getFiltered();
    const fromIdx = filtered.findIndex(p => p._id === draggingId);
    const toIdx = filtered.findIndex(p => p._id === targetId);
    const reordered = [...filtered];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setProducts(prev => {
      const others = prev.filter(p => !filtered.find(f => f._id === p._id));
      return [...others, ...reordered];
    });
    try {
      await reorderProducts(reordered.map(p => p._id));
    } catch { toast.error('Reorder failed'); }
    setDraggingId(null);
  };

  const getFiltered = () => {
    return products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = filterCat ? (p.category?._id || p.category) === filterCat : true;
      const matchAvail = filterAvail === '' ? true : filterAvail === 'true' ? p.isAvailable : !p.isAvailable;
      return matchSearch && matchCat && matchAvail;
    });
  };

  // Group by category
  const grouped = {};
  const catMap = {};
  categories.forEach(c => { catMap[c._id] = c; });
  getFiltered().forEach(p => {
    const catId = p.category?._id || p.category || 'uncategorized';
    if (!grouped[catId]) grouped[catId] = { cat: catMap[catId] || { name: 'Uncategorized', icon: '📦' }, items: [] };
    grouped[catId].items.push(p);
  });

  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>;

  return (
    <div className="menu-mgmt">
      <div className="page-header">
        <div>
          <h1 className="page-title">Menu Management</h1>
          <p className="page-subtitle">{products.length} products across {categories.length} categories</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Add Product</button>
      </div>

      {/* Filters */}
      <div className="menu-filters">
        <input
          className="form-input"
          placeholder="🔍 Search products..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: 200 }}
        />
        <select className="form-select" value={filterCat} onChange={e => setFilterCat(e.target.value)} style={{ minWidth: 160 }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
        </select>
        <select className="form-select" value={filterAvail} onChange={e => setFilterAvail(e.target.value)} style={{ minWidth: 150 }}>
          <option value="">All Status</option>
          <option value="true">Available</option>
          <option value="false">Out of Stock</option>
        </select>
      </div>

      {/* Grouped product list */}
      {Object.keys(grouped).length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🍽️</div>
          <div className="empty-state-text">No products found</div>
          <div className="empty-state-sub">Add your first product to get started</div>
          <button className="btn btn-primary" onClick={openAdd} style={{ marginTop: 16 }}>+ Add Product</button>
        </div>
      ) : (
        Object.values(grouped).map(({ cat, items }) => (
          <div key={cat._id || 'unc'} className="product-group">
            <div className="product-group-header">
              <span>{cat.icon} {cat.name}</span>
              <span className="badge badge-muted">{items.length} items</span>
            </div>
            <div className="products-grid">
              {items.map(product => (
                <div
                  key={product._id}
                  className={`product-card${!product.isAvailable ? ' unavailable' : ''}${draggingId === product._id ? ' dragging' : ''}`}
                  draggable
                  onDragStart={() => handleDragStart(product._id)}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => handleDrop(product._id)}
                >
                  <div className="product-drag-handle">⠿</div>

                  <div className="product-image-wrap">
                    {product.image
                      ? <img src={IMG_BASE + product.image} alt={product.name} className="product-img" />
                      : <div className="product-img-placeholder">🍽️</div>
                    }
                    {!product.isAvailable && <div className="out-of-stock-overlay">Out of Stock</div>}
                  </div>

                  <div className="product-info">
                    <div className="product-name-row">
                      <span className={`veg-dot ${product.isVeg ? 'veg' : 'nonveg'}`} />
                      <span className="product-name">{product.name}</span>
                    </div>

                    {product.badges?.length > 0 && (
                      <div className="product-badges">
                        {product.badges.includes('bestseller') && <span className="badge badge-warning">⭐ Bestseller</span>}
                        {product.badges.includes('chefs_special') && <span className="badge badge-accent">👨‍🍳 Chef's Special</span>}
                      </div>
                    )}

                    <div className="product-price-row">
                      <span className="product-price">₹{product.price}</span>
                      {product.discountedPrice && (
                        <span className="product-discount">₹{product.discountedPrice}</span>
                      )}
                    </div>

                    {product.description && (
                      <p className="product-desc">{product.description}</p>
                    )}
                  </div>

                  <div className="product-actions">
                    <label className="toggle-switch" title={product.isAvailable ? 'Mark Out of Stock' : 'Mark Available'}>
                      <input
                        type="checkbox"
                        checked={product.isAvailable}
                        onChange={() => handleToggle(product._id)}
                      />
                      <span className="toggle-slider" />
                    </label>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(product)} title="Edit">✏️</button>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => setDeleteId(product._id)} title="Delete">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="product-form-grid">
                {/* Left */}
                <div className="form-col">
                  <div className="form-group">
                    <label className="form-label">Product Name *</label>
                    <input className="form-input" placeholder="e.g. Masala Chai" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" placeholder="Describe the dish..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Price (₹) *</label>
                      <input className="form-input" type="number" min="0" placeholder="0" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">GST %</label>
                      <input className="form-input" type="number" min="0" max="100" value={form.gstPercent} onChange={e => setForm(f => ({ ...f, gstPercent: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      <option value="">Select category</option>
                      {categories.map(c => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Type</label>
                      <div className="veg-toggle-row">
                        <button type="button" className={`veg-btn${form.isVeg ? ' active-veg' : ''}`} onClick={() => setForm(f => ({ ...f, isVeg: true }))}>
                          <span className="veg-dot veg" /> Veg
                        </button>
                        <button type="button" className={`veg-btn${!form.isVeg ? ' active-nonveg' : ''}`} onClick={() => setForm(f => ({ ...f, isVeg: false }))}>
                          <span className="veg-dot nonveg" /> Non-Veg
                        </button>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Availability</label>
                      <label className="toggle-switch" style={{ marginTop: 10 }}>
                        <input type="checkbox" checked={form.isAvailable} onChange={e => setForm(f => ({ ...f, isAvailable: e.target.checked }))} />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Badges</label>
                    <div className="badge-checkboxes">
                      <label className="badge-check">
                        <input type="checkbox" checked={form.badges.includes('bestseller')} onChange={() => toggleBadge('bestseller')} />
                        ⭐ Bestseller
                      </label>
                      <label className="badge-check">
                        <input type="checkbox" checked={form.badges.includes('chefs_special')} onChange={() => toggleBadge('chefs_special')} />
                        👨‍🍳 Chef's Special
                      </label>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Scheduled Discount (optional)</label>
                    <div className="form-row">
                      <input className="form-input" type="number" placeholder="Discount ₹" value={form.discountedPrice} onChange={e => setForm(f => ({ ...f, discountedPrice: e.target.value }))} />
                    </div>
                    <div className="form-row" style={{ marginTop: 8 }}>
                      <input className="form-input" type="datetime-local" value={form.discountStartTime} onChange={e => setForm(f => ({ ...f, discountStartTime: e.target.value }))} />
                      <input className="form-input" type="datetime-local" value={form.discountEndTime} onChange={e => setForm(f => ({ ...f, discountEndTime: e.target.value }))} />
                    </div>
                  </div>
                </div>

                {/* Image upload */}
                <div className="form-col">
                  <div className="form-group">
                    <label className="form-label">Product Image</label>
                    <div
                      className={`image-upload-area${dragOver ? ' drag-over' : ''}`}
                      onClick={() => fileRef.current?.click()}
                      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={e => { e.preventDefault(); setDragOver(false); handleImageChange(e.dataTransfer.files[0]); }}
                    >
                      {imagePreview
                        ? <img src={imagePreview} alt="preview" className="image-preview" />
                        : (
                          <div className="upload-placeholder">
                            <span className="upload-icon">📷</span>
                            <span>Click or drag to upload</span>
                            <span className="upload-hint">JPG, PNG, WEBP up to 5MB</span>
                          </div>
                        )
                      }
                    </div>
                    <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImageChange(e.target.files[0])} />
                    {imagePreview && (
                      <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 8 }}
                        onClick={() => { setImageFile(null); setImagePreview(''); }}>
                        Remove Image
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <span className="spinner spinner-sm" /> : null}
                {saving ? 'Saving...' : editProduct ? 'Save Changes' : 'Add Product'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal-content" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Delete Product</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setDeleteId(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>Are you sure you want to delete this product? This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete Product</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
