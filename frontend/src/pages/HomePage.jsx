import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  MapPin,
  ArrowRight,
  Star,
  Clock,
  Plus,
  Flame,
  Sparkles,
  Store,
  CheckCircle2,
} from 'lucide-react'
import { publicAPI } from '../services/api'
import { useLocation } from '../context/LocationContext'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import RestaurantCard from '../components/RestaurantCard'
import ImageWithFallback from '../components/ImageWithFallback'

export default function HomePage() {
  const { location, openLocationModal } = useLocation()
  const { addItem } = useCart()
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [searchTerm, setSearchTerm] = useState('')
  const [categories, setCategories] = useState([])
  const [featuredRestaurants, setFeaturedRestaurants] = useState([])
  const [popularItems, setPopularItems] = useState([])
  const [highlights, setHighlights] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function loadHomeData() {
      try {
        const [catRes, restRes, popRes, highRes] = await Promise.all([
          publicAPI.getCategories(),
          publicAPI.getRestaurants({ featured: 'true' }),
          publicAPI.getPopularItems({ limit: 8 }),
          publicAPI.getHighlights(),
        ])
        if (!active) return
        setCategories(catRes.data.categories || [])
        setFeaturedRestaurants(restRes.data.restaurants || [])
        setPopularItems(popRes.data.items || [])
        setHighlights(highRes.data.highlights || null)
      } catch {
        if (active) showToast('Failed to load homepage data', 'error')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadHomeData()
    return () => {
      active = false
    }
  }, [showToast])

  const handleHeroSearch = (e) => {
    e.preventDefault()
    const q = searchTerm.trim()
    navigate(q ? `/restaurants?search=${encodeURIComponent(q)}` : '/restaurants')
  }

  const handleQuickAdd = (item) => {
    if (user && user.role !== 'customer') {
      showToast('Please sign in with a customer account to place orders', 'info')
      return
    }
    const restObj = {
      id: item.restaurant_id,
      name: item.restaurant_name,
      is_open: item.restaurant_is_open,
      delivery_time_min: item.restaurant_delivery_time_min,
      delivery_time_max: item.restaurant_delivery_time_max,
      delivery_fee: item.restaurant_delivery_fee,
      min_order_amount: 0,
      image_url: item.image_url,
    }
    const added = addItem(restObj, item, 1)
    if (added) {
      showToast(`Added ${item.name} to your cart`)
    }
  }

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="relative bg-cream-50 border-b border-cream-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <button
                onClick={openLocationModal}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-coral-50 border border-coral-200 text-coral-700 text-xs font-semibold hover:bg-coral-100 transition-colors"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Delivering to: {location}</span>
                <span className="underline ml-1">Change</span>
              </button>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-charcoal-900 leading-[1.12] tracking-tight">
                Neighborhood kitchens,{' '}
                <span className="text-coral-500">crafted fresh</span> & delivered fast.
              </h1>

              <p className="text-base sm:text-lg text-charcoal-600 leading-relaxed max-w-xl">
                Explore wood-fired Neapolitan pizzas, slow-simmered biryanis, artisan ramen, and vibrant harvest bowls from curated local restaurants.
              </p>

              <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl">
                <div className="relative flex-1">
                  <Search className="h-5 w-5 text-charcoal-500 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search butter chicken, pizza, ramen..."
                    className="w-full rounded-2xl bg-white border border-cream-300 pl-12 pr-4 py-3.5 text-sm text-charcoal-900 shadow-xs focus:outline-none focus:border-coral-500 focus:ring-2 focus:ring-coral-500/20"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3.5 rounded-2xl bg-coral-500 hover:bg-coral-600 text-white font-semibold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 shrink-0"
                >
                  Find Food
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {highlights && (
                <div className="grid grid-cols-3 gap-4 pt-2 max-w-md">
                  <div className="bg-white rounded-xl border border-cream-200 px-3.5 py-2.5">
                    <p className="font-display font-extrabold text-xl text-charcoal-900">
                      {highlights.total_restaurants}
                    </p>
                    <p className="text-xs text-charcoal-500 font-medium">Partner Kitchens</p>
                  </div>
                  <div className="bg-white rounded-xl border border-cream-200 px-3.5 py-2.5">
                    <p className="font-display font-extrabold text-xl text-charcoal-900">
                      {highlights.total_dishes}
                    </p>
                    <p className="text-xs text-charcoal-500 font-medium">Fresh Dishes</p>
                  </div>
                  <div className="bg-white rounded-xl border border-cream-200 px-3.5 py-2.5">
                    <p className="font-display font-extrabold text-xl text-charcoal-900 flex items-center gap-1">
                      {highlights.average_rating > 0 ? highlights.average_rating.toFixed(1) : '—'}
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    </p>
                    <p className="text-xs text-charcoal-500 font-medium">Avg Rating</p>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden shadow-xl border border-cream-200 bg-cream-200 aspect-[16/10]">
                <ImageWithFallback
                  src="/images/hero_feast.jpg"
                  alt="Artisanal pizza, burger, biryani, and harvest bowl spread"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-white/95 backdrop-blur-md rounded-2xl p-3.5 shadow-lg border border-cream-200 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-charcoal-900">
                      Live Kitchen Tracking
                    </p>
                    <p className="text-[11px] text-charcoal-500">
                      Real-time status from kitchen prep to your doorstep
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cuisine Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-coral-600">
              Browse by Craving
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal-900 mt-1">
              Explore Cuisines
            </h2>
          </div>
          <Link
            to="/restaurants"
            className="text-sm font-semibold text-coral-600 hover:text-coral-700 inline-flex items-center gap-1"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-36 rounded-2xl bg-cream-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/restaurants?category=${cat.slug}`}
                className="group bg-white rounded-2xl border border-cream-200 p-3 shadow-card hover:shadow-soft hover:border-coral-300 transition-all text-center flex flex-col items-center"
              >
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-cream-100 mb-2.5">
                  <ImageWithFallback
                    src={cat.image_url}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <p className="text-xs font-bold text-charcoal-900 group-hover:text-coral-600 line-clamp-1">
                  {cat.name}
                </p>
                <p className="text-[11px] text-charcoal-500 mt-0.5">
                  {cat.restaurant_count} {cat.restaurant_count === 1 ? 'place' : 'places'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Restaurants */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-coral-600">
              <Sparkles className="h-3.5 w-3.5" /> Chef Spotlight
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal-900 mt-1">
              Featured Restaurants
            </h2>
          </div>
          <Link
            to="/restaurants"
            className="text-sm font-semibold text-coral-600 hover:text-coral-700 inline-flex items-center gap-1"
          >
            All restaurants <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-80 rounded-2xl bg-cream-200 animate-pulse" />
            ))}
          </div>
        ) : featuredRestaurants.length === 0 ? (
          <div className="bg-white rounded-2xl border border-cream-200 p-8 text-center text-charcoal-500">
            No featured restaurants available right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredRestaurants.map((rest) => (
              <RestaurantCard key={rest.id} restaurant={rest} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Food Items */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-coral-600">
              <Flame className="h-3.5 w-3.5" /> Most Ordered
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal-900 mt-1">
              Popular Dishes Near You
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-64 rounded-2xl bg-cream-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-cream-200 overflow-hidden shadow-card hover:shadow-soft transition-all flex flex-col"
              >
                <Link to={`/restaurants/${item.restaurant_id}`} className="relative h-40 bg-cream-200 overflow-hidden">
                  <ImageWithFallback
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border bg-white/95 ${
                      item.is_veg
                        ? 'text-emerald-700 border-emerald-300'
                        : 'text-rose-700 border-rose-300'
                    }`}
                  >
                    {item.is_veg ? 'Veg' : 'Non-Veg'}
                  </span>
                </Link>

                <div className="p-4 flex-1 flex flex-col">
                  <Link
                    to={`/restaurants/${item.restaurant_id}`}
                    className="text-xs font-semibold text-coral-600 hover:underline line-clamp-1"
                  >
                    {item.restaurant_name}
                  </Link>
                  <Link
                    to={`/restaurants/${item.restaurant_id}`}
                    className="font-display font-bold text-base text-charcoal-900 mt-0.5 line-clamp-1 hover:text-coral-600"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-charcoal-500 mt-1 line-clamp-2 flex-1">
                    {item.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <p className="font-display font-extrabold text-base text-charcoal-900">
                        ${Number(item.price).toFixed(2)}
                      </p>
                      <p className="text-[11px] text-charcoal-500 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {item.restaurant_delivery_time_min}–{item.restaurant_delivery_time_max}m
                      </p>
                    </div>
                    <button
                      onClick={() => handleQuickAdd(item)}
                      disabled={!item.is_available || !item.restaurant_is_open}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-coral-50 hover:bg-coral-500 text-coral-600 hover:text-white border border-coral-200 hover:border-coral-500 text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Partner CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-charcoal-900 rounded-3xl p-8 sm:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-coral-400">
              <Store className="h-4 w-4" /> For Restaurant Owners
            </span>
            <h3 className="font-display font-extrabold text-2xl sm:text-3xl">
              Own a kitchen? Reach hungry local diners today.
            </h3>
            <p className="text-sm text-cream-200/80 leading-relaxed">
              Manage your menu, toggle dish availability in real time, accept incoming orders, and track daily revenue analytics from your dedicated Owner Studio.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/register?role=owner"
              className="px-5 py-3 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-semibold text-sm transition-colors"
            >
              Register Your Restaurant
            </Link>
            <Link
              to="/login"
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors"
            >
              Owner Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
