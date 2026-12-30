import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp, type OrderRecord } from '@/context/AppContext';

const CATEGORIES = [
  'All',
  'Signature Pulaos',
  'Pot & Dum Biryani',
  'Main Course',
  'Snacks & Fries',
  'Desserts & Drinks',
  'Family Party Combo',
];

const HISTORY_STATUSES = ['All', 'Confirmed', 'Preparing', 'Delivered', 'Cancelled'];

export const MenuPage: React.FC = () => {
  const {
    menu,
    cart,
    user,
    addToCart,
    reorderItems,
    updateCartQty,
    clearCart,
    cartSubtotal,
    showToast,
    authHeaders,
    guestId,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('cat') || 'All';
  const activeTab = searchParams.get('tab') === 'history' ? 'history' : 'menu';

  const [activeCategory, setActiveCategory] = useState(CATEGORIES.includes(initialCat) ? initialCat : 'All');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderMode, setOrderMode] = useState<'Delivery' | 'Dine-in'>('Delivery');
  const [branchId, setBranchId] = useState('branch-vja');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'COD'>('UPI');
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([
    { id: 'branch-vja', name: 'Vijayawada Main' },
    { id: 'branch-gnt', name: 'Guntur Benz Circle' },
    { id: 'branch-vzg', name: 'Visakhapatnam MVP' },
  ]);
  const [locationInput, setLocationInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [offers, setOffers] = useState<Array<{ id: string; code: string; title: string; discount_pct: number; min_order: number }>>([]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount_pct: number; min_order: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [reviewOrder, setReviewOrder] = useState<OrderRecord | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [historyStatus, setHistoryStatus] = useState('All');

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders?guestId=${encodeURIComponent(guestId)}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.ok) setOrders(data.orders || []);
    } catch {
      setOrders([]);
    }
  }, [guestId, authHeaders]);

  useEffect(() => {
    loadOrders();
    fetch('/api/branches')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.branches) && d.branches.length > 0) {
          setBranches(d.branches);
        }
      })
      .catch(() => {});
    fetch('/api/offers')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.offers)) setOffers(d.offers);
      })
      .catch(() => {});
  }, [loadOrders]);

  const switchTab = (tab: 'menu' | 'history') => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'history') next.set('tab', 'history');
    else next.delete('tab');
    setSearchParams(next);
    if (tab === 'history') loadOrders();
  };

  const filteredMenu = menu.filter((item) => {
    if (activeCategory !== 'All' && item.category !== activeCategory) return false;
    if (vegOnly && !item.veg) return false;
    if (searchQuery && !`${item.name} ${item.desc} ${item.category}`.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const discount = appliedCoupon && cartSubtotal >= appliedCoupon.min_order
    ? Math.round(cartSubtotal * (appliedCoupon.discount_pct / 100))
    : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discount);
  const gst = Math.round(discountedSubtotal * 0.05);
  const fee = orderMode === 'Delivery' ? (discountedSubtotal >= 599 ? 0 : 35) : 0;
  const total = discountedSubtotal + gst + fee;

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    if (orderMode === 'Delivery' && !locationInput.trim()) {
      showToast('Please enter a delivery address', true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          items: cart.map((c) => ({ id: c.id, qty: c.qty })),
          orderMode,
          branchId,
          paymentMethod,
          addressOrTable: locationInput.trim(),
          note: noteInput.trim(),
          couponCode: appliedCoupon ? appliedCoupon.code : '',
          guestId,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        showToast(data.error || 'Could not place order', true);
        return;
      }
      setConfirmedOrder(data.order);
      clearCart();
      setNoteInput('');
      loadOrders();
    } catch {
      showToast('Server error placing order', true);
    } finally {
      setSubmitting(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (data.ok) {
      showToast(`Order ${orderId} updated to ${status}`);
      loadOrders();
    }
  };

  const statusBadgeClass = (status: string) => {
    if (status === 'Delivered') return 'bg-veg text-on-veg';
    if (status === 'Cancelled') return 'bg-light-primary text-light-on-primary';
    if (status === 'Preparing') return 'bg-warning text-on-warning';
    return 'bg-dark-surface-container-lowest text-accent';
  };

  const nonCancelled = orders.filter((o) => o.status !== 'Cancelled');
  const totalSpent = nonCancelled.reduce((s, o) => s + o.total, 0);
  const activeOrdersCount = orders.filter((o) => o.status === 'Confirmed' || o.status === 'Preparing').length;
  const filteredHistory = historyStatus === 'All' ? orders : orders.filter((o) => o.status === historyStatus);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Banner & View Switcher */}
      <section className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-surface-container-lowest text-accent font-label text-xs font-semibold">
                <span className="material-symbols-outlined text-xs text-accent" style={{ fontVariationSettings: "'FILL' 1" }}>
                  local_fire_department
                </span>
                Freshly Cooked to Order
              </span>
              <div className="inline-flex rounded-full bg-accent/50 theme-pill border-2 border-dark-surface-container-lowest p-0.5">
                <button
                  type="button"
                  onClick={() => switchTab('menu')}
                  className={`px-3.5 py-1 rounded-full font-label text-xs font-semibold transition-colors ${
                    activeTab === 'menu' ? 'bg-dark-surface-container-lowest text-accent' : 'text-dark-surface-container-lowest hover:text-light-primary-container'
                  }`}
                >
                  Menu &amp; Cart
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('history')}
                  className={`px-3.5 py-1 rounded-full font-label text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'history' ? 'bg-dark-surface-container-lowest text-accent' : 'text-dark-surface-container-lowest hover:text-light-primary-container'
                  }`}
                >
                  <span>Order History</span>
                  {orders.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-light-primary text-light-on-primary font-mono text-xs tabular-nums">
                      {orders.length}
                    </span>
                  )}
                </button>
              </div>
            </div>
            <h1 className="font-display text-2xl sm:text-[32px] font-semibold">
              {activeTab === 'history' ? 'Order History & Live Status' : 'Interactive Andhra Menu'}
            </h1>
            <p className="font-body text-sm text-light-primary-container">
              {activeTab === 'history'
                ? 'View your recent orders, itemized receipts, or reorder in one click'
                : 'Browse 28 authentic dishes across Signature Pulaos, Pot Biryanis, Snacks & Traditional Sweets'}
            </p>
            {import.meta.env.VITE_DEMO_MODE === 'true' && activeTab === 'menu' && (
              <p className="font-body text-xs text-light-primary-container mt-1">
                Demo catalog: sample dishes and prices. Orders aren&apos;t sent from this hosted page.
              </p>
            )}
          </div>

          {activeTab === 'menu' && (
            <div className="flex flex-wrap items-center gap-gutter-sm w-full lg:w-auto">
              <div className="relative flex-1 sm:w-64">
                <span className="material-symbols-outlined text-base absolute left-3 top-1/2 -translate-y-1/2">search</span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pulao, biryani, pakoda..."
                  className="w-full pl-9 pr-3 py-2 rounded bg-accent/40 theme-pill border-2 border-dark-surface-container-lowest placeholder:text-dark-surface-container-lowest/60 font-body text-sm focus:outline-none focus:ring-2 focus:ring-light-primary"
                />
              </div>
              <button
                type="button"
                aria-pressed={vegOnly}
                onClick={() => setVegOnly((v) => !v)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded border-2 border-dark-surface-container-lowest font-label text-xs font-semibold transition-colors ${
                  vegOnly ? 'bg-veg text-on-veg' : 'bg-accent/40 theme-pill text-dark-surface-container-lowest'
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-veg inline-block border border-dark-surface-container-lowest" />
                <span>Veg Only</span>
              </button>
            </div>
          )}
        </div>

        {activeTab === 'menu' && (
          <div className="flex flex-wrap gap-2 pt-gutter-sm border-t-2 border-dark-surface-container-lowest">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full border-2 border-dark-surface-container-lowest font-label text-xs font-semibold transition-colors ${
                  activeCategory === cat
                    ? 'bg-dark-surface-container-lowest text-accent'
                    : 'bg-accent/40 theme-pill text-dark-surface-container-lowest hover:bg-dark-surface-container-lowest hover:text-accent'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </section>

      {activeTab === 'menu' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Menu Grid */}
          <section className="lg:col-span-8 flex flex-col gap-gutter-md">
            <div className="font-label text-xs font-semibold">
              Showing {filteredMenu.length} {filteredMenu.length === 1 ? 'dish' : 'dishes'}
              {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {filteredMenu.map((item) => {
                const inCart = cart.find((c) => c.id === item.id);
                const qty = inCart ? inCart.qty : 0;
                return (
                  <article
                    key={item.id}
                    className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-44 border-b-2 border-dark-surface-container-lowest">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-dark-surface-container-lowest text-accent font-label text-xs flex items-center gap-1">
                            <span className={`w-2.5 h-2.5 rounded-full ${item.veg ? 'bg-veg' : 'bg-nonveg'} inline-block`} />
                            {item.veg ? 'Veg' : 'Non-Veg'}
                          </span>
                          {item.popular && (
                            <span className="px-2 py-0.5 rounded bg-light-primary text-light-on-primary font-label text-xs">
                              Bestseller
                            </span>
                          )}
                        </div>
                        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-accent text-dark-surface-container-lowest border border-dark-surface-container-lowest font-mono text-xs">
                          {item.spice}
                        </span>
                      </div>
                      <div className="p-gutter-md flex flex-col gap-1.5">
                        <span className="font-label text-xs font-semibold text-light-primary-container">{item.category}</span>
                        <h3 className="font-headline text-lg font-bold">{item.name}</h3>
                        <p className="font-body text-xs text-dark-surface-container-lowest/85">{item.desc}</p>
                      </div>
                    </div>
                    <div className="px-gutter-md pb-gutter-md pt-2 flex items-center justify-between border-t border-dark-surface-container-lowest/20">
                      <span className="font-mono text-[22px] font-semibold text-light-primary-container tabular-nums">
                        ₹{item.price.toLocaleString('en-IN')}
                      </span>
                      {item.soldOut ? (
                        <span className="px-3 py-1.5 rounded bg-dark-surface-container-lowest/20 text-light-primary-container font-label text-xs font-semibold">
                          Sold Out
                        </span>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest hover:bg-light-primary-container font-label text-xs font-semibold transition-colors"
                        >
                          <span className="material-symbols-outlined text-base">add</span>
                          <span>Add</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center rounded bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest overflow-hidden">
                          <button type="button" onClick={() => updateCartQty(item.id, -1)} className="px-3 py-1.5 hover:bg-dark-surface font-mono text-base">
                            -
                          </button>
                          <span className="px-3 py-1.5 font-mono text-sm tabular-nums">{qty}</span>
                          <button type="button" onClick={() => updateCartQty(item.id, 1)} className="px-3 py-1.5 hover:bg-dark-surface font-mono text-base">
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Sticky Cart */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-md bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-dark-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-lg text-accent">shopping_bag</span>
                <h2 className="font-headline text-[22px] font-semibold text-accent">Your Order</h2>
              </div>
              {cart.length > 0 && (
                <button type="button" onClick={clearCart} className="font-label text-xs text-light-surface-container-high hover:text-accent underline">
                  Clear all
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded bg-dark-surface-container border border-dark-outline-variant">
              {(['Delivery', 'Dine-in'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setOrderMode(mode)}
                  className={`py-1.5 rounded font-label text-xs font-semibold ${
                    orderMode === mode ? 'bg-accent text-dark-surface-container-lowest' : 'text-accent hover:bg-dark-surface-container-high'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {cart.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center gap-2 text-light-surface-container-high">
                <span className="material-symbols-outlined text-5xl text-accent/70">rice_bowl</span>
                <p className="font-body text-sm">Your clay pot is empty.</p>
                <p className="font-body text-xs text-dark-on-surface-variant">
                  Add Pulao, Pot Biryani, or Snacks from the menu to start your order.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 pb-2.5 border-b border-dark-outline-variant/60">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${item.veg ? 'bg-veg' : 'bg-nonveg'} shrink-0`} />
                          <p className="font-title text-sm text-accent truncate">{item.name}</p>
                        </div>
                        <p className="font-mono text-xs text-light-surface-container-high tabular-nums">
                          ₹{item.price} × {item.qty} = ₹{(item.price * item.qty).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="inline-flex items-center rounded border border-accent/60 shrink-0">
                        <button type="button" onClick={() => updateCartQty(item.id, -1)} className="px-2 py-0.5 hover:bg-dark-surface-container-high font-mono">
                          -
                        </button>
                        <span className="px-2 py-0.5 font-mono text-xs tabular-nums">{item.qty}</span>
                        <button type="button" onClick={() => updateCartQty(item.id, 1)} className="px-2 py-0.5 hover:bg-dark-surface-container-high font-mono">
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-gutter-sm border-t border-dark-outline-variant pt-gutter-sm">
                  <div className="flex justify-between text-xs text-light-surface-container-high">
                    <span>Item Subtotal</span>
                    <span className="font-mono tabular-nums">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {discount > 0 && appliedCoupon && (
                    <div className="flex justify-between text-xs text-accent font-semibold">
                      <span>Promo ({appliedCoupon.code} · {appliedCoupon.discount_pct}% off)</span>
                      <span className="font-mono tabular-nums">-₹{discount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-light-surface-container-high">
                    <span>GST (5%)</span>
                    <span className="font-mono tabular-nums">₹{gst.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-xs text-light-surface-container-high">
                    <span>{orderMode === 'Delivery' ? (discountedSubtotal >= 599 ? 'Delivery (Free over ₹599)' : 'Delivery & Packing') : `${orderMode} Fee`}</span>
                    <span className="font-mono tabular-nums">{fee === 0 ? 'FREE' : `₹${fee}`}</span>
                  </div>
                  <div className="flex justify-between font-title text-lg font-bold text-accent border-t border-dark-outline-variant pt-2">
                    <span>Grand Total</span>
                    <span className="font-mono tabular-nums">₹{total.toLocaleString('en-IN')}</span>
                  </div>

                  {offers.length > 0 && (
                    <div className="flex flex-col gap-1.5 pt-1">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="Promo code (e.g. PULAV50)"
                          className="flex-1 px-2.5 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-accent font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const match = offers.find((o) => o.code === couponInput.trim().toUpperCase());
                            if (!match) {
                              showToast('Invalid promo code', true);
                              return;
                            }
                            if (cartSubtotal < match.min_order) {
                              showToast(`Min order ₹${match.min_order} required for ${match.code}`, true);
                              return;
                            }
                            setAppliedCoupon(match);
                            showToast(`Applied ${match.code} (${match.discount_pct}% off)`);
                          }}
                          className="px-3 py-1.5 rounded bg-accent text-dark-surface-container-lowest font-label text-xs font-semibold"
                        >
                          Apply
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {offers.map((o) => (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => setCouponInput(o.code)}
                            className="px-2 py-0.5 rounded bg-dark-surface-container text-[10px] font-mono text-light-surface-container-high hover:text-accent border border-dark-outline-variant"
                          >
                            {o.code} ({o.discount_pct}% off)
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <div>
                      <label className="block font-label text-xs text-light-surface-container-high mb-1">Outlet</label>
                      <select
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        className="w-full px-2 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-accent font-body text-xs"
                      >
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-label text-xs text-light-surface-container-high mb-1">Payment</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as 'UPI' | 'Card' | 'COD')}
                        className="w-full px-2 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-accent font-body text-xs"
                      >
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="COD">Cash on Delivery</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-1">
                    <label className="block font-label text-xs text-light-surface-container-high mb-1">
                      {orderMode === 'Delivery' ? 'Delivery Address' : 'Table Number / Party Size'}
                    </label>
                    <input
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder={orderMode === 'Delivery' ? 'Flat / Street / Landmark...' : 'e.g. Table 4, 4 guests'}
                      className="w-full px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-accent placeholder:text-dark-on-surface-variant font-body text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs text-light-surface-container-high mb-1">
                      Spice / Kitchen Note (optional)
                    </label>
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="e.g. Extra gongura chutney, less oil..."
                      className="w-full px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-accent placeholder:text-dark-on-surface-variant font-body text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handlePlaceOrder}
                    className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-light-primary text-light-on-primary border-2 border-accent hover:bg-light-primary-container font-label text-sm font-semibold transition-colors disabled:opacity-50"
                  >
                    <span>{submitting ? 'Placing Order...' : 'Place Order'}</span>
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      ) : (
        /* Order History */
        <section className="flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-md flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-light-primary-container">Total Orders</span>
              <span className="font-mono text-[22px] font-semibold tabular-nums">{orders.length}</span>
            </div>
            <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-md flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-light-primary-container">Total Spent</span>
              <span className="font-mono text-[22px] font-semibold tabular-nums">₹{totalSpent.toLocaleString('en-IN')}</span>
            </div>
            <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-md flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-light-primary-container">Active Orders</span>
              <span className="font-mono text-[22px] font-semibold tabular-nums">{activeOrdersCount}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap gap-2">
              {HISTORY_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setHistoryStatus(st)}
                  className={`px-3.5 py-1.5 rounded-full border-2 border-dark-surface-container-lowest font-label text-xs font-semibold transition-colors ${
                    historyStatus === st
                      ? 'bg-dark-surface-container-lowest text-accent'
                      : 'bg-light-surface-container-highest theme-card text-dark-surface-container-lowest hover:bg-dark-surface-container-lowest hover:text-accent'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-dark-surface-container-lowest text-accent font-label text-xs font-semibold hover:bg-dark-surface"
            >
              <span className="material-symbols-outlined text-base">refresh</span>
              <span>Refresh</span>
            </button>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-xl text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-5xl text-light-primary-container">receipt_long</span>
              <h2 className="font-headline text-[22px] font-semibold">No orders yet</h2>
              <p className="font-body text-sm text-dark-surface-container-lowest/80 max-w-md">
                Once you place an order from the menu, it will appear here with live kitchen status and one-click reorder.
              </p>
              <button
                type="button"
                onClick={() => switchTab('menu')}
                className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest font-label text-xs font-semibold"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {filteredHistory.map((order) => (
                <article
                  key={order.id}
                  className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dark-surface-container-lowest/20 pb-2">
                      <div>
                        <span className="font-mono text-base text-light-primary-container font-bold">{order.id}</span>
                        <p className="font-body text-xs text-dark-surface-container-lowest/80">
                          {order.created_at} · {order.order_mode}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full font-label text-xs font-semibold ${statusBadgeClass(order.status)}`}>
                        {order.status}
                      </span>
                    </div>

                    <ul className="flex flex-col gap-1.5">
                      {order.items.map((it) => (
                        <li key={it.id} className="flex justify-between items-center text-xs">
                          <span className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${it.veg ? 'bg-veg' : 'bg-nonveg'}`} />
                            <span>{it.qty} × {it.name}</span>
                          </span>
                          <span className="font-mono tabular-nums">₹{(it.price * it.qty).toLocaleString('en-IN')}</span>
                        </li>
                      ))}
                    </ul>

                    {(order.address_or_table || order.note) && (
                      <div className="rounded bg-accent/40 theme-pill border border-dark-surface-container-lowest/30 p-2 text-xs">
                        {order.address_or_table && <p><strong>Location:</strong> {order.address_or_table}</p>}
                        {order.note && <p><strong>Note:</strong> {order.note}</p>}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-dark-surface-container-lowest">
                    <div>
                      <span className="font-body text-xs text-dark-surface-container-lowest/80">Total Paid</span>
                      <p className="font-mono text-[22px] font-semibold text-light-primary-container tabular-nums">
                        ₹{order.total.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {order.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Preparing')}
                          className="px-3 py-1.5 rounded bg-warning text-on-warning font-label text-xs font-semibold"
                        >
                          Mark Preparing
                        </button>
                      )}
                      {order.status === 'Preparing' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Delivered')}
                          className="px-3 py-1.5 rounded bg-veg text-on-veg font-label text-xs font-semibold"
                        >
                          Mark Delivered
                        </button>
                      )}
                      {order.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Cancelled')}
                          className="px-3 py-1.5 rounded border-2 border-dark-surface-container-lowest text-light-primary-container font-label text-xs font-semibold hover:bg-light-primary hover:text-light-on-primary"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          reorderItems(order.items);
                          switchTab('menu');
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-dark-surface-container-lowest text-accent font-label text-xs font-semibold hover:bg-dark-surface"
                      >
                        <span className="material-symbols-outlined text-xs">replay</span>
                        <span>Reorder</span>
                      </button>
                      {order.status === 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewOrder(order);
                            setReviewRating(5);
                            setReviewComment('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border-2 border-dark-surface-container-lowest font-label text-xs font-semibold hover:bg-accent"
                        >
                          <span className="material-symbols-outlined text-xs">star</span>
                          <span>Rate</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Confirmation Modal */}
      {confirmedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface-container-lowest/80 p-4">
          <div className="max-w-md w-full rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-full bg-veg text-on-veg flex items-center justify-center border-2 border-dark-surface-container-lowest">
                <span className="material-symbols-outlined text-2xl">check</span>
              </span>
              <div>
                <h2 className="font-display text-[22px] font-semibold">Order Confirmed!</h2>
                <p className="font-mono text-xs text-light-primary-container font-semibold">
                  Order #{confirmedOrder.id} · {confirmedOrder.order_mode}
                </p>
              </div>
            </div>
            <p className="font-body text-sm">
              {user ? `Thanks, ${user.name || user.phone}! ` : ''}Your order of ₹{confirmedOrder.total.toLocaleString('en-IN')} has been saved to our kitchen queue.
            </p>
            <div className="rounded bg-accent/40 theme-pill border-2 border-dark-surface-container-lowest p-3 font-body text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-light-primary-container">schedule</span>
              <span>Estimated preparation time: <strong>25–35 mins</strong></span>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  switchTab('history');
                }}
                className="px-4 py-2.5 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest font-label text-xs font-semibold hover:bg-light-primary-container"
              >
                View Order History
              </button>
              <button
                type="button"
                onClick={() => setConfirmedOrder(null)}
                className="px-5 py-2.5 rounded bg-dark-surface-container-lowest text-accent font-label text-xs font-semibold hover:bg-dark-surface"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface-container-lowest/80 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/feedback', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({
                  branchId: 'branch-vja',
                  customerName: user?.name || user?.phone || 'Guest',
                  rating: reviewRating,
                  comment: reviewComment,
                }),
              });
              const d = await res.json();
              if (d.ok) {
                showToast('Thanks for your feedback!');
                setReviewOrder(null);
              }
            }}
            className="max-w-md w-full rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg flex flex-col gap-3"
          >
            <h2 className="font-display text-xl font-semibold">Rate Order {reviewOrder.id}</h2>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className={`px-3 py-1.5 rounded border-2 border-dark-surface-container-lowest font-mono text-sm ${
                    reviewRating >= star ? 'bg-dark-surface-container-lowest text-accent' : 'bg-accent/40'
                  }`}
                >
                  {star}★
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="How was the pulao & service?"
              className="w-full px-3 py-2 rounded border-2 border-dark-surface-container-lowest bg-accent/40 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewOrder(null)} className="px-4 py-2 rounded border-2 border-dark-surface-container-lowest text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest text-xs font-semibold">
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
