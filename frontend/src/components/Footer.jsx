import { Link } from 'react-router-dom'
import { Utensils, ShieldCheck, Store } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-charcoal-900 text-cream-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-coral-500 text-white flex items-center justify-center font-display font-extrabold text-lg">
                C
              </div>
              <span className="font-display font-extrabold text-xl text-white">
                Crave<span className="text-coral-500">Craft</span>
              </span>
            </Link>
            <p className="text-sm text-cream-300/80 mt-3 leading-relaxed">
              Curated neighborhood kitchens, wood-fired classics, and freshly crafted dishes delivered right to your doorstep.
            </p>
          </div>

          <div>
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wider mb-3">
              Discover
            </h4>
            <ul className="space-y-2 text-sm text-cream-300/85">
              <li>
                <Link to="/restaurants" className="hover:text-coral-400 transition-colors">
                  All Restaurants
                </Link>
              </li>
              <li>
                <Link to="/restaurants?category=north-indian" className="hover:text-coral-400 transition-colors">
                  North Indian & Biryani
                </Link>
              </li>
              <li>
                <Link to="/restaurants?category=italian" className="hover:text-coral-400 transition-colors">
                  Neapolitan Pizza & Pasta
                </Link>
              </li>
              <li>
                <Link to="/restaurants?category=asian-ramen" className="hover:text-coral-400 transition-colors">
                  Ramen & Sushi
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wider mb-3">
              Customer Care
            </h4>
            <ul className="space-y-2 text-sm text-cream-300/85">
              <li>
                <Link to="/orders" className="hover:text-coral-400 transition-colors">
                  Track Live Orders
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-coral-400 transition-colors">
                  Manage Addresses
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-coral-400 transition-colors">
                  Your Cart
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-coral-400 transition-colors">
                  Create Customer Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wider mb-3">
              Platform Portals
            </h4>
            <ul className="space-y-2.5 text-sm text-cream-300/85">
              <li>
                <Link
                  to="/register?role=owner"
                  className="inline-flex items-center gap-2 hover:text-coral-400 transition-colors"
                >
                  <Store className="h-4 w-4 text-coral-500" />
                  Partner Your Restaurant
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 hover:text-coral-400 transition-colors"
                >
                  <Utensils className="h-4 w-4 text-coral-500" />
                  Restaurant Owner Login
                </Link>
              </li>
              <li>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-2 hover:text-coral-400 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-coral-500" />
                  Platform Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream-300/70">
          <p>© {new Date().getFullYear()} CraveCraft Multi-Restaurant Food Ordering Platform.</p>
          <p>Local SQLite + Flask REST API + React Demo Environment</p>
        </div>
      </div>
    </footer>
  )
}
