import { useEffect, useState, useCallback } from 'react'
import {
  ShieldCheck,
  Users,
  Store,
  ClipboardList,
  DollarSign,
  Clock,
  Activity,
  Check,
  X,
  Star,
  Search,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { adminAPI, getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import StatusBadge from '../components/StatusBadge'

const ALL_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
]

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth()
  const { showToast } = useToast()

  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [dashboard, setDashboard] = useState(null)

  const [restaurants, setRestaurants] = useState([])
  const [restFilter, setRestFilter] = useState('all')

  const [users, setUsers] = useState([])
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('all')

  const [orders, setOrders] = useState([])
  const [orderStatusFilter, setOrderStatusFilter] = useState('All')

  const [activityLogs, setActivityLogs] = useState([])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [dashRes, restRes, userRes, ordRes, actRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.getRestaurants(),
        adminAPI.getUsers(),
        adminAPI.getOrders(),
        adminAPI.getActivity(),
      ])
      setDashboard(dashRes.data)
      setRestaurants(restRes.data.restaurants || [])
      setUsers(userRes.data.users || [])
      setOrders(ordRes.data.orders || [])
      setActivityLogs(actRes.data.activity || [])
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load admin console'), 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleApproval = async (id, decision) => {
    try {
      await adminAPI.updateRestaurantApproval(id, decision)
      showToast(`Restaurant ${decision}`)
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update approval'), 'error')
    }
  }

  const handleToggleRestActive = async (id) => {
    try {
      await adminAPI.toggleRestaurantActive(id)
      showToast('Restaurant active status updated')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update restaurant'), 'error')
    }
  }

  const handleToggleFeatured = async (id) => {
    try {
      await adminAPI.toggleRestaurantFeatured(id)
      showToast('Featured status updated')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to toggle featured'), 'error')
    }
  }

  const handleToggleUserActive = async (id) => {
    try {
      await adminAPI.toggleUserActive(id)
      showToast('User account status updated')
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to toggle user account'), 'error')
    }
  }

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    try {
      await adminAPI.updateOrderStatus(orderId, nextStatus)
      showToast(`Order updated to ${nextStatus}`)
      loadAll()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update order'), 'error')
    }
  }

  if (loading && !dashboard) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-4">
        <div className="h-28 rounded-3xl bg-cream-200 animate-pulse" />
        <div className="h-80 rounded-3xl bg-cream-200 animate-pulse" />
      </div>
    )
  }

  const { stats, revenue_chart, top_restaurants } = dashboard || {}

  const filteredRestaurants = restaurants.filter(
    (r) => restFilter === 'all' || r.approval_status === restFilter
  )

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase()
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    }
    return true
  })

  const filteredOrders = orders.filter(
    (o) => orderStatusFilter === 'All' || o.status === orderStatusFilter
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Admin Header */}
      <div className="bg-charcoal-900 text-white rounded-3xl p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-coral-500 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-2xl">Platform Admin Console</h1>
            <p className="text-xs text-cream-300 mt-0.5">
              Monitor revenue, approve kitchens, manage accounts, and oversee all orders.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'restaurants', label: `Restaurants (${stats?.pending_approvals || 0} pending)` },
            { id: 'users', label: `Users (${stats?.total_users || 0})` },
            { id: 'orders', label: `Orders (${stats?.total_orders || 0})` },
            { id: 'activity', label: 'Activity Log' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                tab === item.id
                  ? 'bg-coral-500 text-white'
                  : 'bg-white/10 text-cream-200 hover:bg-white/20'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex justify-between text-xs font-semibold text-charcoal-500">
                <span>Total Revenue</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="font-display font-extrabold text-2xl text-charcoal-900 mt-2">
                ${Number(stats.total_revenue).toFixed(2)}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex justify-between text-xs font-semibold text-charcoal-500">
                <span>Total Orders</span>
                <ClipboardList className="h-4 w-4 text-coral-500" />
              </div>
              <p className="font-display font-extrabold text-2xl text-charcoal-900 mt-2">
                {stats.total_orders}
              </p>
              <p className="text-[11px] text-charcoal-500 mt-0.5">{stats.delivered_orders} delivered</p>
            </div>

            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex justify-between text-xs font-semibold text-charcoal-500">
                <span>Total Restaurants</span>
                <Store className="h-4 w-4 text-blue-600" />
              </div>
              <p className="font-display font-extrabold text-2xl text-charcoal-900 mt-2">
                {stats.total_restaurants}
              </p>
              <p className="text-[11px] text-charcoal-500 mt-0.5">{stats.approved_restaurants} approved</p>
            </div>

            <div
              onClick={() => {
                setRestFilter('pending')
                setTab('restaurants')
              }}
              className="cursor-pointer bg-amber-50 rounded-2xl border border-amber-200 p-5 shadow-card hover:border-amber-400 transition-colors"
            >
              <div className="flex justify-between text-xs font-semibold text-amber-800">
                <span>Pending Approvals</span>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="font-display font-extrabold text-2xl text-amber-900 mt-2">
                {stats.pending_approvals}
              </p>
              <p className="text-[11px] text-amber-700 mt-0.5">Click to review →</p>
            </div>

            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card">
              <div className="flex justify-between text-xs font-semibold text-charcoal-500">
                <span>Total Users</span>
                <Users className="h-4 w-4 text-purple-600" />
              </div>
              <p className="font-display font-extrabold text-2xl text-charcoal-900 mt-2">
                {stats.total_users}
              </p>
              <p className="text-[11px] text-charcoal-500 mt-0.5">
                {stats.total_customers} customers · {stats.total_owners} owners
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-cream-200 p-6 shadow-card">
              <h3 className="font-display font-bold text-lg text-charcoal-900 mb-4">
                7-Day Platform Revenue
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenue_chart}>
                    <defs>
                      <linearGradient id="adminRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF5A36" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#FF5A36" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DC" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6B6875' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6B6875' }} />
                    <Tooltip formatter={(val) => [`$${Number(val).toFixed(2)}`, 'Revenue']} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#FF5A36"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#adminRevGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-cream-200 p-6 shadow-card">
              <h3 className="font-display font-bold text-lg text-charcoal-900 mb-4">
                Top Restaurants by Revenue
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top_restaurants} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DC" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#6B6875' }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 11, fill: '#1E1E24' }}
                    />
                    <Tooltip formatter={(val) => [`$${Number(val).toFixed(2)}`, 'Revenue']} />
                    <Bar dataKey="revenue" fill="#1E1E24" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: RESTAURANTS & APPROVALS */}
      {tab === 'restaurants' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'pending', 'approved', 'rejected'].map((st) => (
              <button
                key={st}
                onClick={() => setRestFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border ${
                  restFilter === st
                    ? 'bg-charcoal-900 text-white border-charcoal-900'
                    : 'bg-white text-charcoal-700 border-cream-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-cream-200 shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-50 border-b border-cream-200 text-xs font-bold uppercase text-charcoal-500">
                <tr>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Approval</th>
                  <th className="px-4 py-3">Orders / Revenue</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100">
                {filteredRestaurants.map((r) => (
                  <tr key={r.id} className="hover:bg-cream-50/50">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-charcoal-900">{r.name}</p>
                      <p className="text-xs text-charcoal-500">
                        {r.category_name} · {r.city}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-charcoal-800">{r.owner_name}</p>
                      <p className="text-charcoal-500">{r.owner_email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.approval_status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-bold text-charcoal-900">{r.orders_count} orders</p>
                      <p className="text-charcoal-500">${Number(r.revenue).toFixed(2)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-xs font-bold ${
                          r.is_active ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {r.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {r.approval_status !== 'approved' && (
                          <button
                            onClick={() => handleApproval(r.id, 'approved')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                        {r.approval_status !== 'rejected' && (
                          <button
                            onClick={() => handleApproval(r.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleFeatured(r.id)}
                          className={`p-1.5 rounded-lg border text-xs ${
                            r.is_featured
                              ? 'bg-amber-50 border-amber-300 text-amber-600'
                              : 'bg-cream-50 border-cream-200 text-charcoal-400'
                          }`}
                          title="Toggle featured"
                        >
                          <Star className={`h-3.5 w-3.5 ${r.is_featured ? 'fill-amber-500' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleToggleRestActive(r.id)}
                          className="px-2.5 py-1 rounded-lg border border-cream-300 text-xs font-semibold hover:bg-cream-100"
                        >
                          {r.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative max-w-sm flex-1">
              <Search className="h-4 w-4 text-charcoal-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name or email..."
                className="w-full rounded-xl border border-cream-300 bg-white pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              {['all', 'customer', 'owner', 'admin'].map((r) => (
                <button
                  key={r}
                  onClick={() => setUserRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize border ${
                    userRoleFilter === r
                      ? 'bg-charcoal-900 text-white border-charcoal-900'
                      : 'bg-white text-charcoal-700 border-cream-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-cream-200 shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-50 border-b border-cream-200 text-xs font-bold uppercase text-charcoal-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Account State</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-charcoal-900">{u.name}</p>
                      <p className="text-xs text-charcoal-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-cream-100 text-charcoal-800 text-xs font-semibold capitalize">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-charcoal-700">
                      {u.orders_count}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-bold ${
                          u.is_active ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.id !== currentUser?.id ? (
                        <button
                          onClick={() => handleToggleUserActive(u.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                            u.is_active
                              ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-xs text-charcoal-400">Current Admin</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: ALL ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['All', ...ALL_STATUSES].map((st) => (
              <button
                key={st}
                onClick={() => setOrderStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  orderStatusFilter === st
                    ? 'bg-coral-500 text-white border-coral-500'
                    : 'bg-white text-charcoal-700 border-cream-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-cream-200 shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-50 border-b border-cream-200 text-xs font-bold uppercase text-charcoal-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100">
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-charcoal-900 text-xs">{o.order_number}</p>
                      <p className="text-[11px] text-charcoal-500">
                        {o.created_at ? new Date(o.created_at).toLocaleString() : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">{o.customer_name}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{o.restaurant_name}</td>
                    <td className="px-4 py-3 font-bold">${Number(o.total_amount).toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <select
                        value={o.status}
                        onChange={(e) => handleOrderStatusChange(o.id, e.target.value)}
                        className="rounded-lg border border-cream-300 bg-cream-50 px-2.5 py-1 text-xs font-semibold"
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: PLATFORM ACTIVITY */}
      {tab === 'activity' && (
        <div className="bg-white rounded-2xl border border-cream-200 p-6 shadow-card space-y-4">
          <h2 className="font-display font-bold text-lg text-charcoal-900 flex items-center gap-2">
            <Activity className="h-5 w-5 text-coral-500" /> Recent Platform Activity
          </h2>
          <div className="divide-y divide-cream-100">
            {activityLogs.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-md bg-cream-100 text-[10px] font-bold uppercase text-charcoal-700 mr-2">
                    {log.actor_role}
                  </span>
                  <span className="text-charcoal-800 font-medium">{log.details}</span>
                </div>
                <span className="text-xs text-charcoal-500 shrink-0">
                  {log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
