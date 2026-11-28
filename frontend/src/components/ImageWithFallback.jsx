import { useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'

export default function ImageWithFallback({
  src,
  alt = 'Food image',
  className = '',
  fallbackClassName = '',
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-cream-200 text-charcoal-500 ${className} ${fallbackClassName}`}
      >
        <UtensilsCrossed className="h-7 w-7 opacity-40 mb-1" />
        <span className="text-[11px] font-medium opacity-60 px-2 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
