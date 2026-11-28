import { AlertTriangle } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'

export default function CartConflictModal() {
  const { cart, conflictPrompt, confirmReplaceCart, cancelReplaceCart } = useCart()
  const { showToast } = useToast()

  if (!conflictPrompt) return null

  const handleConfirm = () => {
    const restName = conflictPrompt.restaurant.name
    const itemName = conflictPrompt.item.name
    confirmReplaceCart()
    showToast(`Started a new cart from ${restName} with ${itemName}`)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-cream-200">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-lg text-charcoal-900">
              Replace items in your cart?
            </h3>
            <p className="text-sm text-charcoal-600 mt-1.5 leading-relaxed">
              Your cart currently has items from{' '}
              <span className="font-semibold text-charcoal-900">{cart.restaurant?.name}</span>.
              Orders can only contain dishes from one restaurant at a time. Clear your current
              cart and add <span className="font-semibold">{conflictPrompt.item.name}</span> from{' '}
              <span className="font-semibold text-charcoal-900">
                {conflictPrompt.restaurant.name}
              </span>
              ?
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 mt-6">
          <button
            onClick={cancelReplaceCart}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-charcoal-700 bg-cream-100 hover:bg-cream-200 transition-colors"
          >
            Keep Existing Cart
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-coral-500 hover:bg-coral-600 text-white transition-colors"
          >
            Start Fresh Cart
          </button>
        </div>
      </div>
    </div>
  )
}
