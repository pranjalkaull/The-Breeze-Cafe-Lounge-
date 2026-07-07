import { useState, useEffect } from 'react';
import { getLiveOrders, getAllOrders, updateOrderStatus, cancelOrder } from '../../api';
import { useToast } from '../../context/ToastContext';
import './OrderManagement.css';

const STATUSES = ['received', 'preparing', 'ready', 'served'];
const NEXT_STATUS = { received: 'preparing', preparing: 'ready', ready: 'served' };
const STATUS_LABEL = { received: '📥 Received', preparing: '👨‍🍳 Preparing', ready: '✅ Ready', served: '🏁 Served', cancelled: '❌ Cancelled' };
const STATUS_COLOR = { received: 'warning', preparing: 'info', ready: 'success', served: 'muted', cancelled: 'danger' };

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export default function OrderManagement() {
  const toast = useToast();
  const [tab, setTab] = useState('live');
  const [liveOrders, setLiveOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  const fetchLive = async () => {
    try {
      const res = await getLiveOrders();
      setLiveOrders(res.data.orders || []);
    } catch { /* silent */ }
  };

  const fetchAll = async () => {
    try {
      const res = await getAllOrders({ status: filterStatus });
      setAllOrders(res.data.orders || []);
    } catch { /* silent */ }
    setLoading(false);
  };

  useEffect(() => {
    fetchLive();
    fetchAll();
    const id = setInterval(fetchLive, 3000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => { fetchAll(); }, [filterStatus]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    setUpdating(orderId);
    try {
      await updateOrderStatus(orderId, newStatus);
      toast.success(`Order marked as ${newStatus}`);
      fetchLive();
      if (tab === 'history') fetchAll();
    } catch { toast.error('Update failed'); }
    setUpdating(null);
  };

  const handleCancel = async (orderId) => {
    try {
      await cancelOrder(orderId);
      toast.success('Order cancelled');
      fetchLive();
      fetchAll();
    } catch { toast.error('Cancel failed'); }
  };

  const kanbanCols = STATUSES.slice(0, 3).map(status => ({
    status,
    orders: liveOrders.filter(o => o.status === status),
  }));

  return (
    <div className="order-mgmt">
      <div className="page-header">
        <div>
          <h1 className="page-title">Order Management</h1>
          <p className="page-subtitle">Live Kanban board · auto-refreshes every 3s</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`btn ${tab === 'live' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setTab('live')}>
            🔴 Live Board
          </button>
          <button className={`btn ${tab === 'history' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setTab('history')}>
            📋 History
          </button>
        </div>
      </div>

      {tab === 'live' ? (
        <div className="kanban-board">
          {kanbanCols.map(col => (
            <div key={col.status} className="kanban-col">
              <div className={`kanban-col-header kanban-${col.status}`}>
                <span>{STATUS_LABEL[col.status]}</span>
                <span className="kanban-count">{col.orders.length}</span>
              </div>
              <div className="kanban-cards">
                {col.orders.length === 0 ? (
                  <div className="kanban-empty">No orders here</div>
                ) : (
                  col.orders.map(order => (
                    <div key={order._id} className={`order-card kanban-card-${col.status}`}>
                      <div className="order-card-head">
                        <span className="order-table-badge">Table {order.tableNumber}</span>
                        <span className="order-time">{timeAgo(order.createdAt)}</span>
                      </div>
                      <div className="order-items-list">
                        {order.items.map((item, i) => (
                          <div key={i} className="order-item-row">
                            <span>{item.name}</span>
                            <span className="order-item-qty">×{item.quantity}</span>
                          </div>
                        ))}
                      </div>
                      <div className="order-card-footer">
                        <span className="order-total">₹{order.total?.toFixed(0)}</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {NEXT_STATUS[col.status] && (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleStatusUpdate(order._id, NEXT_STATUS[col.status])}
                              disabled={updating === order._id}
                            >
                              {updating === order._id ? '...' : `→ ${NEXT_STATUS[col.status]}`}
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => handleCancel(order._id)}>✕</button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div>
          <div className="history-filters">
            <select className="form-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ maxWidth: 200 }}>
              <option value="">All Statuses</option>
              {['received','preparing','ready','served','cancelled'].map(s => (
                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
              ))}
            </select>
          </div>
          <div className="card table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Table</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allOrders.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>No orders found</td></tr>
                ) : allOrders.map(order => (
                  <tr key={order._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      #{order._id.slice(-6)}
                    </td>
                    <td><strong>Table {order.tableNumber}</strong></td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {order.items.map(i => `${i.name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td><strong style={{ color: 'var(--accent)' }}>₹{order.total?.toFixed(0)}</strong></td>
                    <td>
                      <span className={`badge badge-${STATUS_COLOR[order.status] || 'muted'}`}>
                        {order.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {new Date(order.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td>
                      {!['served','cancelled'].includes(order.status) && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          {NEXT_STATUS[order.status] && (
                            <button className="btn btn-success btn-sm" onClick={() => handleStatusUpdate(order._id, NEXT_STATUS[order.status])}>
                              → {NEXT_STATUS[order.status]}
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => handleCancel(order._id)}>Cancel</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
