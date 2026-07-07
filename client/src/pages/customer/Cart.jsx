import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { createOrder, getSettings } from '../../api';
import { useEffect } from 'react';
import './Cart.css';

export default function Cart() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tableNumber = parseInt(searchParams.get('table') || '1');
  const { items, removeItem, updateQuantity, clearCart, subtotal } = useCart();
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [settings, setSettings] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getSettings().then(r => setSettings(r.data)).catch(() => {});
  }, []);

  const gstRate = settings?.gstPercent || 5;
  const serviceRate = settings?.serviceChargePercent || 0;
  const gstAmount = (subtotal * gstRate) / 100;
  const serviceAmount = (subtotal * serviceRate) / 100;
  const total = subtotal + gstAmount + serviceAmount;

  const handlePlaceOrder = async () => {
    if (items.length === 0) { setError('Your cart is empty'); return; }
    setPlacing(true);
    setError('');
    try {
      const res = await createOrder({
        tableNumber,
        items: items.map(i => ({
          productId: i.productId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          isVeg: i.isVeg,
        })),
        notes,
        paymentMethod,
      });
      clearCart();
      navigate('/menu/order-status', {
        state: { order: res.data.order, tableNumber },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order. Please try again.');
    }
    setPlacing(false);
  };

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <div className="cart-header">
          <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="cart-title">Your Cart</h1>
        </div>
        <div className="empty-state" style={{ minHeight: 400 }}>
          <div className="empty-state-icon">🛒</div>
          <div className="empty-state-text">Your cart is empty</div>
          <div className="empty-state-sub">Add items from the menu to continue</div>
          <button className="btn btn-primary" onClick={() => navigate(`/menu?table=${tableNumber}`)} style={{ marginTop: 16 }}>
            Browse Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-header">
        <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
        <h1 className="cart-title">Your Order</h1>
        <div className="cart-table-badge">Table {tableNumber}</div>
      </div>

      <div className="cart-body">
        {/* Items */}
        <div className="cart-items-section">
          <h3 className="cart-section-title">Cart Items ({items.length})</h3>
          {items.map(item => (
            <div key={item.productId} className="cart-item">
              <div className="cart-item-info">
                <span className={`veg-dot ${item.isVeg ? 'veg' : 'nonveg'}`} />
                <div>
                  <div className="cart-item-name">{item.name}</div>
                  <div className="cart-item-price">₹{item.price} each</div>
                </div>
              </div>
              <div className="cart-item-controls">
                <button className="qty-btn" onClick={() => updateQuantity(item.productId, item.quantity - 1)}>−</button>
                <span className="qty-value">{item.quantity}</span>
                <button className="qty-btn" onClick={() => updateQuantity(item.productId, item.quantity + 1)}>+</button>
              </div>
              <div className="cart-item-total">₹{(item.price * item.quantity).toFixed(0)}</div>
              <button className="remove-btn" onClick={() => removeItem(item.productId)}>🗑️</button>
            </div>
          ))}
        </div>

        {/* Notes */}
        <div className="cart-notes-section">
          <h3 className="cart-section-title">Special Instructions</h3>
          <textarea
            className="form-textarea"
            placeholder="Any special requests? (e.g. less spice, no onions...)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
          />
        </div>

        {/* Payment */}
        <div className="cart-payment-section">
          <h3 className="cart-section-title">Payment Method</h3>
          <div className="payment-options">
            {[
              { value: 'cash', icon: '💵', label: 'Cash' },
              { value: 'upi', icon: '📱', label: 'UPI' },
              { value: 'card', icon: '💳', label: 'Card' },
            ].map(opt => (
              <label key={opt.value} className={`payment-option${paymentMethod === opt.value ? ' selected' : ''}`}>
                <input type="radio" name="payment" value={opt.value} checked={paymentMethod === opt.value} onChange={() => setPaymentMethod(opt.value)} hidden />
                <span className="payment-icon">{opt.icon}</span>
                <span className="payment-label">{opt.label}</span>
              </label>
            ))}
          </div>
          {paymentMethod === 'upi' && settings?.upiId && (
            <div className="upi-info">
              <p className="upi-id">UPI ID: <strong>{settings.upiId}</strong></p>
              {settings.upiName && <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Pay to: {settings.upiName}</p>}
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="cart-summary">
          <h3 className="cart-section-title">Order Summary</h3>
          <div className="summary-rows">
            <div className="summary-row"><span>Subtotal</span><span>₹{subtotal.toFixed(0)}</span></div>
            <div className="summary-row"><span>GST ({gstRate}%)</span><span>₹{gstAmount.toFixed(0)}</span></div>
            {serviceRate > 0 && (
              <div className="summary-row"><span>Service Charge ({serviceRate}%)</span><span>₹{serviceAmount.toFixed(0)}</span></div>
            )}
            <div className="summary-divider" />
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>₹{total.toFixed(0)}</span>
            </div>
          </div>

          {error && <div className="cart-error">{error}</div>}

          <button className="btn btn-primary btn-lg place-order-btn" onClick={handlePlaceOrder} disabled={placing}>
            {placing ? <span className="spinner spinner-sm" /> : '🍽️'}
            {placing ? 'Placing Order...' : `Place Order • ₹${total.toFixed(0)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
