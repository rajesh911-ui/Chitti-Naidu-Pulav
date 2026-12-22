(function () {
  const THEME_KEY = 'cnp_theme';
  const CART_KEY = 'cnp_cart';
  const USER_KEY = 'cnp_user';
  const TOKEN_KEY = 'cnp_token';
  const GUEST_KEY = 'cnp_guest_id';

  const FALLBACK_MENU = [
    { id: 'pulao-1', name: 'Gutti Vankaya Pulao (Veg)', category: 'Signature Pulaos', price: 299, veg: true, spice: 'Medium', popular: true, image: 'images/gutti_vankaya_pulao.jpg', desc: 'Stuffed baby brinjals simmered in roasted sesame-peanut masala layered with fragrant basmati pulao.' },
    { id: 'pulao-2', name: 'Chicken Leg Pulao', category: 'Signature Pulaos', price: 329, veg: false, spice: 'Spicy', popular: true, image: 'images/image_3.png', desc: 'Whole spiced chicken leg piece roasted in Andhra masala served atop aromatic ghee pulao.' },
    { id: 'pulao-3', name: 'Gongura Chicken Pulao', category: 'Signature Pulaos', price: 348, veg: false, spice: 'Spicy', popular: true, image: 'images/image_4.png', desc: 'Tangy red sorrel leaves (gongura) slow-cooked with tender chicken and long-grain pulao rice.' },
    { id: 'biryani-1', name: 'Pot Biryani (Earthen Handi)', category: 'Pot & Dum Biryani', price: 399, veg: false, spice: 'Spicy', popular: true, image: 'images/image_2.png', desc: 'Slow-steamed in a dough-sealed earthen clay pot with saffron, mint, and fried cashews.' },
    { id: 'snack-1', name: 'Jeedipappu Chicken Pakoda', category: 'Snacks & Fries', price: 329, veg: false, spice: 'Spicy', popular: true, image: 'images/image_3.png', desc: 'Crispy boneless chicken bites fried with whole cashews and crackled curry leaves.' },
    { id: 'dessert-1', name: 'Bellam Junnu (250 G)', category: 'Desserts & Drinks', price: 210, veg: true, spice: 'Sweet', popular: true, image: 'images/image_5.png', desc: 'Traditional Andhra steamed milk pudding sweetened with organic jaggery, cardamom, and pistachios.' },
    { id: 'combo-1', name: 'Family Party Combo (2 Kg)', category: 'Family Party Combo', price: 1299, veg: false, spice: 'Medium', popular: true, image: 'images/image_2.png', desc: '2 Kg Fragrant Rice, 1 Kg Chicken Curry, 250g Chicken Pakoda, 6 Boiled Eggs, 3 Cooldrinks & Traditional Sweet.' }
  ];

  let cachedMenu = [...FALLBACK_MENU];

  function getGuestId() {
    let id = localStorage.getItem(GUEST_KEY);
    if (!id) {
      id = 'guest-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(GUEST_KEY, id);
    }
    return id;
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function authHeaders() {
    const token = getToken();
    const h = { 'Content-Type': 'application/json' };
    if (token) h['Authorization'] = `Bearer ${token}`;
    return h;
  }

  function getTheme() {
    const params = new URLSearchParams(window.location.search);
    const urlTheme = params.get('theme');
    if (urlTheme === 'light' || urlTheme === 'yellow-dark') {
      localStorage.setItem(THEME_KEY, urlTheme);
      return urlTheme;
    }
    return localStorage.getItem(THEME_KEY) || 'yellow-dark';
  }

  function applyTheme(theme) {
    const isLight = theme === 'light';
    document.body.classList.toggle('theme-light', isLight);
    document.querySelectorAll('[data-theme-icon]').forEach(el => {
      el.textContent = isLight ? 'dark_mode' : 'light_mode';
    });
  }

  function toggleTheme() {
    const next = getTheme() === 'light' ? 'yellow-dark' : 'light';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateHeaderUI();
    window.dispatchEvent(new CustomEvent('cnp:cart-updated', { detail: cart }));
  }

  function addToCart(itemId, qty = 1, silent = false) {
    const item = cachedMenu.find(m => m.id === itemId);
    if (!item) return;
    const cart = getCart();
    const existing = cart.find(c => c.id === itemId);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ id: item.id, name: item.name, price: item.price, veg: item.veg, category: item.category, image: item.image, qty });
    }
    saveCart(cart);
    if (!silent) showToast(`Added "${item.name}" to your order`);
  }

  function reorderItems(items) {
    if (!Array.isArray(items) || items.length === 0) return;
    items.forEach(i => addToCart(i.id, i.qty || 1, true));
    showToast(`Added ${items.length} item(s) from past order to cart`);
  }

  function updateCartQty(itemId, delta) {
    const cart = getCart();
    const idx = cart.findIndex(c => c.id === itemId);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + item.qty, 0);
  }

  function getCartSubtotal() {
    return getCart().reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function setSession(user, token) {
    if (user && token) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
    updateHeaderUI();
  }

  function updateHeaderUI() {
    const count = getCartCount();
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      el.textContent = count;
      el.classList.toggle('hidden', count === 0);
    });

    const user = getUser();
    document.querySelectorAll('[data-auth-link]').forEach(el => {
      if (user) {
        el.innerHTML = `<span class="material-symbols-outlined text-body-md">verified_user</span><span>${user.name || user.phone}</span>`;
        el.setAttribute('title', 'Signed in — click to manage account');
      } else {
        el.innerHTML = `<span class="material-symbols-outlined text-body-md">person</span><span>Sign In</span>`;
      }
    });
  }

  function showToast(message, isError = false) {
    let toast = document.getElementById('cnp-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'cnp-toast';
      document.body.appendChild(toast);
    }
    toast.className = `fixed bottom-5 right-5 z-50 px-4 py-3 rounded-md border-2 font-label text-label-md shadow-lg transition-all duration-200 translate-y-4 opacity-0 pointer-events-none flex items-center gap-2 ${
      isError ? 'bg-light-primary text-light-on-primary border-dark-surface-container-lowest' : 'bg-dark-surface-container-lowest text-accent border-accent'
    }`;
    toast.innerHTML = `<span class="material-symbols-outlined text-body-md">${isError ? 'error' : 'check_circle'}</span><span>${message}</span>`;
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-4', 'opacity-0');
    });
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.add('translate-y-4', 'opacity-0');
    }, 2600);
  }

  async function fetchMenu() {
    try {
      const res = await fetch('/api/menu');
      const data = await res.json();
      if (data.ok && Array.isArray(data.items)) {
        cachedMenu = data.items;
        return cachedMenu;
      }
    } catch (_) {}
    return cachedMenu;
  }

  async function sendOtp(phone, name) {
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, name })
    });
    return res.json();
  }

  async function verifyOtp(phone, code) {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code })
    });
    return res.json();
  }

  async function logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', headers: authHeaders() });
    } catch (_) {}
    setSession(null, '');
  }

  async function placeOrder(payload) {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...payload,
        guestId: getGuestId()
      })
    });
    return res.json();
  }

  async function fetchOrders() {
    const res = await fetch(`/api/orders?guestId=${encodeURIComponent(getGuestId())}`, {
      headers: authHeaders()
    });
    return res.json();
  }

  async function updateOrderStatus(orderId, status) {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status })
    });
    return res.json();
  }

  window.CNP = {
    get MENU_ITEMS() { return cachedMenu; },
    getTheme,
    applyTheme,
    toggleTheme,
    getCart,
    addToCart,
    reorderItems,
    updateCartQty,
    clearCart,
    getCartCount,
    getCartSubtotal,
    getUser,
    setSession,
    showToast,
    fetchMenu,
    sendOtp,
    verifyOtp,
    logout,
    placeOrder,
    fetchOrders,
    updateOrderStatus
  };

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(getTheme());
    updateHeaderUI();
    document.querySelectorAll('[data-toggle-theme]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleTheme();
      });
    });

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="menu.html"]');
      if (!link) return;
      if (!getUser()) {
        e.preventDefault();
        const target = link.getAttribute('href');
        window.location.href = `login.html?next=${encodeURIComponent(target)}`;
      }
    });
  });
})();
