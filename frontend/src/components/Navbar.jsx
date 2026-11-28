import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  MapPin,
  Search,
  ShoppingBag,
  User,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Store,
  ShieldCheck,
  Package,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useLocation } from '../context/LocationContext'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const { totalCount } = useCart()
  const { location, openLocationModal } = useLocation()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)

  const handleSearch = (e) => {
    e.preventDefault()
    const q = searchQuery.trim()
    navigate(q ? `/restaurants?search=${encodeURIComponent(q)}` : '/restaurants')
    setMobileOpen(false)
  }

  const handleLogout = () => {
    logout()
    setAccountOpen(false)
    setMobileOpen(false)
    navigate('/')
  }

  const navLinkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors ${
      isActive ? 'text-coral-600' : 'text-charcoal-700 hover:text-coral-600'
    }`

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-cream-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Location Selector */}
          <div className="flex items-center gap-4 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="h-9 w-9 rounded-xl bg-coral-500 text-white flex items-center justify-center font-display font-extrabold text-lg shadow-xs">
                C
              </div>
              <span className="font-display font-extrabold text-xl tracking-tight text-charcoal-900">
                Crave<span className="text-coral-500">Craft</span>
              </span>
            </Link>

            <button
              onClick={openLocationModal}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream-100 hover:bg-cream-200 border border-cream-200 text-xs font-medium text-charcoal-800 transition-colors max-w-[220px]"
              title="Change delivery location"
            >
              <MapPin className="h-3.5 w-3.5 text-coral-500 shrink-0" />
              <span className="truncate">{location}</span>
              <ChevronDown className="h-3.5 w-3.5 text-charcoal-500 shrink-0" />
            </button>
          </div>

          {/* Center: Search Bar */}
          <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="h-4 w-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search restaurants, dishes, or cuisines..."
                className="w-full rounded-full bg-cream-100 border border-cream-200 pl-10 pr-4 py-2 text-sm text-charcoal-900 placeholder:text-charcoal-500 focus:outline-none focus:bg-white focus:border-coral-400 focus:ring-2 focus:ring-coral-500/15 transition-all"
              />
            </div>
          </form>

          {/* Right: Nav Links + Cart + Account */}
          <div className="hidden md:flex items-center gap-5">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/restaurants" className={navLinkClass}>
              Restaurants
            </NavLink>

            {user?.role === 'customer' && (
              <NavLink to="/orders" className={navLinkClass}>
                My Orders
              </NavLink>
            )}

            {user?.role === 'owner' && (
              <NavLink
                to="/owner"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral-600 hover:text-coral-700"
              >
                <Store className="h-4 w-4" />
                Owner Studio
              </NavLink>
            )}

            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral-600 hover:text-coral-700"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Console
              </NavLink>
            )}

            {(!user || user.role === 'customer') && (
              <Link
                to="/cart"
                className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-charcoal-900 hover:bg-charcoal-800 text-white text-sm font-semibold transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Cart</span>
                {totalCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-coral-500 text-white text-xs font-bold">
                    {totalCount}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-cream-200 bg-cream-50 hover:bg-cream-100 text-sm font-semibold text-charcoal-900 transition-colors"
                >
                  <div className="h-6 w-6 rounded-full bg-coral-100 text-coral-700 flex items-center justify-center text-xs font-bold uppercase">
                    {user.name?.charAt(0) || 'U'}
                  </div>
                  <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-charcoal-500" />
                </button>

                {accountOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 bg-white rounded-2xl border border-cream-200 shadow-lg py-1.5 z-50"
                    onMouseLeave={() => setAccountOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-cream-100">
                      <p className="text-xs font-bold text-charcoal-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-charcoal-500 capitalize">{user.role} account</p>
                    </div>
                    {user.role === 'customer' && (
                      <>
                        <Link
                          to="/orders"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-charcoal-700 hover:bg-cream-50"
                        >
                          <Package className="h-4 w-4 text-charcoal-500" />
                          Orders & Tracking
                        </Link>
                        <Link
                          to="/profile"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-charcoal-700 hover:bg-cream-50"
                        >
                          <User className="h-4 w-4 text-charcoal-500" />
                          Profile & Addresses
                        </Link>
                      </>
                    )}
                    {user.role === 'owner' && (
                      <Link
                        to="/owner"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-charcoal-700 hover:bg-cream-50"
                      >
                        <Store className="h-4 w-4 text-charcoal-500" />
                        Owner Dashboard
                      </Link>
                    )}
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-charcoal-700 hover:bg-cream-50"
                      >
                        <ShieldCheck className="h-4 w-4 text-charcoal-500" />
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-left"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-charcoal-800 hover:bg-cream-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-full bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            {(!user || user.role === 'customer') && (
              <Link
                to="/cart"
                className="relative p-2 rounded-full bg-cream-100 text-charcoal-900"
                aria-label="Cart"
              >
                <ShoppingBag className="h-5 w-5" />
                {totalCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-coral-500 text-white text-[11px] font-bold flex items-center justify-center">
                    {totalCount}
                  </span>
                )}
              </Link>
            )}
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-2 rounded-lg text-charcoal-800 hover:bg-cream-100"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div className="md:hidden pb-4 pt-2 border-t border-cream-200 space-y-3">
            <button
              onClick={() => {
                openLocationModal()
                setMobileOpen(false)
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-cream-100 text-xs font-medium text-charcoal-800"
            >
              <span className="flex items-center gap-2 truncate">
                <MapPin className="h-4 w-4 text-coral-500 shrink-0" />
                {location}
              </span>
              <span className="text-coral-600 font-semibold">Change</span>
            </button>

            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search className="h-4 w-4 text-charcoal-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search restaurants or food..."
                  className="w-full rounded-xl bg-cream-100 border border-cream-200 pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </form>

            <div className="flex flex-col gap-1">
              <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-semibold hover:bg-cream-100">
                Home
              </Link>
              <Link to="/restaurants" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-semibold hover:bg-cream-100">
                Restaurants
              </Link>
              {user?.role === 'customer' && (
                <>
                  <Link to="/orders" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-semibold hover:bg-cream-100">
                    My Orders
                  </Link>
                  <Link to="/profile" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-semibold hover:bg-cream-100">
                    Profile & Addresses
                  </Link>
                </>
              )}
              {user?.role === 'owner' && (
                <Link to="/owner" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-semibold text-coral-600 hover:bg-coral-50">
                  Owner Studio
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm font-semibold text-coral-600 hover:bg-coral-50">
                  Admin Console
                </Link>
              )}
              {isAuthenticated ? (
                <button
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 text-left"
                >
                  Sign Out ({user.name})
                </button>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-xl border border-cream-300 text-sm font-semibold">
                    Sign In
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-xl bg-coral-500 text-white text-sm font-semibold">
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
