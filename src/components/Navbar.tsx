import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, LogOut, Menu, Package, Search, ShoppingBag, User, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const { user, firstName, signOut } = useAuth();
  const { cartCount, wishlistIds, showToast, categories, categoriesLoading } = useStore();
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
        setCollectionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await signOut();
    showToast('Signed out');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-zinc-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Left: ZYARO Logo (clicks to Home, no separate Home link) */}
        <Link to="/" aria-label="ZYARO Home" className="shrink-0">
          <BrandLogo size="md" showWordmark />
        </Link>

        {/* Center: NEW DROPS | MEN | WOMEN | COLLECTIONS | SALE */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A]"
        >
          <Link
            to="/new-drops"
            className="hover:underline underline-offset-8 decoration-2 whitespace-nowrap shrink-0 py-2"
          >
            New Drops
          </Link>
          <Link
            to="/men"
            className="hover:underline underline-offset-8 decoration-2 whitespace-nowrap shrink-0 py-2"
          >
            Men
          </Link>
          <Link
            to="/women"
            className="hover:underline underline-offset-8 decoration-2 whitespace-nowrap shrink-0 py-2"
          >
            Women
          </Link>
          <div
            className="relative"
            onMouseEnter={() => setCollectionsOpen(true)}
            onMouseLeave={() => setCollectionsOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCollectionsOpen((o) => !o)}
              aria-expanded={collectionsOpen}
              className="inline-flex items-center gap-1 hover:underline underline-offset-8 decoration-2 whitespace-nowrap shrink-0 py-2 cursor-pointer uppercase"
            >
              Collections
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {collectionsOpen && (
              <div className="absolute left-0 top-full pt-1 w-56 z-50">
                <div className="bg-white border border-zinc-200 shadow-xl py-2">
                  <Link
                    to="/shop"
                    onClick={() => setCollectionsOpen(false)}
                    className="block px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] hover:bg-zinc-100"
                  >
                    Shop All
                  </Link>
                  <div className="my-1 border-t border-zinc-100" />
                  {categoriesLoading ? (
                    <div className="px-4 py-2 space-y-2.5">
                      {Array.from({ length: 4 }).map((_, idx) => (
                        <div key={idx} className="h-3 w-28 bg-zinc-200 animate-pulse" />
                      ))}
                    </div>
                  ) : (
                    categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/category/${cat.slug}`}
                        onClick={() => setCollectionsOpen(false)}
                        className="block px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-zinc-700 hover:bg-zinc-100 hover:text-[#0A0A0A]"
                      >
                        {cat.name}
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          <Link
            to="/sale"
            className="text-[#DC2626] hover:underline underline-offset-8 decoration-2 whitespace-nowrap shrink-0 py-2 font-bold"
          >
            Sale
          </Link>
        </nav>

        {/* Right: Search | Wishlist | Cart | Account */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search catalog"
            className="h-10 w-10 flex items-center justify-center text-[#0A0A0A] hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <Link
            to="/wishlist"
            aria-label={`Wishlist (${wishlistIds.length} items)`}
            className="relative h-10 w-10 flex items-center justify-center text-[#0A0A0A] hover:bg-zinc-100 transition-colors"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1.5 right-1.5 h-4 min-w-4 px-1 bg-[#0A0A0A] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label={`Shopping bag (${cartCount} items)`}
            className="relative h-10 w-10 flex items-center justify-center text-[#0A0A0A] hover:bg-zinc-100 transition-colors"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-4 min-w-4 px-1 bg-[#0A0A0A] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div ref={accountMenuRef} className="relative hidden sm:block shrink-0">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="h-10 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] hover:bg-zinc-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <User className="h-[18px] w-[18px]" />
                <span>{firstName}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full pt-1 w-48 z-50"
                >
                  <div className="bg-white border border-zinc-200 shadow-xl py-1.5">
                    <Link
                      to="/account"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] hover:bg-zinc-100"
                    >
                      <User className="h-3.5 w-3.5" />
                      My Account
                    </Link>
                    <Link
                      to="/orders"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] hover:bg-zinc-100"
                    >
                      <Package className="h-3.5 w-3.5" />
                      My Orders
                    </Link>
                    <div className="my-1 border-t border-zinc-100" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-600 hover:bg-zinc-100 hover:text-[#DC2626] cursor-pointer text-left"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/signin"
              aria-label="Sign In"
              className="h-10 w-10 hidden sm:flex items-center justify-center text-[#0A0A0A] hover:bg-zinc-100 transition-colors shrink-0"
            >
              <User className="h-[18px] w-[18px]" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open menu"
            className="md:hidden h-10 w-10 flex items-center justify-center text-[#0A0A0A] hover:bg-zinc-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-zinc-200 bg-white">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3 flex items-center gap-3"
          >
            <Search className="h-4 w-4 text-zinc-400 shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ZYARO tees, pants, shorts, bags, compression..."
              className="w-full text-sm text-[#0A0A0A] placeholder:text-zinc-400 focus:outline-none bg-transparent"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#0A0A0A] text-white text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-2 text-zinc-500 hover:text-[#0A0A0A] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-5 space-y-4">
          <div className="flex flex-col space-y-3 text-sm font-semibold uppercase tracking-[0.14em]">
            <Link to="/new-drops" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
              New Drops
            </Link>
            <Link to="/men" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
              Men
            </Link>
            <Link to="/women" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
              Women
            </Link>
            <Link
              to="/sale"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-[#DC2626] font-bold"
            >
              Sale
            </Link>
          </div>
          <div className="border-t border-zinc-100 pt-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400 mb-2">
              Collections
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-medium uppercase tracking-[0.12em]">
              {categoriesLoading
                ? Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="h-4 w-24 bg-zinc-200 animate-pulse my-1.5" />
                  ))
                : categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      to={`/category/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-1.5 text-zinc-700"
                    >
                      {cat.name}
                    </Link>
                  ))}
            </div>
          </div>
          <div className="border-t border-zinc-100 pt-3 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em]">
            {user ? (
              <div className="flex flex-wrap items-center gap-4">
                <Link to="/account" onClick={() => setMobileMenuOpen(false)}>
                  {firstName} · My Account
                </Link>
                <Link to="/orders" onClick={() => setMobileMenuOpen(false)}>
                  My Orders
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-zinc-500 hover:text-[#DC2626] uppercase cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link to="/signin" onClick={() => setMobileMenuOpen(false)}>
                  Sign In
                </Link>
                <Link to="/signup" onClick={() => setMobileMenuOpen(false)} className="text-zinc-500">
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
