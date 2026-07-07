import { useState, useEffect } from 'react';
import { getCategories, createCategory, updateCategory, deleteCategory, reorderCategories } from '../../api';
import { useToast } from '../../context/ToastContext';
import './CategoryManagement.css';

export default function CategoryManagement() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editCat, setEditCat] = useState(null);
  const [form, setForm] = useState({ name: '', icon: '🍽️' });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);

  const fetchCats = async () => {
    try {
      const res = await getCategories();
      setCategories(res.data.categories || res.data || []);
    } catch { toast.error('Failed to load categories'); }
    setLoading(false);
  };

  useEffect(() => { fetchCats(); }, []);

  const openAdd = () => {
    setEditCat(null);
    setForm({ name: '', icon: '🍽️' });
    setShowModal(true);
  };

  const openEdit = (cat) => {
    setEditCat(cat);
    setForm({ name: cat.name, icon: cat.icon || '🍽️' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Category name is required'); return; }
    setSaving(true);
    try {
      if (editCat) {
        await updateCategory(editCat._id, form);
        toast.success('Category updated!');
      } else {
        await createCategory(form);
        toast.success('Category created!');
      }
      setShowModal(false);
      fetchCats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    try {
      await deleteCategory(deleteId);
      toast.success('Category deleted');
      setDeleteId(null);
      fetchCats();
    } catch { toast.error('Delete failed'); }
  };

  const handleDrop = async (targetId) => {
    if (!draggingId || draggingId === targetId) { setDraggingId(null); return; }
    const fromIdx = categories.findIndex(c => c._id === draggingId);
    const toIdx = categories.findIndex(c => c._id === targetId);
    const reordered = [...categories];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setCategories(reordered);
    try {
      await reorderCategories(reordered.map(c => c._id));
    } catch { toast.error('Reorder failed'); fetchCats(); }
    setDraggingId(null);
  };

  const ICON_PRESETS = ['☕','🍵','🥤','🧃','🍺','🍽️','🥪','🌮','🍕','🍔','🍜','🍣','🥗','🍰','🧁','🍦','🍩','⭐','🔥','🌿'];

  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Category Management</h1>
          <p className="page-subtitle">Drag to reorder categories</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Add Category</button>
      </div>

      {categories.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🗂️</div>
          <div className="empty-state-text">No categories yet</div>
          <button className="btn btn-primary" onClick={openAdd} style={{ marginTop: 16 }}>+ Add Category</button>
        </div>
      ) : (
        <div className="cat-list">
          {categories.map((cat, idx) => (
            <div
              key={cat._id}
              className={`cat-card${draggingId === cat._id ? ' dragging' : ''}`}
              draggable
              onDragStart={() => setDraggingId(cat._id)}
              onDragOver={e => e.preventDefault()}
              onDrop={() => handleDrop(cat._id)}
            >
              <div className="cat-drag">⠿</div>
              <div className="cat-order">#{idx + 1}</div>
              <div className="cat-icon">{cat.icon}</div>
              <div className="cat-name">{cat.name}</div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={`badge ${cat.isActive ? 'badge-success' : 'badge-muted'}`}>
                  {cat.isActive ? 'Active' : 'Inactive'}
                </span>
                <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(cat)}>✏️</button>
                <button className="btn btn-danger btn-sm btn-icon" onClick={() => setDeleteId(cat._id)}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editCat ? 'Edit Category' : 'Add Category'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Category Name *</label>
                <input className="form-input" placeholder="e.g. Beverages" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Icon (Emoji)</label>
                <input className="form-input" placeholder="e.g. ☕" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} style={{ fontSize: '1.2rem' }} />
                <div className="icon-presets">
                  {ICON_PRESETS.map(ic => (
                    <button
                      key={ic}
                      type="button"
                      className={`icon-preset-btn${form.icon === ic ? ' selected' : ''}`}
                      onClick={() => setForm(f => ({ ...f, icon: ic }))}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <span className="spinner spinner-sm" /> : null}
                {saving ? 'Saving...' : editCat ? 'Save Changes' : 'Add Category'}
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
              <h2 className="modal-title">Delete Category</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setDeleteId(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>This will delete the category. Products in this category will become uncategorized.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
