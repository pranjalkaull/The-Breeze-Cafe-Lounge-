import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getTableOrders } from '../../api';
import './OrderStatus.css';

const STATUS_STEPS = ['received', 'preparing', 'ready', 'served'];
const STATUS_INFO = {
  received: { label: 'Order Received', icon: '📥', desc: 'Your order has been placed successfully!' },
  preparing: { label: 'Preparing', icon: '👨‍🍳', desc: "Our chefs are preparing your food with love!" },
  ready: { label: 'Ready!', icon: '✅', desc: 'Your order is ready! A staff member will bring it to you.' },
  served: { label: 'Served', icon: '🏁', desc: 'Enjoy your meal! Thank you for visiting.' },
  cancelled: { label: 'Cancelled', icon: '❌', desc: 'This order was cancelled. Please contact staff.' },
};

export default function OrderStatus() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [order, setOrder] = useState(state?.order || null);
  const tableNumber = state?.tableNumber || order?.tableNumber;
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (!tableNumber) return;
    const poll = async () => {
      try {
        const res = await getTableOrders(tableNumber);
        const orders = res.data.orders || [];
        if (orders.length > 0) {
          const latest = orders[0];
          const prev = order?.status;
          setOrder(latest);
          if (prev !== 'ready' && latest.status === 'ready') {
            setShowCelebration(true);
            setTimeout(() => setShowCelebration(false), 5000);
          }
        }
      } catch { /* silent */ }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, [tableNumber]);

  if (!order) {
    return (
      <div className="order-status-page">
        <div className="order-status-header">
          <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
          <h1>Order Status</h1>
        </div>
        <div className="empty-state" style={{ minHeight: 400 }}>
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-text">No order found</div>
          <button className="btn btn-primary" onClick={() => navigate('/')} style={{ marginTop: 16 }}>Go to Menu</button>
        </div>
      </div>
    );
  }

  const currentStep = STATUS_STEPS.indexOf(order.status);
  const info = STATUS_INFO[order.status] || STATUS_INFO.received;

  return (
    <div className="order-status-page">
      {showCelebration && (
        <div className="celebration-overlay">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="confetti-piece"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                background: ['#F5A623','#4CAF6E','#5B9BD5','#E84393','#9B59B6'][i % 5],
              }}
            />
          ))}
        </div>
      )}

      <div className="order-status-header">
        <button className="back-btn" onClick={() => navigate(`/menu?table=${tableNumber}`)}>← Menu</button>
        <h1>Order Status</h1>
        <div className="order-table-badge">Table {tableNumber}</div>
      </div>

      {/* Status Display */}
      <div className="status-hero">
        <div className={`status-icon-wrap${order.status === 'ready' ? ' ready-pulse' : ''}`}>
          <span className="status-icon-big">{info.icon}</span>
        </div>
        <h2 className="status-label">{info.label}</h2>
        <p className="status-desc">{info.desc}</p>
      </div>

      {/* Progress Stepper */}
      {order.status !== 'cancelled' && (
        <div className="status-stepper">
          {STATUS_STEPS.map((step, i) => {
            const isCompleted = i < currentStep;
            const isCurrent = i === currentStep;
            return (
              <div key={step} className="stepper-item">
                <div className={`stepper-circle${isCompleted ? ' completed' : ''}${isCurrent ? ' current' : ''}`}>
                  {isCompleted ? '✓' : STATUS_INFO[step].icon}
                </div>
                <div className={`stepper-label${isCurrent ? ' current-label' : ''}`}>
                  {STATUS_INFO[step].label}
                </div>
                {i < STATUS_STEPS.length - 1 && (
                  <div className={`stepper-line${isCompleted ? ' completed' : ''}`} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Order Details */}
      <div className="order-details-card card">
        <h3 className="cart-section-title">Order Summary</h3>
        <div className="order-items-detail">
          {order.items?.map((item, i) => (
            <div key={i} className="order-detail-row">
              <span className={`veg-dot ${item.isVeg ? 'veg' : 'nonveg'}`} />
              <span className="order-detail-name">{item.name}</span>
              <span className="order-detail-qty">×{item.quantity}</span>
              <span className="order-detail-price">₹{(item.price * item.quantity).toFixed(0)}</span>
            </div>
          ))}
        </div>
        <div className="order-detail-total">
          <span>Total</span>
          <span>₹{order.total?.toFixed(0)}</span>
        </div>
      </div>

      <div className="order-status-actions">
        <button className="btn btn-secondary" onClick={() => navigate(`/menu?table=${tableNumber}`)}>
          🍽️ Order More
        </button>
        <div className="auto-refresh-note">🔄 Auto-refreshing every 5 seconds</div>
      </div>
    </div>
  );
}
