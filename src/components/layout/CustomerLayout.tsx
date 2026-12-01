import { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Disc3,
  Library,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useCart } from '@/hooks/useCart';
import { usePlayerStore } from '@/stores/playerStore';
import { AudioPreviewPlayer } from '@/components/music/AudioPreviewPlayer';
import { Button } from '@/components/ui/button';

export function CustomerLayout() {
  const { user, profile, signOut } = useAuthStore();
  const { cart } = useCart();
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/catalog');
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const isActivePath = (path: string) => location.pathname === path;

  return (
    <div className={`flex min-h-screen flex-col bg-[#09090b] ${currentTrack ? 'pb-24' : ''}`}>
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600 text-white">
                <Disc3 className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-zinc-100">
                Music<span className="text-purple-400">Vault</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
              <Link
                to="/catalog"
                className={`rounded-md px-3 py-2 transition-colors ${
                  isActivePath('/catalog')
                    ? 'bg-zinc-900 text-purple-400'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Catalog
              </Link>
              {user && (
                <>
                  <Link
                    to="/library"
                    className={`rounded-md px-3 py-2 transition-colors ${
                      isActivePath('/library')
                        ? 'bg-zinc-900 text-purple-400'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    Library
                  </Link>
                  <Link
                    to="/orders"
                    className={`rounded-md px-3 py-2 transition-colors ${
                      isActivePath('/orders')
                        ? 'bg-zinc-900 text-purple-400'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    Orders
                  </Link>
                </>
              )}
              <Link
                to="/about"
                className={`rounded-md px-3 py-2 transition-colors ${
                  isActivePath('/about')
                    ? 'bg-zinc-900 text-purple-400'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                About
              </Link>
            </nav>
          </div>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, artists, or albums..."
              className="h-9 w-full rounded-full border border-zinc-800 bg-zinc-950 pl-9 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </form>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {profile?.role === 'ADMIN' && (
              <Link to="/admin">
                <Button variant="outline" size="sm" className="hidden sm:inline-flex border-purple-500/40 text-purple-300">
                  <ShieldCheck className="h-4 w-4" />
                  Admin Panel
                </Button>
              </Link>
            )}

            <Link
              to="/cart"
              className="relative flex h-9 items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
              aria-label="Shopping Cart"
            >
              <ShoppingCart className="h-4 w-4 text-purple-400" />
              <span className="hidden sm:inline">Cart</span>
              {cart.item_count > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-purple-600 px-1.5 text-[11px] font-bold text-white">
                  {cart.item_count}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex h-9 items-center gap-2 rounded-md px-3 text-sm text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100"
                >
                  <User className="h-4 w-4" />
                  <span className="max-w-[120px] truncate">
                    {profile?.full_name || profile?.username || 'Profile'}
                  </span>
                </Link>
                <Button variant="ghost" size="icon" onClick={handleSignOut} title="Logout">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Register</Button>
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden rounded-md p-2 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-4 md:hidden space-y-3">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search songs, artists, albums..."
                className="h-10 w-full rounded-md border border-zinc-800 bg-zinc-900 pl-9 pr-4 text-sm text-zinc-100"
              />
            </form>
            <div className="flex flex-col gap-1">
              <Link to="/catalog" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900">
                Catalog
              </Link>
              {user && (
                <>
                  <Link to="/library" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900">
                    <Library className="h-4 w-4" /> Purchased Library
                  </Link>
                  <Link to="/orders" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900">
                    <Package className="h-4 w-4" /> Orders
                  </Link>
                  <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900">
                    <User className="h-4 w-4" /> Profile
                  </Link>
                  {profile?.role === 'ADMIN' && (
                    <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-purple-400 hover:bg-zinc-900">
                      <ShieldCheck className="h-4 w-4" /> Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-400 hover:bg-zinc-900"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </>
              )}
              {!user && (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                    <Button variant="outline" className="w-full">Login</Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                    <Button className="w-full">Register</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Disabled account warning banner */}
      {profile?.account_status === 'DISABLED' && (
        <div className="border-b border-red-900/50 bg-red-950/60 px-4 py-2.5 text-center text-sm text-red-200">
          Your customer account is currently <strong>DISABLED</strong>. Protected operations (cart, checkout, downloads, profile updates) are restricted.
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 bg-zinc-950/70 mt-16">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-8 sm:px-6 text-sm text-zinc-500">
          <div className="flex items-center gap-2">
            <Disc3 className="h-4 w-4 text-purple-400" />
            <span className="font-semibold text-zinc-300">MusicVault</span>
            <span>— Online Music Store Management System (OMSMS)</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/catalog" className="hover:text-zinc-300">Browse</Link>
            <Link to="/about" className="hover:text-zinc-300">About</Link>
            <Link to="/login" className="hover:text-zinc-300">Sign In</Link>
          </div>
        </div>
      </footer>

      <AudioPreviewPlayer />
    </div>
  );
}
