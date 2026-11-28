import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, RotateCcw, Store } from 'lucide-react'
import { publicAPI } from '../services/api'
import { useToast } from '../context/ToastContext'
import RestaurantCard from '../components/RestaurantCard'

export default function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { showToast } = useToast()

  const [categories, setCategories] = useState([])
  const [restaurants, setRestaurants] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [priceTier, setPriceTier] = useState(searchParams.get('price_tier') || '')
  const [minRating, setMinRating] = useState(searchParams.get('min_rating') || '')
  const [openOnly, setOpenOnly] = useState(searchParams.get('open_only') === 'true')
  const [vegOnly, setVegOnly] = useState(searchParams.get('veg_only') === 'true')
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured')

  useEffect(() => {
    setSearch(searchParams.get('search') || '')
    setCategory(searchParams.get('category') || '')
  }, [searchParams])

  useEffect(() => {
    publicAPI
      .getCategories()
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const params = {}
        if (search.trim()) params.search = search.trim()
        if (category) params.category = category
        if (priceTier) params.price_tier = priceTier
        if (minRating) params.min_rating = minRating
        if (openOnly) params.open_only = 'true'
        if (vegOnly) params.veg_only = 'true'
        if (sort) params.sort = sort

        const { data } = await publicAPI.getRestaurants(params)
        if (active) setRestaurants(data.restaurants || [])
      } catch {
        if (active) showToast('Failed to load restaurants', 'error')
      } finally {
        if (active) setLoading(false)
      }
    }, 180)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [search, category, priceTier, minRating, openOnly, vegOnly, sort, showToast])

  const resetFilters = () => {
    setSearch('')
    setCategory('')
    setPriceTier('')
    setMinRating('')
    setOpenOnly(false)
    setVegOnly(false)
    setSort('featured')
    setSearchParams({})
  }

  const hasActiveFilters = search || category || priceTier || minRating || openOnly || vegOnly

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-charcoal-900">
            All Restaurants
          </h1>
          <p className="text-sm text-charcoal-600 mt-1">
            Search kitchens and dishes, filter by cuisine, price, rating, and availability.
          </p>
        </div>
        <p className="text-sm font-semibold text-charcoal-700">
          Showing {restaurants.length} {restaurants.length === 1 ? 'restaurant' : 'restaurants'}
        </p>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-2xl border border-cream-200 p-4 sm:p-5 shadow-card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurant name, dish, or cuisine..."
              className="w-full rounded-xl bg-cream-50 border border-cream-300 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-coral-500 focus:bg-white"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2.5 text-sm text-charcoal-800 focus:outline-none focus:border-coral-500"
            >
              <option value="">All Cuisines</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name} ({c.restaurant_count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2.5 text-sm text-charcoal-800 focus:outline-none focus:border-coral-500"
            >
              <option value="">Any Rating</option>
              <option value="4.0">Rating 4.0+</option>
              <option value="4.5">Rating 4.5+</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2.5 text-sm text-charcoal-800 focus:outline-none focus:border-coral-500"
            >
              <option value="featured">Recommended</option>
              <option value="rating">Top Rated</option>
              <option value="delivery_time">Fastest Delivery</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Pill Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-charcoal-500 mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters:
            </span>

            {['$', '$$', '$$$'].map((tier) => (
              <button
                key={tier}
                onClick={() => setPriceTier((prev) => (prev === tier ? '' : tier))}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  priceTier === tier
                    ? 'bg-coral-500 border-coral-500 text-white'
                    : 'bg-cream-50 border-cream-300 text-charcoal-700 hover:border-coral-400'
                }`}
              >
                {tier}
              </button>
            ))}

            <button
              onClick={() => setOpenOnly((prev) => !prev)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                openOnly
                  ? 'bg-coral-500 border-coral-500 text-white'
                  : 'bg-cream-50 border-cream-300 text-charcoal-700 hover:border-coral-400'
              }`}
            >
              Open Now
            </button>

            <button
              onClick={() => setVegOnly((prev) => !prev)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                vegOnly
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-cream-50 border-cream-300 text-charcoal-700 hover:border-emerald-500'
              }`}
            >
              Veg Options
            </button>
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-coral-600 hover:text-coral-700"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset all
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-80 rounded-2xl bg-cream-200 animate-pulse" />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="bg-white rounded-3xl border border-cream-200 p-12 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-cream-100 text-charcoal-500 flex items-center justify-center mx-auto">
            <Store className="h-6 w-6" />
          </div>
          <h3 className="font-display font-bold text-xl text-charcoal-900">
            No restaurants matched your filters
          </h3>
          <p className="text-sm text-charcoal-500 max-w-md mx-auto">
            Try clearing one of your filters or searching for another cuisine or dish.
          </p>
          <button
            onClick={resetFilters}
            className="mt-2 px-5 py-2.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold"
          >
            Show All Restaurants
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {restaurants.map((rest) => (
            <RestaurantCard key={rest.id} restaurant={rest} />
          ))}
        </div>
      )}
    </div>
  )
}
