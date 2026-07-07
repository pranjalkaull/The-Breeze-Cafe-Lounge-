import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getProducts, getCategories, getSettings, IMG_BASE } from '../../api';
import { useCart } from '../../context/CartContext';
import './CustomerMenu.css';

export default function CustomerMenu() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addItem, itemCount, subtotal, setTableNumber } = useCart();
  const tableNumber = searchParams.get('table') || '1';

  const [showWelcome, setShowWelcome] = useState(true);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(null);
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [added, setAdded] = useState({});
  const categoryRefs = useRef({});

  useEffect(() => {
    setTableNumber(tableNumber);
    const load = async () => {
      try {
        const [p, c, s] = await Promise.all([
          getProducts({ available: true }),
          getCategories(),
          getSettings(),
        ]);
        setProducts(p.data.products || p.data || []);
        const cats = c.data.categories || c.data || [];
        setCategories(cats.filter(c => c.isActive));
        setSettings(s.data);
        if (cats.length) setActiveCategory(cats[0]._id);
      } catch { /* silent */ }
      setLoading(false);
    };
    load();
    setTimeout(() => setShowWelcome(false), 2500);
  }, [tableNumber]);

  const scrollToCategory = (catId) => {
    setActiveCategory(catId);
    categoryRefs.current[catId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAdd = (product) => {
    addItem(product);
    setAdded(prev => ({ ...prev, [product._id]: true }));
    setTimeout(() => setAdded(prev => ({ ...prev, [product._id]: false })), 1200);
  };

  const getFiltered = (catId) => {
    return products.filter(p => {
      const catMatch = (p.category?._id || p.category) === catId;
      const searchMatch = p.name.toLowerCase().includes(search.toLowerCase());
      const vegMatch = vegOnly ? p.isVeg : true;
      return catMatch && searchMatch && vegMatch;
    });
  };

  if (showWelcome) {
    return (
      <div className="welcome-screen">
        <div className="welcome-content">
          <div className="welcome-logo">{settings?.logo ? <img src={IMG_BASE + settings.logo} alt="logo" /> : '☕'}</div>
          <h1 className="welcome-cafe">{settings?.cafeName || 'The Breeze Cafe & Lounge'}</h1>
          <div className="welcome-table">Table {tableNumber}</div>
          <div className="welcome-tagline">Scan • Browse • Order</div>
          <div className="welcome-loader">
            <div className="welcome-bar" />
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="customer-loading">
        <div className="spinner spinner-lg" />
        <p>Loading menu...</p>
      </div>
    );
  }

  return (
    <div className="customer-menu">
      {/* Header */}
      <header className="customer-header">
        <div className="customer-header-inner">
          <div className="customer-cafe-info">
            <span className="customer-cafe-logo">{settings?.logo ? <img src={IMG_BASE + settings.logo} alt="logo" style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }} /> : '☕'}</span>
            <span className="customer-cafe-name">{settings?.cafeName || 'The Breeze Cafe & Lounge'}</span>
          </div>
          <div className="customer-table-badge">📍 Table {tableNumber}</div>
        </div>
        {/* Search + filter */}
        <div className="customer-search-row">
          <input
            className="customer-search"
            placeholder="🔍 Search dishes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button
            className={`veg-filter-btn${vegOnly ? ' active' : ''}`}
            onClick={() => setVegOnly(!vegOnly)}
          >
            🌿 Veg Only
          </button>
        </div>
      </header>

      {/* Category tabs */}
      <div className="category-tabs-wrap">
        <div className="category-tabs">
          {categories.map(cat => (
            <button
              key={cat._id}
              className={`cat-tab${activeCategory === cat._id ? ' active' : ''}`}
              onClick={() => scrollToCategory(cat._id)}
            >
              <span>{cat.icon}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Menu sections */}
      <div className="menu-sections">
        {categories.map(cat => {
          const items = getFiltered(cat._id);
          if (items.length === 0) return null;
          return (
            <section
              key={cat._id}
              ref={el => categoryRefs.current[cat._id] = el}
              className="menu-section"
            >
              <div className="menu-section-header">
                <span>{cat.icon}</span>
                <h2>{cat.name}</h2>
                <span className="section-count">{items.length} items</span>
              </div>
              <div className="customer-products-grid">
                {items.map(product => (
                  <div key={product._id} className={`customer-product-card${!product.isAvailable ? ' oos' : ''}`}>
                    <div className="customer-product-img-wrap">
                      {product.image
                        ? <img src={IMG_BASE + product.image} alt={product.name} className="customer-product-img" />
                        : <div className="customer-product-img-placeholder">🍽️</div>
                      }
                      {product.badges?.includes('bestseller') && (
                        <div className="product-ribbon bestseller-ribbon">⭐ Bestseller</div>
                      )}
                      {product.badges?.includes('chefs_special') && (
                        <div className="product-ribbon chefs-ribbon">👨‍🍳 Chef's</div>
                      )}
                      {!product.isAvailable && (
                        <div className="oos-overlay">Out of Stock</div>
                      )}
                    </div>
                    <div className="customer-product-info">
                      <div className="cp-name-row">
                        <span className={`veg-dot ${product.isVeg ? 'veg' : 'nonveg'}`} />
                        <span className="cp-name">{product.name}</span>
                      </div>
                      {product.description && (
                        <p className="cp-desc">{product.description}</p>
                      )}
                      <div className="cp-price-row">
                        <div className="cp-prices">
                          <span className="cp-price">
                            ₹{product.currentPrice || product.price}
                          </span>
                          {product.discountedPrice && product.currentPrice !== product.price && (
                            <span className="cp-original-price">₹{product.price}</span>
                          )}
                        </div>
                        <button
                          className={`add-btn${added[product._id] ? ' added' : ''}${!product.isAvailable ? ' disabled' : ''}`}
                          onClick={() => product.isAvailable && handleAdd(product)}
                          disabled={!product.isAvailable}
                        >
                          {added[product._id] ? '✓' : '+'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {categories.every(cat => getFiltered(cat._id).length === 0) && (
          <div className="empty-state" style={{ minHeight: 300 }}>
            <div className="empty-state-icon">🔍</div>
            <div className="empty-state-text">No items found</div>
            <button className="btn btn-secondary" onClick={() => { setSearch(''); setVegOnly(false); }}>Clear Filters</button>
          </div>
        )}
      </div>

      {/* Floating cart button */}
      {itemCount > 0 && (
        <div className="floating-cart" onClick={() => navigate(`/menu/cart?table=${tableNumber}`)}>
          <div className="floating-cart-inner">
            <div className="cart-left">
              <span className="cart-count-badge">{itemCount}</span>
              <span>View Cart</span>
            </div>
            <div className="cart-right">
              <span>₹{subtotal.toFixed(0)}</span>
              <span>→</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
