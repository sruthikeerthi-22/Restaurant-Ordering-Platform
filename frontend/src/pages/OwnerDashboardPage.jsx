import { useEffect, useState, useCallback } from 'react'
import {
  Store,
  ClipboardList,
  UtensilsCrossed,
  Settings,
  TrendingUp,
  Clock,
  CheckCircle2,
  DollarSign,
  Plus,
  Trash2,
  Edit2,
  Upload,
  Activity,
  AlertCircle,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { ownerAPI, publicAPI, getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import StatusBadge from '../components/StatusBadge'
import ImageWithFallback from '../components/ImageWithFallback'

const VALID_NEXT_ACTIONS = {
  Pending: [
    { next: 'Confirmed', label: 'Accept Order', style: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
    { next: 'Cancelled', label: 'Reject', style: 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200' },
  ],
  Confirmed: [
    { next: 'Preparing', label: 'Start Preparing', style: 'bg-coral-500 hover:bg-coral-600 text-white' },
    { next: 'Cancelled', label: 'Cancel', style: 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200' },
  ],
  Preparing: [
    { next: 'Ready for Pickup', label: 'Mark Ready for Pickup', style: 'bg-indigo-600 hover:bg-indigo-700 text-white' },
    { next: 'Cancelled', label: 'Cancel', style: 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200' },
  ],
  'Ready for Pickup': [
    { next: 'Out for Delivery', label: 'Out for Delivery', style: 'bg-purple-600 hover:bg-purple-700 text-white' },
  ],
  'Out for Delivery': [
    { next: 'Delivered', label: 'Mark Delivered', style: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
  ],
  Delivered: [],
  Cancelled: [],
}

export default function OwnerDashboardPage() {
  const { updateLocalRestaurant } = useAuth()
  const { showToast } = useToast()

  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [dashboard, setDashboard] = useState(null)
  const [cuisineCategories, setCuisineCategories] = useState([])

  // Orders state
  const [orders, setOrders] = useState([])
  const [orderStatusFilter, setOrderStatusFilter] = useState('All')

  // Menu state
  const [menuItems, setMenuItems] = useState([])
  const [foodCategories, setFoodCategories] = useState([])
  const [newCatName, setNewCatName] = useState('')
  const [showItemModal, setShowItemModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [itemForm, setItemForm] = useState({
    name: '',
    description: '',
    price: '',
    category_id: '',
    image_url: '/images/hero_feast.jpg',
    is_veg: false,
    is_available: true,
    is_popular: false,
  })
  const [uploadingImg, setUploadingImg] = useState(false)

  // Restaurant Registration / Profile Form
  const [restForm, setRestForm] = useState({
    name: '',
    category_id: '',
    description: '',
    address: '',
    city: 'Austin',
    phone: '',
    delivery_time_min: 25,
    delivery_time_max: 40,
    delivery_fee: 2.99,
    min_order_amount: 10,
    price_tier: '$$',
    image_url: '/images/hero_feast.jpg',
    is_open: true,
  })

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [dashRes, catRes] = await Promise.all([
        ownerAPI.getDashboard(),
        publicAPI.getCategories(),
      ])
      setCuisineCategories(catRes.data.categories || [])
      const rest = dashRes.data.restaurant
      updateLocalRestaurant(rest)

      if (rest) {
        setDashboard(dashRes.data)
        setRestForm({
          name: rest.name,
          category_id: rest.category_id,
          description: rest.description,
          address: rest.address,
          city: rest.city,
          phone: rest.phone || '',
          delivery_time_min: rest.delivery_time_min,
          delivery_time_max: rest.delivery_time_max,
          delivery_fee: rest.delivery_fee,
          min_order_amount: rest.min_order_amount,
          price_tier: rest.price_tier,
          image_url: rest.image_url || '/images/hero_feast.jpg',
          is_open: rest.is_open,
        })
        const [ordRes, menuRes] = await Promise.all([
          ownerAPI.getOrders(),
          ownerAPI.getMenu(),
        ])
        setOrders(ordRes.data.orders || [])
        setMenuItems(menuRes.data.items || [])
        setFoodCategories(menuRes.data.categories || [])
      } else {
        setDashboard(null)
        if ((catRes.data.categories || []).length > 0) {
          setRestForm((prev) => ({ ...prev, category_id: catRes.data.categories[0].id }))
        }
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load owner dashboard'), 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast, updateLocalRestaurant])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleRegisterRestaurant = async (e) => {
    e.preventDefault()
    try {
      const { data } = await ownerAPI.registerRestaurant(restForm)
      updateLocalRestaurant(data.restaurant)
      showToast('Restaurant registered and submitted for admin approval!')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to register restaurant'), 'error')
    }
  }

  const handleUpdateRestaurant = async (e) => {
    e.preventDefault()
    try {
      const { data } = await ownerAPI.updateRestaurant(restForm)
      updateLocalRestaurant(data.restaurant)
      showToast('Restaurant profile updated!')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update restaurant'), 'error')
    }
  }

  const handleUploadImage = async (file, onSuccess) => {
    if (!file) return
    setUploadingImg(true)
    try {
      const { data } = await ownerAPI.uploadImage(file)
      onSuccess(data.image_url)
      showToast('Image uploaded!')
    } catch (err) {
      showToast(getErrorMessage(err, 'Image upload failed'), 'error')
    } finally {
      setUploadingImg(false)
    }
  }

  const handleOrderTransition = async (orderId, nextStatus) => {
    try {
      await ownerAPI.updateOrderStatus(orderId, nextStatus)
      showToast(`Order moved to ${nextStatus}`)
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update order status'), 'error')
    }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    if (!newCatName.trim()) return
    try {
      await ownerAPI.createFoodCategory({ name: newCatName.trim() })
      setNewCatName('')
      showToast('Food category created')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create category'), 'error')
    }
  }

  const handleDeleteCategory = async (catId) => {
    try {
      await ownerAPI.deleteFoodCategory(catId)
      showToast('Category deleted')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Cannot delete category'), 'error')
    }
  }

  const openNewItemModal = () => {
    setEditingItem(null)
    setItemForm({
      name: '',
      description: '',
      price: '',
      category_id: foodCategories[0]?.id || '',
      image_url: dashboard?.restaurant?.image_url || '/images/hero_feast.jpg',
      is_veg: false,
      is_available: true,
      is_popular: false,
    })
    setShowItemModal(true)
  }

  const openEditItemModal = (item) => {
    setEditingItem(item)
    setItemForm({
      name: item.name,
      description: item.description || '',
      price: item.price,
      category_id: item.category_id,
      image_url: item.image_url || '/images/hero_feast.jpg',
      is_veg: item.is_veg,
      is_available: item.is_available,
      is_popular: item.is_popular,
    })
    setShowItemModal(true)
  }

  const handleSaveItem = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...itemForm,
        price: Number(itemForm.price),
        category_id: Number(itemForm.category_id),
      }
      if (editingItem) {
        await ownerAPI.updateMenuItem(editingItem.id, payload)
        showToast('Food item updated')
      } else {
        await ownerAPI.createMenuItem(payload)
        showToast('Food item added to menu')
      }
      setShowItemModal(false)
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save food item'), 'error')
    }
  }

  const handleToggleItemAvailability = async (item) => {
    try {
      await ownerAPI.toggleAvailability(item.id, !item.is_available)
      showToast(`${item.name} marked ${!item.is_available ? 'Available' : 'Sold Out'}`)
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update availability'), 'error')
    }
  }

  const handleDeleteItem = async (itemId) => {
    try {
      await ownerAPI.deleteMenuItem(itemId)
      showToast('Food item removed')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete food item'), 'error')
    }
  }

  if (loading && !dashboard) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-4">
        <div className="h-32 rounded-3xl bg-cream-200 animate-pulse" />
        <div className="h-72 rounded-3xl bg-cream-200 animate-pulse" />
      </div>
    )
  }

  // Onboarding: Owner has not registered a restaurant yet
  if (!dashboard) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-cream-200 p-8 shadow-soft space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-coral-50 text-coral-600 flex items-center justify-center">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl text-charcoal-900">
                Register Your Restaurant
              </h1>
              <p className="text-sm text-charcoal-500">
                Set up your kitchen profile to start building your menu and receiving orders.
              </p>
            </div>
          </div>

          <form onSubmit={handleRegisterRestaurant} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Restaurant Name *
              </label>
              <input
                type="text"
                value={restForm.name}
                onChange={(e) => setRestForm({ ...restForm, name: e.target.value })}
                placeholder="e.g. Golden Spice Bistro"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Primary Cuisine *
              </label>
              <select
                value={restForm.category_id}
                onChange={(e) => setRestForm({ ...restForm, category_id: Number(e.target.value) })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                required
              >
                {cuisineCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Description *
              </label>
              <textarea
                rows={3}
                value={restForm.description}
                onChange={(e) => setRestForm({ ...restForm, description: e.target.value })}
                placeholder="Tell diners what makes your kitchen special..."
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Street Address *
              </label>
              <input
                type="text"
                value={restForm.address}
                onChange={(e) => setRestForm({ ...restForm, address: e.target.value })}
                placeholder="500 Congress Ave"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">City *</label>
              <input
                type="text"
                value={restForm.city}
                onChange={(e) => setRestForm({ ...restForm, city: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Phone</label>
              <input
                type="text"
                value={restForm.phone}
                onChange={(e) => setRestForm({ ...restForm, phone: e.target.value })}
                placeholder="+1-555-0190"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Price Tier</label>
              <select
                value={restForm.price_tier}
                onChange={(e) => setRestForm({ ...restForm, price_tier: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              >
                <option value="$">$ (Budget Friendly)</option>
                <option value="$$">$$ (Moderate)</option>
                <option value="$$$">$$$ (Upscale)</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm transition-colors"
              >
                Submit Restaurant Registration
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  const { restaurant: rest, stats, sales_chart, top_items, recent_activity } = dashboard
  const filteredOrders = orders.filter(
    (o) => orderStatusFilter === 'All' || o.status === orderStatusFilter
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-cream-200 p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-cream-200 shrink-0">
            <ImageWithFallback
              src={rest.image_url}
              alt={rest.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-extrabold text-2xl text-charcoal-900">
                {rest.name}
              </h1>
              <StatusBadge status={rest.approval_status} />
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  rest.is_open ? 'bg-emerald-50 text-emerald-700' : 'bg-cream-200 text-charcoal-700'
                }`}
              >
                {rest.is_open ? 'Open' : 'Paused / Closed'}
              </span>
            </div>
            <p className="text-xs text-charcoal-500 mt-1">
              {rest.category_name} · {rest.address}, {rest.city}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'orders', label: `Incoming Orders (${stats.pending_orders})`, icon: ClipboardList },
            { id: 'menu', label: `Menu (${stats.menu_count})`, icon: UtensilsCrossed },
            { id: 'settings', label: 'Restaurant Profile', icon: Settings },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  tab === item.id
                    ? 'bg-charcoal-900 text-white'
                    : 'bg-cream-100 text-charcoal-700 hover:bg-cream-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {rest.approval_status !== 'approved' && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3 text-amber-900">
          <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
          <p className="text-sm font-medium">
            {rest.approval_status === 'pending'
              ? 'Your restaurant registration is currently awaiting Platform Admin approval. You can prepare your menu and profile settings in the meantime.'
              : 'Your restaurant registration was marked as rejected by Platform Admin. Please update your profile or contact support.'}
          </p>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex items-center justify-between text-charcoal-500 text-xs font-semibold">
                <span>Total Sales</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="font-display font-extrabold text-3xl text-charcoal-900 mt-2">
                ${Number(stats.total_sales).toFixed(2)}
              </p>
              <p className="text-xs text-charcoal-500 mt-1">Excludes cancelled orders</p>
            </div>

            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex items-center justify-between text-charcoal-500 text-xs font-semibold">
                <span>Total Orders</span>
                <ClipboardList className="h-4 w-4 text-coral-500" />
              </div>
              <p className="font-display font-extrabold text-3xl text-charcoal-900 mt-2">
                {stats.total_orders}
              </p>
              <p className="text-xs text-charcoal-500 mt-1">{stats.active_orders} currently active</p>
            </div>

            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex items-center justify-between text-charcoal-500 text-xs font-semibold">
                <span>Pending Orders</span>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="font-display font-extrabold text-3xl text-amber-600 mt-2">
                {stats.pending_orders}
              </p>
              <p className="text-xs text-charcoal-500 mt-1">Awaiting acceptance</p>
            </div>

            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex items-center justify-between text-charcoal-500 text-xs font-semibold">
                <span>Completed Orders</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="font-display font-extrabold text-3xl text-charcoal-900 mt-2">
                {stats.completed_orders}
              </p>
              <p className="text-xs text-charcoal-500 mt-1">
                Rating: {stats.avg_rating > 0 ? `${stats.avg_rating}/5 (${stats.review_count})` : 'No reviews yet'}
              </p>
            </div>
          </div>

          {/* Chart + Top Dishes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white rounded-2xl border border-cream-200 p-6 shadow-card">
              <h3 className="font-display font-bold text-lg text-charcoal-900 mb-4">
                7-Day Sales Revenue
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sales_chart}>
                    <defs>
                      <linearGradient id="ownerSalesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF5A36" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#FF5A36" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DC" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6B6875' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6B6875' }} />
                    <Tooltip formatter={(val) => [`$${Number(val).toFixed(2)}`, 'Sales']} />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      stroke="#FF5A36"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#ownerSalesGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl border border-cream-200 p-6 shadow-card space-y-4">
              <h3 className="font-display font-bold text-lg text-charcoal-900">
                Top Selling Dishes
              </h3>
              {top_items.length === 0 ? (
                <p className="text-sm text-charcoal-500">No dish sales recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {top_items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <div>
                        <p className="font-semibold text-charcoal-900">{item.name}</p>
                        <p className="text-xs text-charcoal-500">{item.quantity} ordered</p>
                      </div>
                      <span className="font-bold text-charcoal-900">
                        ${Number(item.revenue).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-2xl border border-cream-200 p-6 shadow-card space-y-3">
            <h3 className="font-display font-bold text-lg text-charcoal-900 flex items-center gap-2">
              <Activity className="h-5 w-5 text-coral-500" /> Recent Kitchen Activity
            </h3>
            {recent_activity.length === 0 ? (
              <p className="text-sm text-charcoal-500">No activity recorded yet.</p>
            ) : (
              <div className="divide-y divide-cream-100">
                {recent_activity.map((act) => (
                  <div key={act.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                    <span className="text-charcoal-800">{act.details}</span>
                    <span className="text-xs text-charcoal-500 shrink-0">
                      {act.created_at ? new Date(act.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: INCOMING ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              'All',
              'Pending',
              'Confirmed',
              'Preparing',
              'Ready for Pickup',
              'Out for Delivery',
              'Delivered',
              'Cancelled',
            ].map((status) => (
              <button
                key={status}
                onClick={() => setOrderStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  orderStatusFilter === status
                    ? 'bg-coral-500 text-white border-coral-500'
                    : 'bg-white text-charcoal-700 border-cream-300 hover:border-coral-400'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-cream-200 p-10 text-center text-charcoal-500">
              No orders in "{orderStatusFilter}" status.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const actions = VALID_NEXT_ACTIONS[order.status] || []
                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-display font-bold text-base text-charcoal-900">
                            {order.order_number}
                          </span>
                          <StatusBadge status={order.status} />
                        </div>
                        <p className="text-xs text-charcoal-500 mt-1">
                          Customer: <span className="font-semibold">{order.customer_name}</span> ({order.customer_phone || order.customer_email}) ·{' '}
                          {order.created_at ? new Date(order.created_at).toLocaleString() : ''}
                        </p>
                      </div>
                      <p className="font-display font-extrabold text-xl text-coral-600">
                        ${Number(order.total_amount).toFixed(2)}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1">
                          Items
                        </p>
                        <ul className="space-y-1">
                          {order.items.map((it) => (
                            <li key={it.id} className="text-charcoal-800">
                              <span className="font-bold">{it.quantity}×</span> {it.name} ($
                              {Number(it.total_price).toFixed(2)})
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="text-xs text-charcoal-700 space-y-1">
                        <p className="font-bold uppercase tracking-wider text-charcoal-500">
                          Delivery Address
                        </p>
                        <p>{order.delivery_address}</p>
                        {order.notes && (
                          <p className="text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg mt-1">
                            Note: {order.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {actions.length > 0 && (
                      <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-cream-100">
                        {actions.map((act) => (
                          <button
                            key={act.next}
                            onClick={() => handleOrderTransition(order.id, act.next)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${act.style}`}
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: MENU MANAGEMENT */}
      {tab === 'menu' && (
        <div className="space-y-6">
          {/* Categories Manager */}
          <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-3">
            <h3 className="font-display font-bold text-base text-charcoal-900">
              Menu Categories
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {foodCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cream-100 border border-cream-200 text-xs font-semibold text-charcoal-800"
                >
                  <span>{cat.name}</span>
                  <button
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="text-charcoal-400 hover:text-red-600"
                    title="Delete empty category"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddCategory} className="flex gap-2 max-w-sm pt-1">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name (e.g. Desserts)"
                className="flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-charcoal-900 text-white text-xs font-bold"
              >
                Add Category
              </button>
            </form>
          </div>

          {/* Dishes Header */}
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-charcoal-900">
              Food Items ({menuItems.length})
            </h2>
            <button
              onClick={openNewItemModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-xs font-bold"
            >
              <Plus className="h-4 w-4" /> Add Dish
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-cream-200 p-4 shadow-card flex gap-4 justify-between"
              >
                <div className="w-24 h-24 rounded-xl overflow-hidden bg-cream-200 shrink-0">
                  <ImageWithFallback
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display font-bold text-base text-charcoal-900 truncate">
                      {item.name}
                    </h4>
                    <span className="font-bold text-sm text-charcoal-900">
                      ${Number(item.price).toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-500">
                    {item.category_name} · {item.is_veg ? 'Veg' : 'Non-Veg'}
                    {item.is_popular ? ' · Popular' : ''}
                  </p>
                  <p className="text-xs text-charcoal-600 line-clamp-2">{item.description}</p>

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleToggleItemAvailability(item)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        item.is_available
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                      }`}
                    >
                      {item.is_available ? 'Available (Click to Pause)' : 'Sold Out (Click to Enable)'}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditItemModal(item)}
                        className="p-1.5 rounded-lg text-charcoal-500 hover:text-coral-600 hover:bg-coral-50"
                        title="Edit item"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1.5 rounded-lg text-charcoal-500 hover:text-red-600 hover:bg-red-50"
                        title="Delete item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: RESTAURANT PROFILE SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={handleUpdateRestaurant}
          className="bg-white rounded-3xl border border-cream-200 p-6 shadow-card space-y-5 max-w-3xl"
        >
          <div className="flex items-center justify-between border-b border-cream-100 pb-4">
            <h2 className="font-display font-bold text-xl text-charcoal-900">
              Restaurant Profile Settings
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={restForm.is_open}
                onChange={(e) => setRestForm({ ...restForm, is_open: e.target.checked })}
                className="accent-emerald-600 h-4 w-4"
              />
              Accepting Orders (Open)
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Restaurant Name
              </label>
              <input
                type="text"
                value={restForm.name}
                onChange={(e) => setRestForm({ ...restForm, name: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Cuisine Category
              </label>
              <select
                value={restForm.category_id}
                onChange={(e) => setRestForm({ ...restForm, category_id: Number(e.target.value) })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
              >
                {cuisineCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={restForm.description}
                onChange={(e) => setRestForm({ ...restForm, description: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Address</label>
              <input
                type="text"
                value={restForm.address}
                onChange={(e) => setRestForm({ ...restForm, address: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">City</label>
              <input
                type="text"
                value={restForm.city}
                onChange={(e) => setRestForm({ ...restForm, city: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Delivery Time (min - max mins)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={restForm.delivery_time_min}
                  onChange={(e) => setRestForm({ ...restForm, delivery_time_min: Number(e.target.value) })}
                  className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={restForm.delivery_time_max}
                  onChange={(e) => setRestForm({ ...restForm, delivery_time_max: Number(e.target.value) })}
                  className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Delivery Fee ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={restForm.delivery_fee}
                  onChange={(e) => setRestForm({ ...restForm, delivery_fee: Number(e.target.value) })}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Min Order ($)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={restForm.min_order_amount}
                  onChange={(e) => setRestForm({ ...restForm, min_order_amount: Number(e.target.value) })}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Restaurant Cover Image
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={restForm.image_url}
                  onChange={(e) => setRestForm({ ...restForm, image_url: e.target.value })}
                  className="flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cream-200 hover:bg-cream-300 text-xs font-bold text-charcoal-900">
                  <Upload className="h-4 w-4" />
                  {uploadingImg ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadImage(e.target.files?.[0], (url) =>
                        setRestForm((prev) => ({ ...prev, image_url: url, banner_url: url }))
                      )
                    }
                  />
                </label>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm"
          >
            Save Profile Settings
          </button>
        </form>
      )}

      {/* Food Item Add/Edit Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl border border-cream-200 max-h-[90vh] overflow-y-auto">
            <h3 className="font-display font-bold text-xl text-charcoal-900 mb-4">
              {editingItem ? 'Edit Dish' : 'Add New Dish'}
            </h3>
            <form onSubmit={handleSaveItem} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    value={itemForm.name}
                    onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={itemForm.category_id}
                    onChange={(e) => setItemForm({ ...itemForm, category_id: e.target.value })}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                    required
                  >
                    {foodCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                    Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.50"
                    value={itemForm.price}
                    onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                    Upload Food Image
                  </label>
                  <label className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-cream-300 bg-cream-100 hover:bg-cream-200 text-xs font-bold text-charcoal-800">
                    <Upload className="h-4 w-4 text-coral-500" />
                    {uploadingImg ? 'Uploading...' : 'Choose Image File'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e.target.files?.[0], (url) =>
                          setItemForm((prev) => ({ ...prev, image_url: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Image URL (auto-filled on upload)
                </label>
                <input
                  type="text"
                  value={itemForm.image_url}
                  onChange={(e) => setItemForm({ ...itemForm, image_url: e.target.value })}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-charcoal-800">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={itemForm.is_veg}
                    onChange={(e) => setItemForm({ ...itemForm, is_veg: e.target.checked })}
                    className="accent-emerald-600"
                  />
                  Vegetarian
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={itemForm.is_available}
                    onChange={(e) => setItemForm({ ...itemForm, is_available: e.target.checked })}
                    className="accent-coral-500"
                  />
                  Available Now
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={itemForm.is_popular}
                    onChange={(e) => setItemForm({ ...itemForm, is_popular: e.target.checked })}
                    className="accent-coral-500"
                  />
                  Mark as Popular
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-cream-100">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-charcoal-700 hover:bg-cream-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-xs font-bold"
                >
                  {editingItem ? 'Update Dish' : 'Add Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
