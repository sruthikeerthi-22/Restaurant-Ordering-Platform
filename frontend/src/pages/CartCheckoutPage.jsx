import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  MapPin,
  CreditCard,
  Banknote,
  ArrowRight,
  ShieldCheck,
  Store,
} from 'lucide-react'
import { customerAPI, ordersAPI, getErrorMessage } from '../services/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import ImageWithFallback from '../components/ImageWithFallback'

export default function CartCheckoutPage() {
  const {
    restaurant,
    items,
    subtotal,
    deliveryFee,
    taxAmount,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart()
  const { user, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [addresses, setAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [useNewAddress, setUseNewAddress] = useState(false)
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    street: '',
    city: 'Austin',
    state: 'TX',
    postal_code: '',
    delivery_instructions: '',
    save_address: true,
  })
  const [paymentMethod, setPaymentMethod] = useState('demo_online')
  const [demoChannel, setDemoChannel] = useState('upi')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isAuthenticated && user?.role === 'customer') {
      customerAPI
        .getAddresses()
        .then(({ data }) => {
          const list = data.addresses || []
          setAddresses(list)
          if (list.length > 0) {
            const def = list.find((a) => a.is_default) || list[0]
            setSelectedAddressId(String(def.id))
            setUseNewAddress(false)
          } else {
            setUseNewAddress(true)
          }
        })
        .catch(() => {})
    }
  }, [isAuthenticated, user])

  const minOrderMet = restaurant ? subtotal >= Number(restaurant.min_order_amount || 0) : true

  const handlePlaceOrder = async (e) => {
    e.preventDefault()

    if (!isAuthenticated) {
      showToast('Please sign in to place your order', 'info')
      navigate('/login', { state: { from: '/cart' } })
      return
    }
    if (user.role !== 'customer') {
      showToast('Only customer accounts can place food orders', 'error')
      return
    }
    if (!minOrderMet) {
      showToast(
        `Minimum order for ${restaurant.name} is $${Number(restaurant.min_order_amount).toFixed(2)}`,
        'error'
      )
      return
    }

    const payload = {
      restaurant_id: restaurant.id,
      items: items.map((i) => ({ food_item_id: i.id, quantity: i.quantity })),
      payment_method: paymentMethod,
      notes,
    }

    if (useNewAddress || addresses.length === 0) {
      if (!newAddress.street.trim() || !newAddress.city.trim() || !newAddress.state.trim() || !newAddress.postal_code.trim()) {
        showToast('Please fill in all required delivery address fields', 'error')
        return
      }
      payload.delivery_address = newAddress
    } else {
      if (!selectedAddressId) {
        showToast('Please select a delivery address', 'error')
        return
      }
      payload.address_id = Number(selectedAddressId)
    }

    setSubmitting(true)
    try {
      const { data } = await ordersAPI.createOrder(payload)
      clearCart()
      showToast('Order placed successfully!')
      navigate(`/orders/${data.order.id}?placed=1`)
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to place order'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0 || !restaurant) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="h-16 w-16 rounded-3xl bg-coral-50 text-coral-500 flex items-center justify-center mx-auto">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="font-display font-extrabold text-3xl text-charcoal-900">
          Your cart is empty
        </h1>
        <p className="text-sm text-charcoal-600 max-w-md mx-auto">
          Looks like you haven’t added any dishes yet. Browse our curated local kitchens to start an order.
        </p>
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-semibold text-sm transition-colors"
        >
          Browse Restaurants <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-charcoal-900">
            Cart & Checkout
          </h1>
          <p className="text-sm text-charcoal-600 mt-1">
            Ordering from{' '}
            <Link to={`/restaurants/${restaurant.id}`} className="font-semibold text-coral-600 hover:underline">
              {restaurant.name}
            </Link>
          </p>
        </div>
        <button
          onClick={clearCart}
          className="text-xs font-semibold text-red-600 hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Items, Address, Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Cart Items */}
          <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-cream-100 pb-3">
              <h2 className="font-display font-bold text-lg text-charcoal-900 flex items-center gap-2">
                <Store className="h-5 w-5 text-coral-500" />
                Order Items
              </h2>
              <Link
                to={`/restaurants/${restaurant.id}`}
                className="text-xs font-semibold text-coral-600 hover:underline"
              >
                + Add more items
              </Link>
            </div>

            <div className="divide-y divide-cream-100">
              {items.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-cream-200 shrink-0">
                      <ImageWithFallback
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-charcoal-900 truncate">{item.name}</p>
                      <p className="text-xs text-charcoal-500">${item.price.toFixed(2)} each</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="inline-flex items-center gap-2 bg-cream-100 rounded-xl px-2 py-1 border border-cream-200">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="p-1 text-charcoal-700 hover:text-coral-600"
                        aria-label="Decrease"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-xs font-bold min-w-[16px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="p-1 text-charcoal-700 hover:text-coral-600"
                        aria-label="Increase"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="font-bold text-sm text-charcoal-900 w-16 text-right">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-charcoal-400 hover:text-red-600 transition-colors"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Address */}
          <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-charcoal-900 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-coral-500" />
                Delivery Address
              </h2>
              {addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUseNewAddress((prev) => !prev)}
                  className="text-xs font-semibold text-coral-600 hover:underline"
                >
                  {useNewAddress ? 'Choose Saved Address' : '+ Use New Address'}
                </button>
              )}
            </div>

            {!isAuthenticated ? (
              <div className="bg-cream-50 rounded-xl border border-cream-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-charcoal-700">
                  Sign in with your customer account to select a saved address and complete checkout.
                </p>
                <Link
                  to="/login"
                  state={{ from: '/cart' }}
                  className="px-4 py-2 rounded-xl bg-coral-500 text-white text-xs font-bold shrink-0 text-center"
                >
                  Sign In to Continue
                </Link>
              </div>
            ) : !useNewAddress && addresses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                      selectedAddressId === String(addr.id)
                        ? 'border-coral-500 bg-coral-50/40 ring-2 ring-coral-500/15'
                        : 'border-cream-200 hover:border-coral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-charcoal-900">
                        {addr.label}
                      </span>
                      <input
                        type="radio"
                        name="saved_address"
                        value={addr.id}
                        checked={selectedAddressId === String(addr.id)}
                        onChange={(e) => setSelectedAddressId(e.target.value)}
                        className="accent-coral-500"
                      />
                    </div>
                    <p className="text-xs text-charcoal-700 leading-relaxed">{addr.formatted}</p>
                  </label>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">Label</label>
                  <input
                    type="text"
                    value={newAddress.label}
                    onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                    placeholder="Home / Work"
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">Street Address *</label>
                  <input
                    type="text"
                    value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    placeholder="123 Main St, Apt 4B"
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">City *</label>
                  <input
                    type="text"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1">State *</label>
                    <input
                      type="text"
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1">Postal Code *</label>
                    <input
                      type="text"
                      value={newAddress.postal_code}
                      onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                      placeholder="78701"
                      className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                    Delivery Instructions (optional)
                  </label>
                  <input
                    type="text"
                    value={newAddress.delivery_instructions}
                    onChange={(e) => setNewAddress({ ...newAddress, delivery_instructions: e.target.value })}
                    placeholder="Gate code, drop-off preference..."
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Payment Options */}
          <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-card space-y-4">
            <h2 className="font-display font-bold text-lg text-charcoal-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-coral-500" />
              Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`cursor-pointer rounded-xl border p-4 flex items-start gap-3 transition-all ${
                  paymentMethod === 'demo_online'
                    ? 'border-coral-500 bg-coral-50/40 ring-2 ring-coral-500/15'
                    : 'border-cream-200 hover:border-coral-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="demo_online"
                  checked={paymentMethod === 'demo_online'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1 accent-coral-500"
                />
                <div>
                  <p className="font-bold text-sm text-charcoal-900">Demo Online Payment</p>
                  <p className="text-xs text-charcoal-500 mt-0.5">
                    Simulated instant checkout (no real card stored)
                  </p>
                </div>
              </label>

              <label
                className={`cursor-pointer rounded-xl border p-4 flex items-start gap-3 transition-all ${
                  paymentMethod === 'cod'
                    ? 'border-coral-500 bg-coral-50/40 ring-2 ring-coral-500/15'
                    : 'border-cream-200 hover:border-coral-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1 accent-coral-500"
                />
                <div>
                  <p className="font-bold text-sm text-charcoal-900 flex items-center gap-1.5">
                    <Banknote className="h-4 w-4 text-emerald-600" /> Cash on Delivery
                  </p>
                  <p className="text-xs text-charcoal-500 mt-0.5">
                    Pay cash or tap at your doorstep upon arrival
                  </p>
                </div>
              </label>
            </div>

            {paymentMethod === 'demo_online' && (
              <div className="rounded-xl bg-cream-50 border border-cream-200 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                  Local Demo Payment Simulation — real card details are never collected or saved.
                </div>
                <div className="flex gap-2">
                  {[
                    { id: 'upi', label: 'Demo UPI / Wallet' },
                    { id: 'card_sim', label: 'Simulated Test Token' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDemoChannel(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        demoChannel === opt.id
                          ? 'bg-charcoal-900 text-white border-charcoal-900'
                          : 'bg-white text-charcoal-700 border-cream-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-charcoal-600">
                  {demoChannel === 'upi'
                    ? 'Generates an instant local DEMO-TXN reference via simulated wallet authorization.'
                    : 'Authorizes a safe sandbox payment token without storing any sensitive financial info.'}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Kitchen / Delivery Notes (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Extra napkins, spice preference, allergies..."
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm focus:outline-none focus:border-coral-500"
              />
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-cream-200 p-6 shadow-card sticky top-24 space-y-5">
            <h2 className="font-display font-bold text-xl text-charcoal-900">
              Order Summary
            </h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-charcoal-700">
                <span>Subtotal</span>
                <span className="font-semibold">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-charcoal-700">
                <span>Delivery Fee</span>
                <span className="font-semibold">${deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-charcoal-700">
                <span>Estimated Taxes (8%)</span>
                <span className="font-semibold">${taxAmount.toFixed(2)}</span>
              </div>
              <div className="pt-3 border-t border-cream-200 flex justify-between items-center">
                <span className="font-display font-bold text-base text-charcoal-900">Total</span>
                <span className="font-display font-extrabold text-2xl text-coral-600">
                  ${totalAmount.toFixed(2)}
                </span>
              </div>
            </div>

            {!minOrderMet && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-medium text-amber-800">
                Add ${(Number(restaurant.min_order_amount) - subtotal).toFixed(2)} more to meet{' '}
                {restaurant.name}’s minimum order of ${Number(restaurant.min_order_amount).toFixed(2)}.
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !minOrderMet}
              className="w-full py-3.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? 'Placing Order...' : `Place Order · $${totalAmount.toFixed(2)}`}
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="text-[11px] text-charcoal-500 text-center">
              Estimated delivery in {restaurant.delivery_time_min}–{restaurant.delivery_time_max} minutes.
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}
