import { Link } from 'react-router-dom'
import { Clock, Star, Bike } from 'lucide-react'
import ImageWithFallback from './ImageWithFallback'

export default function RestaurantCard({ restaurant }) {
  return (
    <Link
      to={`/restaurants/${restaurant.id}`}
      className="group bg-white rounded-2xl border border-cream-200 overflow-hidden shadow-card hover:shadow-soft hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
    >
      <div className="relative h-48 overflow-hidden bg-cream-200">
        <ImageWithFallback
          src={restaurant.image_url}
          alt={restaurant.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {restaurant.is_featured && (
            <span className="bg-coral-500 text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
              Featured
            </span>
          )}
          {!restaurant.is_open && (
            <span className="bg-charcoal-900/85 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Currently Closed
            </span>
          )}
        </div>
        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-sm text-charcoal-900 text-xs font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-coral-500" />
          {restaurant.delivery_time_min}–{restaurant.delivery_time_max} min
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display font-bold text-lg text-charcoal-900 group-hover:text-coral-600 transition-colors line-clamp-1">
            {restaurant.name}
          </h3>
          <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-lg text-xs font-bold shrink-0">
            <Star className="h-3.5 w-3.5 fill-emerald-600 text-emerald-600" />
            <span>{restaurant.rating > 0 ? restaurant.rating.toFixed(1) : 'New'}</span>
          </div>
        </div>

        <p className="text-xs font-medium text-charcoal-500 mt-1">
          {restaurant.category_name} · {restaurant.price_tier} · {restaurant.city}
        </p>

        <p className="text-sm text-charcoal-700 mt-2 line-clamp-2 flex-1">
          {restaurant.description}
        </p>

        <div className="mt-4 pt-3 border-t border-cream-200 flex items-center justify-between text-xs text-charcoal-500">
          <span className="flex items-center gap-1.5 font-medium">
            <Bike className="h-3.5 w-3.5 text-coral-500" />
            ${Number(restaurant.delivery_fee).toFixed(2)} delivery
          </span>
          <span>
            {restaurant.review_count > 0
              ? `${restaurant.review_count} review${restaurant.review_count === 1 ? '' : 's'}`
              : 'Be first to review'}
          </span>
        </div>
      </div>
    </Link>
  )
}
