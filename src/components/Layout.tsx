import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, cartCount, theme, toggleTheme } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  React.useEffect(() => {
    document.title = 'Chitti Naidu Pulav — Authentic Andhra Kitchen';
  }, []);

  const handleOrderClick = (e: React.MouseEvent, target = '/menu') => {
    e.preventDefault();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(target)}`);
    } else {
      navigate(target);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative z-10 bg-transparent text-dark-surface-container-lowest font-body antialiased">
      <header className="sticky top-0 z-30 bg-accent theme-header border-b-2 border-dark-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <Link to="/" className="flex items-center gap-gutter-md">
            <img
              src="images/logo.png"
              alt="Chitti Naidu Pulav logo"
              className="w-12 h-12 rounded-full object-cover shrink-0 border-2 border-dark-surface-container-lowest"
            />
            <div>
              <span className="font-display text-[22px] leading-[28px] font-semibold text-dark-surface-container-lowest block">
                Chitti Naidu Pulav
              </span>
              <div className="flex items-center gap-gutter-sm text-dark-surface-container-lowest">
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-light-primary-container tabular-nums">
                  <span className="material-symbols-outlined text-sm text-light-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                    star
                  </span>
                  3.6
                </span>
                <span className="font-body text-xs text-dark-surface-container-lowest">
                  (103 reviews) · Authentic Andhra Kitchen
                </span>
              </div>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-gutter-lg">
            <Link
              to="/"
              className={`font-label text-sm font-semibold pb-1 transition-colors ${
                location.pathname === '/'
                  ? 'text-light-primary-container border-b-2 border-light-primary-container'
                  : 'text-dark-surface-container-lowest hover:text-light-primary-container'
              }`}
            >
              Overview
            </Link>
            <a
              href="/menu"
              onClick={(e) => handleOrderClick(e, '/menu')}
              className={`font-label text-sm font-semibold pb-1 transition-colors ${
                location.pathname === '/menu' && !location.search.includes('tab=history')
                  ? 'text-light-primary-container border-b-2 border-light-primary-container'
                  : 'text-dark-surface-container-lowest hover:text-light-primary-container'
              }`}
            >
              Menu &amp; Cart
            </a>
            <a
              href="/menu?tab=history"
              onClick={(e) => handleOrderClick(e, '/menu?tab=history')}
              className={`font-label text-sm font-semibold pb-1 transition-colors ${
                location.pathname === '/menu' && location.search.includes('tab=history')
                  ? 'text-light-primary-container border-b-2 border-light-primary-container'
                  : 'text-dark-surface-container-lowest hover:text-light-primary-container'
              }`}
            >
              Order History
            </a>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
              className="inline-flex items-center justify-center px-3 py-2 rounded bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest hover:bg-dark-surface font-label text-xs transition-colors"
            >
              <span className="material-symbols-outlined text-base">
                {theme === 'light' ? 'dark_mode' : 'light_mode'}
              </span>
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest text-dark-surface-container-lowest hover:bg-dark-surface-container-lowest hover:text-accent font-label text-xs font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-base">
                {user ? 'verified_user' : 'person'}
              </span>
              <span>{user ? user.name || user.phone : 'Sign In'}</span>
            </Link>
            <a
              href="/menu"
              onClick={(e) => handleOrderClick(e, '/menu')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest hover:bg-light-primary-container font-label text-xs font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-base">shopping_bag</span>
              <span>Order Online</span>
              {cartCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-accent text-dark-surface-container-lowest font-mono text-xs tabular-nums">
                  {cartCount}
                </span>
              )}
            </a>
          </div>
        </div>
        {/* Mobile Navigation Strip */}
        <nav aria-label="Mobile navigation" className="flex lg:hidden items-center justify-around border-t-2 border-dark-surface-container-lowest/20 px-page-margin py-2 text-xs font-label font-semibold">
          <Link to="/" className={location.pathname === '/' ? 'text-light-primary-container underline' : 'text-dark-surface-container-lowest'}>
            Overview
          </Link>
          <a href="/menu" onClick={(e) => handleOrderClick(e, '/menu')} className={location.pathname === '/menu' && !location.search.includes('tab=history') ? 'text-light-primary-container underline' : 'text-dark-surface-container-lowest'}>
            Menu &amp; Cart
          </a>
          <a href="/menu?tab=history" onClick={(e) => handleOrderClick(e, '/menu?tab=history')} className={location.pathname === '/menu' && location.search.includes('tab=history') ? 'text-light-primary-container underline' : 'text-dark-surface-container-lowest'}>
            Order History
          </a>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-section">
        {children}
      </main>

      <footer className="border-t-2 border-dark-surface-container-lowest bg-dark-surface-container-lowest text-accent mt-gutter-xl">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <img
              src="images/logo.png"
              alt="Chitti Naidu Pulav logo"
              className="w-8 h-8 rounded-full object-cover border border-accent"
            />
            <span className="font-display text-base font-bold text-accent">
              Chitti Naidu Pulav · Authentic Andhra Kitchen
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md font-label text-xs font-semibold text-light-surface-container-high">
            <Link to="/" className="hover:text-accent">Main Overview</Link>
            <a href="/menu" onClick={(e) => handleOrderClick(e, '/menu')} className="hover:text-accent">Order Menu</a>
            <a href="/menu?tab=history" onClick={(e) => handleOrderClick(e, '/menu?tab=history')} className="hover:text-accent">Order History</a>
            <Link to="/login" className="hover:text-accent">OTP Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
