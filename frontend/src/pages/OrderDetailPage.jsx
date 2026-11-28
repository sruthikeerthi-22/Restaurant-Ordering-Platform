import { useEffect, useState, useCallback } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ChefHat,
  PackageCheck,
  Bike,
  Home,
  XCircle,
  Star,
  MapPin,
  RefreshCw,
} from 'lucide-react'
import { ordersAPI, getErrorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import StatusBadge from '../components/StatusBadge'

const TRACKING_STEPS = [
  { key: 'Pending', label: 'Order Placed', icon: Clock },
  { key: 'Confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'Preparing', label: 'Preparing', icon: ChefHat },
  { key: 'Ready for Pickup', label: 'Ready', icon: PackageCheck },
  { key: 'Out for Delivery', label: 'On the Way', icon: Bike },
  { key: 'Delivered', label: 'Delivered', icon: Home },
]

export default function OrderDetailPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { showToast } = useToast()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState(false)

  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const justPlaced = searchParams.get('placed') === '1'

  const loadOrder = useCallback(async () => {
    try {
      const { data } = await ordersAPI.getOrderDetail(id)
      setOrder(data.order)
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load order'), 'error')
    } finally {
      setLoading(false)
    }
  }, [id, showToast])

  useEffect(() => {
    loadOrder()
    const interval = setInterval(() => {
      loadOrder()
    }, 12000)
    return () => clearInterval(interval)
  }, [loadOrder])

  const handleCancel = async () => {
    setCancelling(true)
    try {
      const { data } = await ordersAPI.cancelOrder(order.id)
      setOrder(data.order)
      showToast('Order cancelled')
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to cancel order'), 'error')
    } finally {
      setCancelling(false)
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    setSubmittingReview(true)
    try {
      const { data } = await ordersAPI.submitReview(order.id, { rating, comment })
      setOrder(data.order)
      showToast('Thank you for rating your order!')
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to submit review'), 'error')
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
        <div className="h-44 rounded-3xl bg-cream-200 animate-pulse" />
        <div className="h-64 rounded-3xl bg-cream-200 animate-pulse" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-3">
        <h2 className="font-display font-bold text-2xl">Order not found</h2>
        <Link to="/orders" className="text-coral-600 font-semibold hover:underline">
          Back to My Orders
        </Link>
      </div>
    )
  }

  const activeStepIndex = TRACKING_STEPS.findIndex((s) => s.key === order.status)

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal-700 hover:text-coral-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Orders
        </Link>
        <button
          onClick={loadOrder}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-600 hover:text-coral-600 bg-white border border-cream-200 px-3 py-1.5 rounded-full"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
        </button>
      </div>

      {justPlaced && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display font-bold text-lg text-emerald-900">
              Order Confirmed! ({order.order_number})
            </h2>
            <p className="text-sm text-emerald-800 mt-0.5">
              Your order has been sent to {order.restaurant_name}. You can follow live preparation and delivery updates right here.
            </p>
          </div>
        </div>
      )}

      {/* Tracking Card */}
      <div className="bg-white rounded-3xl border border-cream-200 p-6 shadow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-100 pb-4">
          <div>
            <p className="text-xs font-semibold text-charcoal-500">{order.order_number}</p>
            <h1 className="font-display font-extrabold text-2xl text-charcoal-900 mt-0.5">
              {order.restaurant_name}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={order.status} className="text-sm px-3.5 py-1" />
            {order.status === 'Pending' && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
          </div>
        </div>

        {order.status === 'Cancelled' ? (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center gap-3 text-red-800">
            <XCircle className="h-6 w-6 shrink-0" />
            <div>
              <p className="font-bold text-sm">This order was cancelled</p>
              <p className="text-xs opacity-80">
                {order.payment?.payment_status === 'refunded'
                  ? 'Demo payment has been marked as refunded.'
                  : 'No charge was finalized.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            {TRACKING_STEPS.map((step, idx) => {
              const Icon = step.icon
              const isDone = idx <= activeStepIndex
              const isCurrent = idx === activeStepIndex
              return (
                <div
                  key={step.key}
                  className={`rounded-2xl p-3 border text-center flex flex-col items-center gap-1.5 transition-all ${
                    isCurrent
                      ? 'bg-coral-50 border-coral-300 text-coral-700 shadow-xs'
                      : isDone
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-700'
                      : 'bg-cream-50 border-cream-200 text-charcoal-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-[11px] font-bold leading-tight">{step.label}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Details & Receipt */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-4">
          <h3 className="font-display font-bold text-lg text-charcoal-900">Items Ordered</h3>
          <div className="divide-y divide-cream-100">
            {order.items.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-charcoal-900">{item.quantity}×</span>{' '}
                  <span className="text-charcoal-800">{item.name}</span>
                </div>
                <span className="font-semibold text-charcoal-900">
                  ${Number(item.total_price).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-cream-200 space-y-1.5 text-sm">
            <div className="flex justify-between text-charcoal-600">
              <span>Subtotal</span>
              <span>${Number(order.subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-charcoal-600">
              <span>Delivery Fee</span>
              <span>${Number(order.delivery_fee).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-charcoal-600">
              <span>Taxes</span>
              <span>${Number(order.tax_amount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-display font-extrabold text-lg text-charcoal-900 pt-2 border-t border-cream-100">
              <span>Total Paid</span>
              <span className="text-coral-600">${Number(order.total_amount).toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-3">
            <h3 className="font-display font-bold text-base text-charcoal-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-coral-500" /> Delivery & Payment
            </h3>
            <div className="text-xs text-charcoal-700 space-y-2">
              <div>
                <p className="font-semibold text-charcoal-500 uppercase tracking-wider text-[10px]">
                  Address
                </p>
                <p className="mt-0.5">{order.delivery_address}</p>
              </div>
              {order.notes && (
                <div>
                  <p className="font-semibold text-charcoal-500 uppercase tracking-wider text-[10px]">
                    Order Notes
                  </p>
                  <p className="mt-0.5">{order.notes}</p>
                </div>
              )}
              <div>
                <p className="font-semibold text-charcoal-500 uppercase tracking-wider text-[10px]">
                  Payment
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-semibold">
                    {order.payment?.payment_method === 'demo_online'
                      ? 'Demo Online Payment'
                      : 'Cash on Delivery'}
                  </span>
                  {order.payment && <StatusBadge status={order.payment.payment_status} />}
                </div>
                {order.payment?.transaction_ref && (
                  <p className="text-[11px] text-charcoal-500 mt-1">
                    Ref: {order.payment.transaction_ref}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Review Box for Delivered Orders */}
          {order.status === 'Delivered' && (
            <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-3">
              <h3 className="font-display font-bold text-base text-charcoal-900 flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
                {order.review ? 'Your Rating & Review' : 'Rate Your Meal'}
              </h3>

              {order.review ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < order.review.rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-cream-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-charcoal-700">{order.review.comment || 'No comment left.'}</p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-3">
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setRating(starVal)}
                        className="p-1"
                        aria-label={`Rate ${starVal} stars`}
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            starVal <= rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-cream-300 hover:text-amber-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="How was the food quality, packaging, and delivery?"
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm focus:outline-none focus:border-coral-500"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full py-2.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
