import React, { useCallback, useEffect, useState } from 'react';
import { useApp, type MenuItem, type OrderRecord } from '@/context/AppContext';

interface StaffProfile {
  id: string;
  username: string;
  full_name: string;
  role: 'super_admin' | 'branch_manager' | 'kitchen_staff' | 'counter_staff' | 'delivery_coordinator';
  branch_id: string | null;
  department: string;
  active?: number;
  created_at?: string;
}

interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  timings: string;
  active: number;
}

interface Offer {
  id: string;
  code: string;
  title: string;
  discount_pct: number;
  min_order: number;
  active: number;
  description: string;
}

interface ActivityLog {
  id: number;
  actor: string;
  role: string;
  action: string;
  details: string;
  created_at: string;
}

interface FeedbackItem {
  id: string;
  branch_id: string;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface AdminOrder extends OrderRecord {
  user_phone?: string;
  customer_name?: string;
  branch_id?: string;
  branch_name?: string;
  payment_method?: string;
  payment_status?: string;
  order_source?: string;
  delivery_boy_name?: string;
  delivery_boy_phone?: string;
}

const CATEGORIES = [
  'Signature Pulaos',
  'Pot & Dum Biryani',
  'Main Course',
  'Snacks & Fries',
  'Desserts & Drinks',
  'Family Party Combo',
];
const SPICE_LEVELS = ['Mild', 'Medium', 'Spicy', 'Extra Spicy', 'Sweet'];
const IMAGE_OPTIONS = [
  'images/image_2.png',
  'images/image_3.png',
  'images/image_4.png',
  'images/image_5.png',
  'images/gutti_vankaya_pulao.jpg',
  'images/kaju_paneer_pulao.jpg',
  'images/mushroom_pepper_pulao.jpg',
];

const STAFF_TOKEN_KEY = 'cnp_staff_token';

export const AdminPage: React.FC = () => {
  const { menu, refreshMenu, showToast, theme, toggleTheme } = useApp();

  useEffect(() => {
    document.title = 'Chitti Naidu Pulav Control';
  }, []);

  const [staffToken, setStaffToken] = useState<string>(() => localStorage.getItem(STAFF_TOKEN_KEY) || '');
  const [staffUser, setStaffUser] = useState<StaffProfile | null>(null);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  const [screen, setScreen] = useState<string>('dashboard');

  // Shared Data
  const [dashboard, setDashboard] = useState<{
    todaySales: number;
    totalSales: number;
    totalOrders: number;
    activeOrders: number;
    topDishes: Array<{ name: string; qty_sold: number; revenue: number }>;
    branchComparison: Array<{ id: string; name: string; order_count: number; revenue: number }>;
  }>({
    todaySales: 0,
    totalSales: 0,
    totalOrders: 0,
    activeOrders: 0,
    topDishes: [],
    branchComparison: [],
  });

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filterBranch, setFilterBranch] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterDate, setFilterDate] = useState('');

  const [branches, setBranches] = useState<Branch[]>([]);
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [reportPeriod, setReportPeriod] = useState<'today' | 'week' | 'all'>('all');
  const [reports, setReports] = useState<{
    sales: { orders: number; revenue: number; gst: number };
    itemWise: Array<{ name: string; qty: number; revenue: number }>;
    branchWise: Array<{ branch: string; orders: number; revenue: number }>;
    paymentWise: Array<{ method: string; orders: number; revenue: number }>;
  }>({
    sales: { orders: 0, revenue: 0, gst: 0 },
    itemWise: [],
    branchWise: [],
    paymentWise: [],
  });

  // Menu Form
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [dishForm, setDishForm] = useState({
    name: '',
    category: CATEGORIES[0],
    price: '299',
    veg: false,
    spice: 'Spicy',
    popular: false,
    soldOut: false,
    image: IMAGE_OPTIONS[0],
    desc: '',
  });

  // Branch Form
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [branchForm, setBranchForm] = useState({ name: '', address: '', phone: '', timings: '11:00 AM – 11:00 PM', active: true });

  // Staff Form
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffForm, setStaffForm] = useState({
    username: '',
    password: '',
    full_name: '',
    role: 'branch_manager',
    branch_id: 'branch-vja',
    department: 'Management',
    active: true,
  });

  // Offer Form
  const [offerForm, setOfferForm] = useState({ code: '', title: '', discount_pct: '10', min_order: '499', description: '' });

  // Counter POS & Print Modal State
  const [posItems, setPosItems] = useState<Array<{ id: string; name: string; price: number; qty: number }>>([]);
  const [posSource, setPosSource] = useState<'Walk-in' | 'Phone'>('Walk-in');
  const [posMode, setPosMode] = useState<'Dine-in' | 'Delivery'>('Dine-in');
  const [posCustName, setPosCustName] = useState('');
  const [posCustPhone, setPosCustPhone] = useState('');
  const [posLocation, setPosLocation] = useState('');
  const [posNote, setPosNote] = useState('');
  const [posPaymentMethod, setPosPaymentMethod] = useState<'Cash' | 'UPI' | 'Card'>('Cash');
  const [printDoc, setPrintDoc] = useState<{ type: 'kot' | 'bill'; order: AdminOrder } | null>(null);

  // Delivery Coordinator State
  const [riderInputs, setRiderInputs] = useState<Record<string, { name: string; phone: string }>>({});

  const staffHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (staffToken) h['X-Staff-Token'] = staffToken;
    return h;
  }, [staffToken]);

  useEffect(() => {
    if (!staffToken) {
      setStaffUser(null);
      return;
    }
    fetch('/api/staff/me', { headers: { 'X-Staff-Token': staffToken } })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.staff) {
          setStaffUser(d.staff);
          if (d.staff.role === 'counter_staff') setScreen('new_order');
          else if (d.staff.role === 'delivery_coordinator') setScreen('ready_delivery');
          else setScreen('dashboard');
        } else {
          localStorage.removeItem(STAFF_TOKEN_KEY);
          setStaffToken('');
          setStaffUser(null);
        }
      })
      .catch(() => {});
  }, [staffToken]);

  const loadAll = useCallback(async () => {
    if (!staffUser) return;
    try {
      const qOrders = new URLSearchParams();
      if (filterBranch !== 'All') qOrders.set('branchId', filterBranch);
      if (filterStatus !== 'All') qOrders.set('status', filterStatus);
      if (filterDate) qOrders.set('date', filterDate);

      const hdrs = staffHeaders();
      const [dashR, ordR, brR, stfR, repR] = await Promise.all([
        fetch('/api/admin/dashboard', { headers: hdrs }).then((r) => r.json()),
        fetch(`/api/admin/orders?${qOrders.toString()}`, { headers: hdrs }).then((r) => r.json()),
        fetch('/api/admin/branches', { headers: hdrs }).then((r) => r.json()),
        fetch('/api/admin/staff', { headers: hdrs }).then((r) => r.json()),
        fetch(`/api/admin/reports?period=${reportPeriod}`, { headers: hdrs }).then((r) => r.json()),
      ]);
      if (dashR.ok) setDashboard(dashR.dashboard);
      if (ordR.ok) setOrders(ordR.orders || []);
      if (brR.ok) setBranches(brR.branches || []);
      if (stfR.ok) setStaffList(stfR.staff || []);
      if (repR.ok) setReports(repR.reports);

      if (staffUser.role === 'super_admin') {
        const [offR, setR, logR] = await Promise.all([
          fetch('/api/admin/offers', { headers: hdrs }).then((r) => r.json()),
          fetch('/api/admin/settings', { headers: hdrs }).then((r) => r.json()),
          fetch('/api/admin/activity', { headers: hdrs }).then((r) => r.json()),
        ]);
        if (offR.ok) setOffers(offR.offers || []);
        if (setR.ok) setSettings(setR.settings || {});
        if (logR.ok) setLogs(logR.logs || []);
      } else {
        const fbR = await fetch('/api/admin/feedback', { headers: hdrs }).then((r) => r.json());
        if (fbR.ok) setFeedback(fbR.feedback || []);
      }
    } catch {
      showToast('Failed to load control data', true);
    }
  }, [staffUser, staffHeaders, filterBranch, filterStatus, filterDate, reportPeriod, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/staff/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: loginUser.trim(), password: loginPass.trim() }),
    });
    const data = await res.json();
    if (!data.ok) {
      setLoginError(data.error || 'Login failed');
      return;
    }
    localStorage.setItem(STAFF_TOKEN_KEY, data.token);
    setStaffToken(data.token);
    setStaffUser(data.staff);
    if (data.staff.role === 'counter_staff') setScreen('new_order');
    else if (data.staff.role === 'delivery_coordinator') setScreen('ready_delivery');
    else setScreen('dashboard');
    showToast(`Welcome, ${data.staff.full_name}`);
  };

  const handleStaffLogout = async () => {
    await fetch('/api/staff/logout', { method: 'POST', headers: staffHeaders() });
    localStorage.removeItem(STAFF_TOKEN_KEY);
    setStaffToken('');
    setStaffUser(null);
  };

  // --- LOGIN SCREEN ---
  if (!staffUser) {
    return (
      <div className="min-h-screen flex flex-col relative z-10 bg-transparent text-dark-surface-container-lowest font-body antialiased">
        <header className="sticky top-0 z-30 bg-accent theme-header border-b-2 border-dark-surface-container-lowest">
          <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <img src="images/logo.png" alt="Chitti Naidu Pulav logo" className="w-11 h-11 rounded-full object-cover border-2 border-dark-surface-container-lowest" />
              <div>
                <span className="font-display text-xl font-bold block">Chitti Naidu Pulav Control</span>
                <span className="font-body text-xs text-light-primary-container">Internal Operations &amp; Management Portal</span>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center px-3 py-2 rounded bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest"
            >
              <span className="material-symbols-outlined text-base">{theme === 'light' ? 'dark_mode' : 'light_mode'}</span>
            </button>
          </div>
        </header>
        <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-gutter-xl flex items-center justify-center">
        <div className="w-full max-w-lg rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-surface-container-lowest text-accent font-label text-xs font-semibold mb-2">
              <span className="material-symbols-outlined text-xs">admin_panel_settings</span>
              Role-Based Control Access
            </span>
            <h1 className="font-display text-2xl font-bold">Owner &amp; Branch Manager Login</h1>
            <p className="font-body text-xs text-dark-surface-container-lowest/80 mt-1">
              Sign in as Owner / Super Admin or Branch Manager to access your role&apos;s screens.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => { setLoginUser('owner'); setLoginPass('admin123'); }}
              className="p-2.5 rounded border-2 border-dark-surface-container-lowest bg-dark-surface-container-lowest text-accent text-left hover:opacity-95"
            >
              <p className="font-label text-xs font-bold">A. Owner / Super Admin</p>
              <p className="font-mono text-[11px] opacity-80">owner / admin123</p>
            </button>
            <button
              type="button"
              onClick={() => { setLoginUser('manager1'); setLoginPass('manager123'); }}
              className="p-2.5 rounded border-2 border-dark-surface-container-lowest bg-accent text-dark-surface-container-lowest text-left hover:opacity-95"
            >
              <p className="font-label text-xs font-bold">B. Branch Manager</p>
              <p className="font-mono text-[11px] opacity-80">manager1 / manager123</p>
            </button>
            <button
              type="button"
              onClick={() => { setLoginUser('counter_vja'); setLoginPass('counter123'); }}
              className="p-2.5 rounded border-2 border-dark-surface-container-lowest bg-accent text-dark-surface-container-lowest text-left hover:opacity-95"
            >
              <p className="font-label text-xs font-bold">D. Counter / Order Staff</p>
              <p className="font-mono text-[11px] opacity-80">counter_vja / counter123</p>
            </button>
            <button
              type="button"
              onClick={() => { setLoginUser('delivery1'); setLoginPass('delivery123'); }}
              className="p-2.5 rounded border-2 border-dark-surface-container-lowest bg-dark-surface-container-lowest text-accent text-left hover:opacity-95"
            >
              <p className="font-label text-xs font-bold">E. Delivery Coordinator</p>
              <p className="font-mono text-[11px] opacity-80">delivery1 / delivery123</p>
            </button>
          </div>

          <form onSubmit={handleStaffLogin} className="flex flex-col gap-3">
            <div>
              <label className="block font-label text-xs font-semibold mb-1">Username</label>
              <input
                type="text"
                required
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="owner or manager1"
                className="w-full px-3.5 py-2.5 rounded bg-accent/40 theme-pill border-2 border-dark-surface-container-lowest text-sm"
              />
            </div>
            <div>
              <label className="block font-label text-xs font-semibold mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded bg-accent/40 theme-pill border-2 border-dark-surface-container-lowest text-sm"
              />
            </div>
            {loginError && <p className="text-xs text-light-primary-container font-semibold">{loginError}</p>}
            <button
              type="submit"
              className="mt-1 w-full py-3 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest font-label text-sm font-semibold hover:bg-light-primary-container"
            >
              Sign In to Control Panel
            </button>
          </form>
        </div>
        </main>
      </div>
    );
  }

  const isOwner = staffUser.role === 'super_admin';
  const isManager = staffUser.role === 'branch_manager';
  const isCounter = staffUser.role === 'counter_staff';
  const isDelivery = staffUser.role === 'delivery_coordinator';

  const roleLabel = isOwner
    ? 'Owner / Super Admin'
    : isManager
    ? 'Branch Manager'
    : isCounter
    ? 'Counter / Order Staff'
    : 'Delivery Coordinator';

  const navItems = isOwner
    ? [
        ['dashboard', 'Dashboard', 'dashboard'],
        ['orders', 'All Orders', 'receipt_long'],
        ['menu', 'Menu Management', 'restaurant_menu'],
        ['branches', 'Branch Management', 'storefront'],
        ['staff', 'Staff Management', 'badge'],
        ['offers', 'Offers & Combos', 'local_offer'],
        ['reports', 'Reports', 'bar_chart'],
        ['settings', 'Settings', 'settings'],
        ['activity', 'Activity Log', 'history'],
      ]
    : isCounter
    ? [
        ['new_order', 'Create New Order', 'add_shopping_cart'],
        ['incoming', 'Incoming Online Orders', 'receipt_long'],
      ]
    : isDelivery
    ? [
        ['ready_delivery', 'Ready for Delivery', 'two_wheeler'],
        ['delivery_history', 'Delivery History', 'history'],
      ]
    : [
        ['dashboard', 'My Branch Dashboard', 'dashboard'],
        ['orders', 'Branch Orders', 'receipt_long'],
        ['menu', 'Menu Availability', 'inventory'],
        ['staff', 'My Staff', 'groups'],
        ['reports', 'Branch Reports', 'bar_chart'],
        ['feedback', 'Customer Feedback', 'reviews'],
      ];

  const updateOrderStatus = async (orderId: string, status: string) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: staffHeaders(),
      body: JSON.stringify({ status }),
    });
    const d = await res.json();
    if (d.ok) {
      showToast(`Order ${orderId} → ${status}`);
      loadAll();
    }
  };

  const toggleSoldOut = async (item: MenuItem) => {
    const res = await fetch(`/api/admin/menu/${encodeURIComponent(item.id)}/availability`, {
      method: 'PATCH',
      headers: staffHeaders(),
      body: JSON.stringify({ soldOut: !item.soldOut }),
    });
    const d = await res.json();
    if (d.ok) {
      showToast(`${item.name} marked ${!item.soldOut ? 'Sold Out' : 'Available'}`);
      await refreshMenu();
      loadAll();
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative z-10 bg-transparent text-dark-surface-container-lowest font-body antialiased">
      <header className="sticky top-0 z-30 bg-accent theme-header border-b-2 border-dark-surface-container-lowest print:hidden">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <img src="images/logo.png" alt="Chitti Naidu Pulav logo" className="w-11 h-11 rounded-full object-cover border-2 border-dark-surface-container-lowest" />
            <div>
              <span className="font-display text-xl font-bold block">Chitti Naidu Pulav Control</span>
              <span className="font-body text-xs text-light-primary-container">{roleLabel} · {staffUser.full_name}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center px-3 py-2 rounded bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest"
          >
            <span className="material-symbols-outlined text-base">{theme === 'light' ? 'dark_mode' : 'light_mode'}</span>
          </button>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* Sidebar */}
      <aside className="lg:col-span-3 rounded-md bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest p-gutter-md flex flex-col gap-3">
        <div className="border-b border-dark-outline-variant pb-3">
          <span className="px-2 py-0.5 rounded-full bg-accent text-dark-surface-container-lowest font-label text-[11px] font-bold uppercase">
            {roleLabel}
          </span>
          <p className="font-headline text-lg font-semibold mt-1.5">{staffUser.full_name}</p>
          <p className="font-mono text-xs text-light-surface-container-high">
            {staffUser.branch_id ? branches.find((b) => b.id === staffUser.branch_id)?.name || staffUser.branch_id : 'All Outlets'}
          </p>
        </div>

        <nav className="flex flex-col gap-1">
          {navItems.map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded font-label text-xs font-semibold text-left transition-colors ${
                screen === id
                  ? 'bg-accent text-dark-surface-container-lowest'
                  : 'text-light-surface-container-high hover:bg-dark-surface-container-high'
              }`}
            >
              <span className="material-symbols-outlined text-base">{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleStaffLogout}
          className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-accent/40 text-accent hover:bg-dark-surface-container-high font-label text-xs font-semibold"
        >
          <span className="material-symbols-outlined text-sm">logout</span>
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 flex flex-col gap-gutter-md">
        {/* 1. DASHBOARD */}
        {screen === 'dashboard' && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
              {[
                ["Today's Sales", `₹${dashboard.todaySales.toLocaleString('en-IN')}`],
                ['Total Sales', `₹${dashboard.totalSales.toLocaleString('en-IN')}`],
                ['Total Orders', String(dashboard.totalOrders)],
                ['Active Kitchen', String(dashboard.activeOrders)],
              ].map(([label, val]) => (
                <div key={label} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                  <p className="font-label text-xs font-semibold text-light-primary-container">{label}</p>
                  <p className="font-mono text-2xl font-bold mt-1">{val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg">
                <h2 className="font-headline text-xl font-semibold mb-3">Top Dishes</h2>
                {dashboard.topDishes.length === 0 ? (
                  <p className="text-xs opacity-75">No dish sales recorded yet.</p>
                ) : (
                  <ul className="flex flex-col gap-2 text-xs">
                    {dashboard.topDishes.map((d) => (
                      <li key={d.name} className="flex justify-between border-b border-dark-surface-container-lowest/15 pb-1.5">
                        <span className="font-semibold">{d.name}</span>
                        <span className="font-mono">{d.qty_sold} sold · ₹{d.revenue.toLocaleString('en-IN')}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {isOwner && (
                <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg">
                  <h2 className="font-headline text-xl font-semibold mb-3">Branch Comparison</h2>
                  <ul className="flex flex-col gap-2 text-xs">
                    {dashboard.branchComparison.map((b) => (
                      <li key={b.id} className="flex justify-between border-b border-dark-surface-container-lowest/15 pb-1.5">
                        <span className="font-semibold">{b.name}</span>
                        <span className="font-mono">{b.order_count} orders · ₹{b.revenue.toLocaleString('en-IN')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}

        {/* 2. ORDERS (ALL ORDERS FOR OWNER / BRANCH ORDERS FOR MANAGER) */}
        {screen === 'orders' && (
          <div className="flex flex-col gap-gutter-md">
            <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4 flex flex-wrap gap-3 items-end">
              {isOwner && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Branch</label>
                  <select value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)} className="px-3 py-1.5 rounded border-2 border-dark-surface-container-lowest bg-accent/40 text-xs">
                    <option value="All">All Branches</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-1.5 rounded border-2 border-dark-surface-container-lowest bg-accent/40 text-xs">
                  {['All', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Date</label>
                <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className="px-3 py-1.5 rounded border-2 border-dark-surface-container-lowest bg-accent/40 text-xs" />
              </div>
              <button type="button" onClick={loadAll} className="px-3.5 py-1.5 rounded bg-dark-surface-container-lowest text-accent text-xs font-semibold">
                Apply
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-8 text-center text-sm">
                No orders found for selected filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {orders.map((o) => (
                  <article key={o.id} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex justify-between items-start border-b border-dark-surface-container-lowest/20 pb-2 mb-2">
                        <div>
                          <span className="font-mono font-bold text-light-primary-container">{o.id}</span>
                          <p className="text-xs opacity-80">{o.branch_name} · {o.order_mode} · {o.payment_method || 'UPI'}</p>
                          <p className="text-[11px] opacity-70">{o.created_at}</p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-dark-surface-container-lowest text-accent text-xs font-semibold">{o.status}</span>
                      </div>
                      <ul className="text-xs flex flex-col gap-1">
                        {o.items.map((it) => (
                          <li key={it.id} className="flex justify-between">
                            <span>{it.qty} × {it.name}</span>
                            <span className="font-mono">₹{it.price * it.qty}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t-2 border-dark-surface-container-lowest">
                      <span className="font-mono font-bold text-light-primary-container">₹{o.total}</span>
                      <div className="flex flex-wrap gap-1">
                        {['Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={o.status === st}
                            onClick={() => updateOrderStatus(o.id, st)}
                            className="px-2 py-1 rounded bg-dark-surface-container-lowest text-accent text-[11px] font-semibold disabled:opacity-40"
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. MENU MANAGEMENT (OWNER) / MENU AVAILABILITY (MANAGER) */}
        {screen === 'menu' && (
          <div className="flex flex-col gap-gutter-md">
            {isOwner && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const url = editingDishId ? `/api/admin/menu/${editingDishId}` : '/api/admin/menu';
                  const res = await fetch(url, {
                    method: editingDishId ? 'PUT' : 'POST',
                    headers: staffHeaders(),
                    body: JSON.stringify({ ...dishForm, price: Number(dishForm.price) }),
                  });
                  const d = await res.json();
                  if (d.ok) {
                    showToast(editingDishId ? 'Dish updated' : 'Dish added');
                    setEditingDishId(null);
                    setDishForm({ name: '', category: CATEGORIES[0], price: '299', veg: false, spice: 'Spicy', popular: false, soldOut: false, image: IMAGE_OPTIONS[0], desc: '' });
                    await refreshMenu();
                  }
                }}
                className="rounded-md bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
              >
                <input required placeholder="Dish Name" value={dishForm.name} onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
                <select value={dishForm.category} onChange={(e) => setDishForm({ ...dishForm, category: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input required type="number" min={1} placeholder="Price" value={dishForm.price} onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs font-mono" />
                <select value={dishForm.spice} onChange={(e) => setDishForm({ ...dishForm, spice: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs">
                  {SPICE_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={dishForm.image} onChange={(e) => setDishForm({ ...dishForm, image: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs">
                  {IMAGE_OPTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
                <div className="flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-1"><input type="checkbox" checked={dishForm.veg} onChange={(e) => setDishForm({ ...dishForm, veg: e.target.checked })} />Veg</label>
                  <label className="flex items-center gap-1"><input type="checkbox" checked={dishForm.soldOut} onChange={(e) => setDishForm({ ...dishForm, soldOut: e.target.checked })} />Sold Out</label>
                </div>
                <input placeholder="Description" value={dishForm.desc} onChange={(e) => setDishForm({ ...dishForm, desc: e.target.value })} className="md:col-span-2 px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
                <button type="submit" className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-xs font-semibold">
                  {editingDishId ? 'Update Dish' : 'Add Dish'}
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {menu.map((item) => (
                <div key={item.id} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={item.image} alt={item.name} className="w-12 h-12 rounded object-cover border border-dark-surface-container-lowest shrink-0" />
                    <div className="min-w-0">
                      <p className="font-title text-sm font-semibold truncate">{item.name}</p>
                      <p className="text-xs font-mono text-light-primary-container">₹{item.price} · {item.soldOut ? 'SOLD OUT' : 'Available'}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSoldOut(item)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold ${item.soldOut ? 'bg-veg text-on-veg' : 'bg-warning text-on-warning'}`}
                    >
                      {item.soldOut ? 'Mark Available' : 'Mark Sold Out'}
                    </button>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDishId(item.id);
                            setDishForm({ name: item.name, category: item.category, price: String(item.price), veg: item.veg, spice: item.spice, popular: item.popular, soldOut: !!item.soldOut, image: item.image, desc: item.desc });
                          }}
                          className="px-2 py-1 rounded bg-dark-surface-container-lowest text-accent text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/menu/${item.id}`, { method: 'DELETE', headers: staffHeaders() });
                            refreshMenu();
                          }}
                          className="px-2 py-1 rounded bg-light-primary text-light-on-primary text-xs"
                        >
                          Del
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. BRANCH MANAGEMENT (OWNER) */}
        {screen === 'branches' && isOwner && (
          <div className="flex flex-col gap-gutter-md">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const url = editingBranchId ? `/api/admin/branches/${editingBranchId}` : '/api/admin/branches';
                const res = await fetch(url, {
                  method: editingBranchId ? 'PUT' : 'POST',
                  headers: staffHeaders(),
                  body: JSON.stringify(branchForm),
                });
                const d = await res.json();
                if (d.ok) {
                  showToast(editingBranchId ? 'Branch updated' : 'Branch added');
                  setEditingBranchId(null);
                  setBranchForm({ name: '', address: '', phone: '', timings: '11:00 AM – 11:00 PM', active: true });
                  loadAll();
                }
              }}
              className="rounded-md bg-dark-surface-container-lowest text-accent p-4 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <input required placeholder="Outlet Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
              <input required placeholder="Phone" value={branchForm.phone} onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
              <input required placeholder="Address" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
              <input required placeholder="Timings" value={branchForm.timings} onChange={(e) => setBranchForm({ ...branchForm, timings: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
              <button type="submit" className="md:col-span-2 py-2 rounded bg-light-primary text-light-on-primary text-xs font-semibold">
                {editingBranchId ? 'Save Branch' : 'Add New Outlet'}
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {branches.map((b) => (
                <div key={b.id} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4 flex justify-between items-start">
                  <div className="text-xs">
                    <h3 className="font-headline text-lg font-semibold">{b.name}</h3>
                    <p>{b.address}</p>
                    <p className="font-mono mt-1">{b.phone} · {b.timings}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBranchId(b.id);
                      setBranchForm({ name: b.name, address: b.address, phone: b.phone, timings: b.timings, active: !!b.active });
                    }}
                    className="px-3 py-1 rounded bg-dark-surface-container-lowest text-accent text-xs font-semibold"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. STAFF MANAGEMENT (OWNER) / MY STAFF (MANAGER) */}
        {screen === 'staff' && (
          <div className="flex flex-col gap-gutter-md">
            {isOwner && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const url = editingStaffId ? `/api/admin/staff/${editingStaffId}` : '/api/admin/staff';
                  const res = await fetch(url, {
                    method: editingStaffId ? 'PUT' : 'POST',
                    headers: staffHeaders(),
                    body: JSON.stringify(staffForm),
                  });
                  const d = await res.json();
                  if (d.ok) {
                    showToast(editingStaffId ? 'Staff updated' : 'Staff login created');
                    setEditingStaffId(null);
                    setStaffForm({ username: '', password: '', full_name: '', role: 'branch_manager', branch_id: 'branch-vja', department: 'Management', active: true });
                    loadAll();
                  } else {
                    showToast(d.error || 'Error', true);
                  }
                }}
                className="rounded-md bg-dark-surface-container-lowest text-accent p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
              >
                <input required disabled={!!editingStaffId} placeholder="Username" value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
                {!editingStaffId && <input required placeholder="Password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />}
                <input required placeholder="Full Name" value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
                <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs">
                  <option value="super_admin">Owner / Super Admin</option>
                  <option value="branch_manager">Branch Manager</option>
                  <option value="kitchen_staff">Kitchen Staff</option>
                  <option value="counter_staff">Counter Staff</option>
                  <option value="delivery_coordinator">Delivery Coordinator</option>
                </select>
                <select value={staffForm.branch_id} onChange={(e) => setStaffForm({ ...staffForm, branch_id: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs">
                  <option value="">All Branches</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <button type="submit" className="py-2 rounded bg-light-primary text-light-on-primary text-xs font-semibold">
                  {editingStaffId ? 'Update Staff' : 'Create Staff Login'}
                </button>
              </form>
            )}

            <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-dark-surface-container-lowest text-accent">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Username</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Status</th>
                    {isOwner && <th className="p-3">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((s) => (
                    <tr key={s.id} className="border-t border-dark-surface-container-lowest/15">
                      <td className="p-3 font-semibold">{s.full_name}</td>
                      <td className="p-3 font-mono">{s.username}</td>
                      <td className="p-3">{s.role}</td>
                      <td className="p-3">{s.department}</td>
                      <td className="p-3">{s.active ? 'Active' : 'Disabled'}</td>
                      {isOwner && (
                        <td className="p-3 flex gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/staff/${s.id}`, {
                                method: 'PUT',
                                headers: staffHeaders(),
                                body: JSON.stringify({ ...s, active: !s.active }),
                              });
                              loadAll();
                            }}
                            className="px-2 py-1 rounded bg-dark-surface-container-lowest text-accent"
                          >
                            {s.active ? 'Disable' : 'Enable'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. OFFERS & COMBOS (OWNER) */}
        {screen === 'offers' && isOwner && (
          <div className="flex flex-col gap-gutter-md">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/offers', {
                  method: 'POST',
                  headers: staffHeaders(),
                  body: JSON.stringify({ ...offerForm, discount_pct: Number(offerForm.discount_pct), min_order: Number(offerForm.min_order) }),
                });
                const d = await res.json();
                if (d.ok) {
                  showToast('Offer created');
                  setOfferForm({ code: '', title: '', discount_pct: '10', min_order: '499', description: '' });
                  loadAll();
                }
              }}
              className="rounded-md bg-dark-surface-container-lowest text-accent p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <input required placeholder="Code (e.g. PULAV20)" value={offerForm.code} onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs font-mono" />
              <input required placeholder="Offer Title" value={offerForm.title} onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs md:col-span-2" />
              <input required type="number" placeholder="Discount %" value={offerForm.discount_pct} onChange={(e) => setOfferForm({ ...offerForm, discount_pct: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs font-mono" />
              <input type="number" placeholder="Min Order ₹" value={offerForm.min_order} onChange={(e) => setOfferForm({ ...offerForm, min_order: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs font-mono" />
              <input placeholder="Description" value={offerForm.description} onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })} className="px-3 py-2 rounded bg-dark-surface-container border border-dark-outline-variant text-xs md:col-span-2" />
              <button type="submit" className="py-2 rounded bg-light-primary text-light-on-primary text-xs font-semibold">Add Offer</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {offers.map((o) => (
                <div key={o.id} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4 flex justify-between items-center">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-dark-surface-container-lowest text-accent font-mono text-xs">{o.code}</span>
                    <p className="font-headline text-base font-semibold mt-1">{o.title}</p>
                    <p className="text-xs opacity-80">{o.discount_pct}% off · Min ₹{o.min_order}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/offers/${o.id}`, { method: 'DELETE', headers: staffHeaders() });
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded bg-light-primary text-light-on-primary text-xs"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. REPORTS */}
        {screen === 'reports' && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex gap-2">
              {(['today', 'week', 'all'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setReportPeriod(p)}
                  className={`px-3.5 py-1.5 rounded-full border-2 border-dark-surface-container-lowest font-label text-xs font-semibold capitalize ${
                    reportPeriod === p ? 'bg-dark-surface-container-lowest text-accent' : 'bg-light-surface-container-highest theme-card'
                  }`}
                >
                  {p === 'today' ? 'Today' : p === 'week' ? 'This Week' : 'All Time'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                <p className="text-xs font-semibold text-light-primary-container">Sales Revenue</p>
                <p className="font-mono text-2xl font-bold">₹{reports.sales.revenue.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                <p className="text-xs font-semibold text-light-primary-container">Orders Count</p>
                <p className="font-mono text-2xl font-bold">{reports.sales.orders}</p>
              </div>
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                <p className="text-xs font-semibold text-light-primary-container">GST Collected</p>
                <p className="font-mono text-2xl font-bold">₹{reports.sales.gst.toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                <h3 className="font-headline text-lg font-semibold mb-2">Item-wise</h3>
                <ul className="text-xs flex flex-col gap-1.5">
                  {reports.itemWise.slice(0, 6).map((i) => (
                    <li key={i.name} className="flex justify-between"><span>{i.name}</span><span className="font-mono">₹{i.revenue}</span></li>
                  ))}
                </ul>
              </div>
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                <h3 className="font-headline text-lg font-semibold mb-2">Branch-wise</h3>
                <ul className="text-xs flex flex-col gap-1.5">
                  {reports.branchWise.map((b) => (
                    <li key={b.branch} className="flex justify-between"><span>{b.branch}</span><span className="font-mono">₹{b.revenue}</span></li>
                  ))}
                </ul>
              </div>
              <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                <h3 className="font-headline text-lg font-semibold mb-2">Payment-wise</h3>
                <ul className="text-xs flex flex-col gap-1.5">
                  {reports.paymentWise.map((pm) => (
                    <li key={pm.method} className="flex justify-between"><span>{pm.method}</span><span className="font-mono">{pm.orders} · ₹{pm.revenue}</span></li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* 8. SETTINGS (OWNER) */}
        {screen === 'settings' && isOwner && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: staffHeaders(),
                body: JSON.stringify(settings),
              });
              const d = await res.json();
              if (d.ok) showToast('Settings saved');
            }}
            className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Tax / GST (%)</label>
              <input value={settings.tax_pct || ''} onChange={(e) => setSettings({ ...settings, tax_pct: e.target.value })} className="w-full px-3 py-2 rounded border-2 border-dark-surface-container-lowest bg-accent/40 font-mono text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Delivery Charge (₹)</label>
              <input value={settings.delivery_fee || ''} onChange={(e) => setSettings({ ...settings, delivery_fee: e.target.value })} className="w-full px-3 py-2 rounded border-2 border-dark-surface-container-lowest bg-accent/40 font-mono text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Free Delivery Above (₹)</label>
              <input value={settings.free_delivery_above || ''} onChange={(e) => setSettings({ ...settings, free_delivery_above: e.target.value })} className="w-full px-3 py-2 rounded border-2 border-dark-surface-container-lowest bg-accent/40 font-mono text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">FSSAI License Number</label>
              <input value={settings.fssai_number || ''} onChange={(e) => setSettings({ ...settings, fssai_number: e.target.value })} className="w-full px-3 py-2 rounded border-2 border-dark-surface-container-lowest bg-accent/40 font-mono text-sm" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={settings.sms_notifications === 'true'} onChange={(e) => setSettings({ ...settings, sms_notifications: String(e.target.checked) })} />
              <span>Enable SMS Order Notifications</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={settings.whatsapp_alerts === 'true'} onChange={(e) => setSettings({ ...settings, whatsapp_alerts: String(e.target.checked) })} />
              <span>Enable WhatsApp Kitchen Alerts</span>
            </label>
            <button type="submit" className="md:col-span-2 py-2.5 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest font-label text-sm font-semibold">
              Save Store Settings
            </button>
          </form>
        )}

        {/* 9. ACTIVITY LOG (OWNER) */}
        {screen === 'activity' && isOwner && (
          <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-dark-surface-container-lowest text-accent">
                <tr>
                  <th className="p-3">Time</th>
                  <th className="p-3">Actor</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-t border-dark-surface-container-lowest/15">
                    <td className="p-3 font-mono">{l.created_at}</td>
                    <td className="p-3 font-semibold">{l.actor}</td>
                    <td className="p-3">{l.role}</td>
                    <td className="p-3">{l.action}</td>
                    <td className="p-3">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 10. CUSTOMER FEEDBACK (BRANCH MANAGER) */}
        {screen === 'feedback' && isManager && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {feedback.map((fb) => (
              <div key={fb.id} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-sm">{fb.customer_name}</span>
                  <span className="font-mono text-xs text-light-primary-container">{'★'.repeat(fb.rating)}</span>
                </div>
                <p className="text-xs">{fb.comment}</p>
                <p className="font-mono text-[11px] opacity-70 mt-2">{fb.created_at}</p>
              </div>
            ))}
          </div>
        )}

        {/* D1. COUNTER STAFF: CREATE NEW ORDER (WALK-IN / PHONE) */}
        {screen === 'new_order' && isCounter && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {menu.filter((m) => !m.soldOut).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPosItems((prev) => {
                      const ex = prev.find((p) => p.id === item.id);
                      if (ex) return prev.map((p) => (p.id === item.id ? { ...p, qty: p.qty + 1 } : p));
                      return [...prev, { id: item.id, name: item.name, price: item.price, qty: 1 }];
                    });
                  }}
                  className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-3 text-left flex justify-between items-center hover:bg-accent"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-title text-xs font-semibold truncate">{item.name}</p>
                    <p className="font-mono text-xs text-light-primary-container">₹{item.price}</p>
                  </div>
                  <span className="px-2 py-1 rounded bg-dark-surface-container-lowest text-accent font-mono text-xs">+ Add</span>
                </button>
              ))}
            </div>

            <div className="lg:col-span-5 rounded-md bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest p-4 flex flex-col gap-3">
              <div className="flex justify-between items-center border-b border-dark-outline-variant pb-2">
                <h2 className="font-headline text-lg font-semibold">Counter POS Order</h2>
                <div className="flex gap-1">
                  {(['Walk-in', 'Phone'] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setPosSource(src)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold ${posSource === src ? 'bg-accent text-dark-surface-container-lowest' : 'bg-dark-surface-container text-accent'}`}
                    >
                      {src}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Customer Name" value={posCustName} onChange={(e) => setPosCustName(e.target.value)} className="px-2.5 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
                <input placeholder="Phone (optional)" value={posCustPhone} onChange={(e) => setPosCustPhone(e.target.value)} className="px-2.5 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-xs font-mono" />
                <select value={posMode} onChange={(e) => setPosMode(e.target.value as 'Dine-in' | 'Delivery')} className="px-2.5 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-xs">
                  <option value="Dine-in">Dine-in</option>
                  <option value="Delivery">Delivery</option>
                </select>
                <select value={posPaymentMethod} onChange={(e) => setPosPaymentMethod(e.target.value as 'Cash' | 'UPI' | 'Card')} className="px-2.5 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-xs">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <input placeholder={posMode === 'Delivery' ? 'Delivery Address' : 'Table Number'} value={posLocation} onChange={(e) => setPosLocation(e.target.value)} className="px-2.5 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />
              <input placeholder="Kitchen Note (optional)" value={posNote} onChange={(e) => setPosNote(e.target.value)} className="px-2.5 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-xs" />

              {posItems.length === 0 ? (
                <p className="text-xs text-center py-4 opacity-75">Tap dishes on the left to add to bill.</p>
              ) : (
                <ul className="flex flex-col gap-1.5 max-h-48 overflow-y-auto text-xs border-t border-dark-outline-variant pt-2">
                  {posItems.map((pi) => (
                    <li key={pi.id} className="flex justify-between items-center">
                      <span className="truncate pr-2">{pi.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => setPosItems((prev) => prev.map((x) => x.id === pi.id ? { ...x, qty: x.qty - 1 } : x).filter((x) => x.qty > 0))} className="px-1.5 rounded border border-accent/40">-</button>
                        <span className="font-mono">{pi.qty}</span>
                        <button type="button" onClick={() => setPosItems((prev) => prev.map((x) => x.id === pi.id ? { ...x, qty: x.qty + 1 } : x))} className="px-1.5 rounded border border-accent/40">+</button>
                        <span className="font-mono w-12 text-right">₹{pi.price * pi.qty}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                disabled={posItems.length === 0}
                onClick={async () => {
                  const res = await fetch('/api/orders', {
                    method: 'POST',
                    headers: staffHeaders(),
                    body: JSON.stringify({
                      items: posItems.map((p) => ({ id: p.id, qty: p.qty })),
                      orderMode: posMode,
                      orderSource: posSource,
                      customerName: posCustName || `${posSource} Guest`,
                      customerPhone: posCustPhone,
                      addressOrTable: posLocation,
                      note: posNote,
                      branchId: staffUser.branch_id || 'branch-vja',
                      paymentMethod: posPaymentMethod,
                      paymentStatus: 'Paid',
                    }),
                  });
                  const d = await res.json();
                  if (d.ok) {
                    showToast(`Created ${posSource} order ${d.order.id}`);
                    setPosItems([]);
                    setPosCustName('');
                    setPosCustPhone('');
                    setPosLocation('');
                    setPosNote('');
                    loadAll();
                    setPrintDoc({ type: 'kot', order: d.order });
                  }
                }}
                className="w-full py-2.5 rounded bg-light-primary text-light-on-primary border-2 border-accent font-label text-xs font-semibold disabled:opacity-40"
              >
                Create Order &amp; Print KOT (₹{posItems.reduce((s, p) => s + p.price * p.qty, 0)})
              </button>
            </div>
          </div>
        )}

        {/* D2. COUNTER STAFF: INCOMING ONLINE ORDERS + PRINT KOT/BILL + PAYMENT */}
        {screen === 'incoming' && isCounter && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {orders.map((o) => (
              <article key={o.id} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex justify-between items-start border-b border-dark-surface-container-lowest/20 pb-2 mb-2">
                    <div>
                      <span className="font-mono font-bold text-light-primary-container">{o.id}</span>
                      <p className="text-xs opacity-80">{o.order_source || 'Online'} · {o.order_mode} · {o.customer_name || 'Guest'}</p>
                      <p className="text-[11px] opacity-70">{o.created_at}</p>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-full bg-dark-surface-container-lowest text-accent text-[11px] font-semibold block">{o.status}</span>
                      <span className={`text-[11px] font-mono font-bold ${o.payment_status === 'Paid' ? 'text-veg' : 'text-light-primary-container'}`}>
                        {o.payment_status || 'Pending'} ({o.payment_method || 'UPI'})
                      </span>
                    </div>
                  </div>
                  <ul className="text-xs flex flex-col gap-1">
                    {o.items.map((it) => (
                      <li key={it.id} className="flex justify-between">
                        <span>{it.qty} × {it.name}</span>
                        <span className="font-mono">₹{it.price * it.qty}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t-2 border-dark-surface-container-lowest">
                  <span className="font-mono font-bold text-light-primary-container">₹{o.total}</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => setPrintDoc({ type: 'kot', order: o })} className="px-2.5 py-1 rounded bg-dark-surface-container-lowest text-accent text-xs font-semibold">
                      Print KOT
                    </button>
                    <button type="button" onClick={() => setPrintDoc({ type: 'bill', order: o })} className="px-2.5 py-1 rounded border border-dark-surface-container-lowest text-xs font-semibold">
                      Print Bill
                    </button>
                    {o.payment_status !== 'Paid' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/orders/${o.id}/payment`, {
                            method: 'PATCH',
                            headers: staffHeaders(),
                            body: JSON.stringify({ paymentStatus: 'Paid' }),
                          });
                          const d = await res.json();
                          if (d.ok) {
                            showToast(`Payment received for ${o.id}`);
                            loadAll();
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-veg text-on-veg text-xs font-semibold"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* E1. DELIVERY COORDINATOR: READY FOR DELIVERY + ASSIGN RIDER + UPDATE STATUS */}
        {screen === 'ready_delivery' && isDelivery && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {orders.filter((o) => o.order_mode === 'Delivery' && !['Delivered', 'Cancelled'].includes(o.status)).length === 0 ? (
              <div className="md:col-span-2 rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-8 text-center text-sm">
                No active delivery orders right now.
              </div>
            ) : (
              orders
                .filter((o) => o.order_mode === 'Delivery' && !['Delivered', 'Cancelled'].includes(o.status))
                .map((o) => {
                  const rider = riderInputs[o.id] || { name: o.delivery_boy_name || 'Venkat Rao', phone: o.delivery_boy_phone || '9848011223' };
                  return (
                    <article key={o.id} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex justify-between items-start border-b border-dark-surface-container-lowest/20 pb-2 mb-2">
                          <div>
                            <span className="font-mono font-bold text-light-primary-container">{o.id}</span>
                            <p className="text-xs font-semibold">{o.customer_name || 'Guest'} {o.user_phone ? `(${o.user_phone})` : ''}</p>
                            <p className="text-xs opacity-80">{o.address_or_table || 'No address provided'}</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-dark-surface-container-lowest text-accent text-xs font-semibold">{o.status}</span>
                        </div>
                        {o.delivery_boy_name && (
                          <p className="text-xs font-mono text-veg font-semibold mb-2">
                            Assigned Rider: {o.delivery_boy_name} ({o.delivery_boy_phone})
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <input
                            placeholder="Delivery Boy Name"
                            value={rider.name}
                            onChange={(e) => setRiderInputs({ ...riderInputs, [o.id]: { ...rider, name: e.target.value } })}
                            className="px-2.5 py-1.5 rounded border border-dark-surface-container-lowest bg-accent/40 text-xs"
                          />
                          <input
                            placeholder="Rider Phone"
                            value={rider.phone}
                            onChange={(e) => setRiderInputs({ ...riderInputs, [o.id]: { ...rider, phone: e.target.value } })}
                            className="px-2.5 py-1.5 rounded border border-dark-surface-container-lowest bg-accent/40 text-xs font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t-2 border-dark-surface-container-lowest">
                        <span className="font-mono font-bold text-light-primary-container">₹{o.total} ({o.payment_method})</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(`/api/orders/${o.id}/assign-delivery`, {
                                method: 'PATCH',
                                headers: staffHeaders(),
                                body: JSON.stringify({ deliveryBoyName: rider.name, deliveryBoyPhone: rider.phone }),
                              });
                              const d = await res.json();
                              if (d.ok) {
                                showToast(`Assigned ${rider.name} to ${o.id}`);
                                loadAll();
                              }
                            }}
                            className="px-2.5 py-1 rounded bg-dark-surface-container-lowest text-accent text-xs font-semibold"
                          >
                            Assign &amp; Dispatch
                          </button>
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(o.id, 'Delivered')}
                            className="px-2.5 py-1 rounded bg-veg text-on-veg text-xs font-semibold"
                          >
                            Mark Delivered
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
            )}
          </div>
        )}

        {/* E2. DELIVERY COORDINATOR: DELIVERY HISTORY */}
        {screen === 'delivery_history' && isDelivery && (
          <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-dark-surface-container-lowest text-accent">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Address</th>
                  <th className="p-3">Rider</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {orders.filter((o) => o.order_mode === 'Delivery' && ['Delivered', 'Cancelled'].includes(o.status)).map((o) => (
                  <tr key={o.id} className="border-t border-dark-surface-container-lowest/15">
                    <td className="p-3 font-mono font-bold">{o.id}</td>
                    <td className="p-3">{o.address_or_table || '—'}</td>
                    <td className="p-3">{o.delivery_boy_name || '—'}</td>
                    <td className="p-3 font-mono">₹{o.total}</td>
                    <td className="p-3 font-semibold">{o.status}</td>
                    <td className="p-3 font-mono">{o.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PRINTABLE KOT / CUSTOMER BILL MODAL */}
      {printDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface-container-lowest/80 p-4">
          <div className="max-w-sm w-full rounded-md bg-white text-black border-2 border-black p-5 flex flex-col gap-3 font-mono text-xs">
            <div className="text-center border-b border-dashed border-black pb-2">
              <p className="font-bold text-base">CHITTI NAIDU PULAV</p>
              <p>{printDoc.type === 'kot' ? '*** KITCHEN ORDER TICKET ***' : '*** CUSTOMER TAX INVOICE ***'}</p>
              <p>{printDoc.order.id} · {printDoc.order.created_at}</p>
              <p>{printDoc.order.order_source || 'Online'} · {printDoc.order.order_mode}</p>
            </div>
            <div className="border-b border-dashed border-black pb-2">
              {printDoc.order.items.map((it) => (
                <div key={it.id} className="flex justify-between py-0.5">
                  <span>{it.qty} x {it.name}</span>
                  {printDoc.type === 'bill' && <span>₹{it.price * it.qty}</span>}
                </div>
              ))}
            </div>
            {printDoc.order.note && <p>NOTE: {printDoc.order.note}</p>}
            {printDoc.type === 'bill' && (
              <div className="border-b border-dashed border-black pb-2 flex flex-col gap-0.5">
                <div className="flex justify-between"><span>Subtotal</span><span>₹{printDoc.order.subtotal}</span></div>
                <div className="flex justify-between"><span>GST (5%)</span><span>₹{printDoc.order.gst}</span></div>
                <div className="flex justify-between"><span>Delivery/Pkg</span><span>₹{printDoc.order.fee}</span></div>
                <div className="flex justify-between font-bold text-sm pt-1"><span>TOTAL</span><span>₹{printDoc.order.total}</span></div>
                <p className="pt-1">Payment: {printDoc.order.payment_status || 'Pending'} ({printDoc.order.payment_method || 'UPI'})</p>
              </div>
            )}
            <div className="flex gap-2 justify-end pt-2 print:hidden">
              <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded bg-black text-white font-semibold">Print</button>
              <button type="button" onClick={() => setPrintDoc(null)} className="px-3 py-1.5 rounded border border-black font-semibold">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </main>
    </div>
  );
};
