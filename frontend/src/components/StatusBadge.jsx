const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
  Preparing: 'bg-orange-50 text-orange-800 border-orange-200',
  'Ready for Pickup': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Out for Delivery': 'bg-purple-50 text-purple-800 border-purple-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-800 border-red-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200',
}

export default function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-cream-200 text-charcoal-800 border-cream-300'
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${style} ${className}`}
    >
      {status}
    </span>
  )
}
