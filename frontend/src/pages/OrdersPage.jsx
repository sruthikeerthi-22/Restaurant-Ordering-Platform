import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, ArrowRight, Star, RefreshCw } from 'lucide-react'
import { ordersAPI, getErrorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import StatusBadge from '../components/StatusBadge'
import ImageWithFallback from '../components/ImageWithFallback'

export default function OrdersPage() {
  const { showToast } = useToast()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const { data } = await ordersAPI.getMyOrders()
      setOrders(data.orders || [])
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load orders'), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const filteredOrders = orders.filter((o) => {
    if (filter === 'Active') {
      return !['Delivered', 'Cancelled'].includes(o.status)
    }
    if (filter === 'Completed') return o.status === 'Delivered'
    if (filter === 'Cancelled') return o.status === 'Cancelled'
    return true
  })

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-charcoal-900">
            My Orders
          </h1>
          <p className="text-sm text-charcoal-600 mt-1">
            Track active deliveries, review past meals, and inspect receipts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['All', 'Active', 'Completed', 'Cancelled'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                filter === tab
                  ? 'bg-charcoal-900 text-white border-charcoal-900'
                  : 'bg-white text-charcoal-700 border-cream-300 hover:border-coral-400'
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            onClick={fetchOrders}
            className="p-2 rounded-full bg-white border border-cream-300 text-charcoal-700 hover:text-coral-600"
            title="Refresh orders"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-32 rounded-2xl bg-cream-200 animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-cream-200 p-12 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-coral-50 text-coral-500 flex items-center justify-center mx-auto">
            <Package className="h-6 w-6" />
          </div>
          <h3 className="font-display font-bold text-xl text-charcoal-900">
            No {filter !== 'All' ? filter.toLowerCase() : ''} orders found
          </h3>
          <p className="text-sm text-charcoal-500">
            Explore restaurants and place your next delicious order.
          </p>
          <Link
            to="/restaurants"
            className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl bg-coral-500 text-white text-sm font-semibold"
          >
            Explore Restaurants <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card hover:shadow-soft transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-cream-200 shrink-0">
                  <ImageWithFallback
                    src={order.restaurant_image}
                    alt={order.restaurant_name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-lg text-charcoal-900">
                      {order.restaurant_name}
                    </h3>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-xs text-charcoal-500">
                    {order.order_number} ·{' '}
                    {order.created_at ? new Date(order.created_at).toLocaleString() : ''}
                  </p>
                  <p className="text-sm text-charcoal-700">
                    {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <p className="font-display font-extrabold text-xl text-charcoal-900">
                  ${Number(order.total_amount).toFixed(2)}
                </p>
                <div className="flex items-center gap-2">
                  {order.status === 'Delivered' && !order.has_review && (
                    <Link
                      to={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100"
                    >
                      <Star className="h-3.5 w-3.5" /> Rate Order
                    </Link>
                  )}
                  <Link
                    to={`/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-xs font-bold transition-colors"
                  >
                    Track / Details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
