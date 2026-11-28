import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Star,
  Clock,
  MapPin,
  Bike,
  Search,
  Plus,
  Minus,
  ShoppingBag,
  ArrowLeft,
  MessageSquare,
} from 'lucide-react'
import { publicAPI, getErrorMessage } from '../services/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import ImageWithFallback from '../components/ImageWithFallback'

export default function RestaurantDetailPage() {
  const { id } = useParams()
  const { items: cartItems, restaurant: cartRestaurant, addItem, updateQuantity, totalCount, subtotal } = useCart()
  const { user } = useAuth()
  const { showToast } = useToast()

  const [restaurant, setRestaurant] = useState(null)
  const [foodCategories, setFoodCategories] = useState([])
  const [foodItems, setFoodItems] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedCategory, setSelectedCategory] = useState('all')
  const [menuSearch, setMenuSearch] = useState('')
  const [vegOnly, setVegOnly] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    publicAPI
      .getRestaurantDetail(id)
      .then(({ data }) => {
        if (!active) return
        setRestaurant(data.restaurant)
        setFoodCategories(data.food_categories || [])
        setFoodItems(data.food_items || [])
        setReviews(data.reviews || [])
        setError('')
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Restaurant could not be loaded'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  const filteredItems = useMemo(() => {
    return foodItems.filter((item) => {
      if (selectedCategory !== 'all' && item.category_id !== Number(selectedCategory)) {
        return false
      }
      if (vegOnly && !item.is_veg) {
        return false
      }
      if (menuSearch.trim()) {
        const q = menuSearch.trim().toLowerCase()
        return (
          item.name.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [foodItems, selectedCategory, vegOnly, menuSearch])

  const getCartQuantity = (itemId) => {
    if (!cartRestaurant || cartRestaurant.id !== restaurant?.id) return 0
    const found = cartItems.find((i) => i.id === itemId)
    return found ? found.quantity : 0
  }

  const handleAdd = (item) => {
    if (user && user.role !== 'customer') {
      showToast('Please log in as a customer to add dishes to cart', 'info')
      return
    }
    const added = addItem(restaurant, item, 1)
    if (added) {
      showToast(`Added ${item.name} to cart`)
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="h-64 rounded-3xl bg-cream-200 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-cream-200 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !restaurant) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="font-display font-bold text-2xl text-charcoal-900">
          {error || 'Restaurant not found'}
        </h2>
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coral-500 text-white text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Restaurants
        </Link>
      </div>
    )
  }

  const showFloatingCart = cartRestaurant?.id === restaurant.id && totalCount > 0

  return (
    <div className="pb-24">
      {/* Banner & Restaurant Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal-600 hover:text-coral-600 mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> All Restaurants
        </Link>

        <div className="bg-white rounded-3xl border border-cream-200 overflow-hidden shadow-card">
          <div className="relative h-56 sm:h-72 bg-cream-200">
            <ImageWithFallback
              src={restaurant.banner_url || restaurant.image_url}
              alt={restaurant.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/75 via-charcoal-900/20 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-coral-500 text-xs font-bold">
                    {restaurant.category_name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      restaurant.is_open ? 'bg-emerald-500 text-white' : 'bg-charcoal-800 text-cream-200'
                    }`}
                  >
                    {restaurant.is_open ? 'Open for Orders' : 'Currently Closed'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-xs font-semibold">
                    {restaurant.price_tier}
                  </span>
                </div>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl">
                  {restaurant.name}
                </h1>
              </div>

              <div className="flex items-center gap-2 bg-white text-charcoal-900 px-3.5 py-2 rounded-2xl shadow-md self-start sm:self-auto">
                <Star className="h-5 w-5 fill-emerald-600 text-emerald-600" />
                <div>
                  <p className="font-display font-extrabold text-base leading-none">
                    {restaurant.rating > 0 ? restaurant.rating.toFixed(1) : 'New'}
                  </p>
                  <p className="text-[11px] text-charcoal-500">
                    {restaurant.review_count} {restaurant.review_count === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <p className="lg:col-span-7 text-sm text-charcoal-700 leading-relaxed">
              {restaurant.description}
            </p>
            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-4 text-xs font-semibold text-charcoal-700">
              <div className="flex items-center gap-1.5 bg-cream-100 px-3 py-2 rounded-xl">
                <Clock className="h-4 w-4 text-coral-500" />
                {restaurant.delivery_time_min}–{restaurant.delivery_time_max} mins
              </div>
              <div className="flex items-center gap-1.5 bg-cream-100 px-3 py-2 rounded-xl">
                <Bike className="h-4 w-4 text-coral-500" />
                ${Number(restaurant.delivery_fee).toFixed(2)} fee · Min ${Number(restaurant.min_order_amount).toFixed(0)}
              </div>
              <div className="flex items-center gap-1.5 bg-cream-100 px-3 py-2 rounded-xl">
                <MapPin className="h-4 w-4 text-coral-500" />
                {restaurant.address}, {restaurant.city}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Controls & Category Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        <div className="bg-white rounded-2xl border border-cream-200 p-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-charcoal-900 text-white'
                  : 'bg-cream-100 text-charcoal-700 hover:bg-cream-200'
              }`}
            >
              All Menu ({foodItems.length})
            </button>
            {foodCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(String(cat.id))}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  selectedCategory === String(cat.id)
                    ? 'bg-charcoal-900 text-white'
                    : 'bg-cream-100 text-charcoal-700 hover:bg-cream-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 md:w-56">
              <Search className="h-4 w-4 text-charcoal-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search menu..."
                className="w-full rounded-xl bg-cream-50 border border-cream-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-coral-500"
              />
            </div>
            <button
              onClick={() => setVegOnly((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition-colors ${
                vegOnly
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-cream-50 border-cream-300 text-charcoal-700'
              }`}
            >
              Veg Only
            </button>
          </div>
        </div>

        {/* Menu Items Grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-cream-200 p-10 text-center text-charcoal-500">
            No dishes match your current menu filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map((item) => {
              const qty = getCartQuantity(item.id)
              const canOrder = item.is_available && restaurant.is_open

              return (
                <div
                  key={item.id}
                  className={`bg-white rounded-2xl border border-cream-200 p-4 shadow-card flex gap-4 justify-between transition-all ${
                    !item.is_available ? 'opacity-70' : 'hover:border-coral-200'
                  }`}
                >
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`inline-block h-3 w-3 rounded-xs border-2 ${
                            item.is_veg ? 'border-emerald-600 bg-emerald-500' : 'border-rose-600 bg-rose-500'
                          }`}
                          title={item.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
                        />
                        <span className="text-[11px] font-semibold text-charcoal-500">
                          {item.category_name}
                        </span>
                        {item.is_popular && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-coral-50 text-coral-600">
                            Popular
                          </span>
                        )}
                      </div>

                      <h3 className="font-display font-bold text-base text-charcoal-900">
                        {item.name}
                      </h3>
                      <p className="text-xs text-charcoal-600 mt-1 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="font-display font-extrabold text-base text-charcoal-900">
                        ${Number(item.price).toFixed(2)}
                      </span>

                      {!item.is_available ? (
                        <span className="text-xs font-semibold text-red-600 bg-red-50 px-3 py-1 rounded-lg">
                          Sold Out
                        </span>
                      ) : !restaurant.is_open ? (
                        <span className="text-xs font-semibold text-charcoal-500 bg-cream-100 px-3 py-1 rounded-lg">
                          Closed
                        </span>
                      ) : qty > 0 ? (
                        <div className="inline-flex items-center gap-2 bg-coral-500 text-white rounded-xl px-2 py-1 shadow-xs">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            className="p-1 hover:bg-coral-600 rounded-lg transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs font-bold min-w-[16px] text-center">{qty}</span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            className="p-1 hover:bg-coral-600 rounded-lg transition-colors"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAdd(item)}
                          disabled={!canOrder}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-coral-50 hover:bg-coral-500 text-coral-600 hover:text-white border border-coral-200 hover:border-coral-500 text-xs font-bold transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="w-28 h-28 rounded-xl overflow-hidden bg-cream-200 shrink-0">
                    <ImageWithFallback
                      src={item.image_url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Customer Reviews */}
        <div className="pt-8">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="h-5 w-5 text-coral-500" />
            <h2 className="font-display font-bold text-2xl text-charcoal-900">
              Customer Reviews ({reviews.length})
            </h2>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-cream-200 p-6 text-sm text-charcoal-500">
              No reviews yet. Order from {restaurant.name} and share your experience!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white rounded-2xl border border-cream-200 p-4 shadow-card space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-charcoal-900">{rev.customer_name}</p>
                    <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-lg text-xs font-bold">
                      <Star className="h-3.5 w-3.5 fill-emerald-600 text-emerald-600" />
                      {rev.rating}.0
                    </div>
                  </div>
                  {rev.comment && (
                    <p className="text-sm text-charcoal-700 leading-relaxed">{rev.comment}</p>
                  )}
                  <p className="text-[11px] text-charcoal-500">
                    {rev.created_at ? new Date(rev.created_at).toLocaleDateString() : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Cart Bar */}
      {showFloatingCart && (
        <div className="fixed bottom-4 left-4 right-4 z-30 max-w-2xl mx-auto">
          <Link
            to="/cart"
            className="flex items-center justify-between bg-charcoal-900 hover:bg-charcoal-800 text-white rounded-2xl px-5 py-3.5 shadow-2xl border border-white/10 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-coral-500 flex items-center justify-center">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'} · ${subtotal.toFixed(2)}
                </p>
                <p className="text-xs text-cream-300">From {restaurant.name}</p>
              </div>
            </div>
            <span className="px-4 py-2 rounded-xl bg-coral-500 text-white text-xs font-bold">
              View Cart & Checkout →
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}
