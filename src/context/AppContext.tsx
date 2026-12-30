import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { demoMenu } from '@/demoMenu';

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  veg: boolean;
  spice: string;
  popular: boolean;
  image: string;
  desc: string;
  soldOut?: boolean;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  veg: boolean;
  category: string;
  image: string;
  qty: number;
}

export interface UserSession {
  phone: string;
  name: string;
}

export interface OrderRecord {
  id: string;
  order_mode: string;
  address_or_table: string;
  note: string;
  subtotal: number;
  gst: number;
  fee: number;
  total: number;
  status: string;
  created_at: string;
  items: Array<{ id: string; name: string; price: number; qty: number; veg: boolean }>;
}

interface AppContextValue {
  menu: MenuItem[];
  cart: CartItem[];
  user: UserSession | null;
  token: string;
  theme: 'yellow-dark' | 'light';
  toast: { message: string; isError: boolean } | null;
  toggleTheme: () => void;
  addToCart: (item: MenuItem, qty?: number) => void;
  reorderItems: (items: OrderRecord['items']) => void;
  updateCartQty: (itemId: string, delta: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  setSession: (user: UserSession | null, token: string) => void;
  logout: () => Promise<void>;
  refreshMenu: () => Promise<void>;
  showToast: (message: string, isError?: boolean) => void;
  authHeaders: () => Record<string, string>;
  guestId: string;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_KEY = 'cnp_theme';
const CART_KEY = 'cnp_cart';
const USER_KEY = 'cnp_user';
const TOKEN_KEY = 'cnp_token';
const GUEST_KEY = 'cnp_guest_id';
const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

function getOrCreateGuestId() {
  let id = localStorage.getItem(GUEST_KEY);
  if (!id) {
    id = 'guest-' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(GUEST_KEY, id);
  }
  return id;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [user, setUser] = useState<UserSession | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || '');
  const [theme, setTheme] = useState<'yellow-dark' | 'light'>(() =>
    localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'yellow-dark'
  );
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);
  const [guestId] = useState<string>(getOrCreateGuestId);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('theme-light', theme === 'light');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const refreshMenu = useCallback(async () => {
    try {
      const r = await fetch('/api/menu');
      const d = await r.json();
      if (d.ok && Array.isArray(d.items)) {
        setMenu(IS_DEMO_MODE && d.items.length === 0 ? demoMenu : d.items);
      } else if (IS_DEMO_MODE) {
        setMenu(demoMenu);
      }
    } catch {
      if (IS_DEMO_MODE) setMenu(demoMenu);
    }
  }, []);

  useEffect(() => {
    refreshMenu();
  }, [refreshMenu]);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'yellow-dark' : 'light'));

  const addToCart = (item: MenuItem, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + qty } : c));
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, veg: item.veg, category: item.category, image: item.image, qty }];
    });
    showToast(`Added "${item.name}" to your order`);
  };

  const reorderItems = (items: OrderRecord['items']) => {
    setCart((prev) => {
      const next = [...prev];
      items.forEach((it) => {
        const menuMatch = menu.find((m) => m.id === it.id);
        const existing = next.find((c) => c.id === it.id);
        if (existing) {
          existing.qty += it.qty;
        } else {
          next.push({
            id: it.id,
            name: it.name,
            price: menuMatch ? menuMatch.price : it.price,
            veg: it.veg,
            category: menuMatch ? menuMatch.category : 'Menu',
            image: menuMatch ? menuMatch.image : 'images/image_2.png',
            qty: it.qty,
          });
        }
      });
      return next;
    });
    showToast(`Added ${items.length} item(s) from past order to cart`);
  };

  const updateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === itemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const clearCart = () => setCart([]);

  const setSession = (u: UserSession | null, tok: string) => {
    setUser(u);
    setToken(tok);
    if (u && tok) {
      localStorage.setItem(USER_KEY, JSON.stringify(u));
      localStorage.setItem(TOKEN_KEY, tok);
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
  };

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }, [token]);

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', headers: authHeaders() });
    } catch {}
    setSession(null, '');
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <AppContext.Provider
      value={{
        menu,
        cart,
        user,
        token,
        theme,
        toast,
        toggleTheme,
        addToCart,
        reorderItems,
        updateCartQty,
        clearCart,
        cartCount,
        cartSubtotal,
        setSession,
        logout,
        refreshMenu,
        showToast,
        authHeaders,
        guestId,
      }}
    >
      {children}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-md border-2 font-label text-sm shadow-lg flex items-center gap-2 ${
            toast.isError
              ? 'bg-light-primary text-light-on-primary border-dark-surface-container-lowest'
              : 'bg-dark-surface-container-lowest text-accent border-accent'
          }`}
        >
          <span className="material-symbols-outlined text-base">{toast.isError ? 'error' : 'check_circle'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
