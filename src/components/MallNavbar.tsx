import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { STORE_LIST } from '../data/catalog';
import { useMall } from '../context/MallContext';

export const MallNavbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    cartCount,
    enterStore,
    returnToMall,
    setIsCartOpen,
    setIsSearchOpen,
    setIsProfileOpen,
  } = useMall();

  const [storesOpen, setStoresOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setStoresOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    setStoresOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isHome = location.pathname === '/';
  const isShop = location.pathname === '/shop';

  const handleHomeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isHome) return;
    returnToMall();
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-14 border-b border-white/10 bg-[#0b0b0e]/94">
      <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#/"
          onClick={handleHomeClick}
          className="flex items-center gap-2.5 text-[#f5f2eb] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af7a]/70 rounded"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-[#d4af7a] text-[#0b0b0e] font-display font-bold text-sm tracking-tight">
            M
          </span>
          <span className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] uppercase">
            MALLVERSE
          </span>
        </a>

        {/* Zone 2: Primary Single-Line Navigation */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300">
          <a
            href="#/"
            onClick={handleHomeClick}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#f5f2eb] ${
              isHome ? 'text-[#f5f2eb]' : 'text-zinc-300'
            }`}
          >
            Home
          </a>

          {/* Stores Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setStoresOpen((o) => !o)}
              aria-expanded={storesOpen}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-zinc-300 hover:text-[#f5f2eb] transition-colors cursor-pointer"
            >
              <span>Stores</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  storesOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {storesOpen && (
              <div className="absolute left-0 top-full mt-3 w-72 rounded-xl border border-[#d4af7a]/25 bg-[#0e0e13]/98 shadow-2xl p-2 z-50">
                {STORE_LIST.map((store) => (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => {
                      setStoresOpen(false);
                      enterStore(store.id);
                    }}
                    className="w-full text-left rounded-lg px-3.5 py-2.5 hover:bg-white/[0.07] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold tracking-[0.12em] text-[#f5f2eb] truncate">
                        {store.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {store.tagline}
                      </div>
                    </div>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: store.accentHex }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/shop"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#f5f2eb] ${
              isShop ? 'text-[#f5f2eb]' : 'text-zinc-300'
            }`}
          >
            Shop
          </Link>

          <button
            type="button"
            onClick={() => setIsProfileOpen(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-zinc-300 hover:text-[#f5f2eb] transition-colors cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-zinc-300 hover:text-[#f5f2eb] transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>
        </nav>

        {/* Zone 3: Primary Action (Cart) + Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search MALLVERSE"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/10 text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f5f2eb] text-[#0b0b0e] hover:bg-[#d4af7a] px-3.5 py-2 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Cart</span>
            <span className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded bg-[#0b0b0e] text-[#f5f2eb]">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/10 text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-white/10 bg-zinc-950/96 backdrop-blur-xl px-4 py-4 space-y-4">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (!isHome) returnToMall();
              }}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-white hover:bg-white/5 cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/shop');
              }}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-white/5 cursor-pointer"
            >
              Shop All Stores
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsProfileOpen(true);
              }}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-white/5 cursor-pointer"
            >
              Profile & Orders
            </button>
          </div>

          <div className="pt-3 border-t border-white/10">
            <div className="px-3 text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-400 mb-2">
              Stores
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {STORE_LIST.map((store) => (
                <button
                  key={store.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    enterStore(store.id);
                  }}
                  className="text-left px-3 py-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold tracking-wider text-white">
                      {store.name}
                    </div>
                    <div className="text-[11px] text-zinc-400">{store.tagline}</div>
                  </div>
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: store.accentHex }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
