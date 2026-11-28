import { useState, useEffect } from 'react'
import { MapPin, X } from 'lucide-react'
import { useLocation } from '../context/LocationContext'

const PRESET_LOCATIONS = [
  'Downtown Austin, TX',
  'South Congress, Austin, TX',
  'East 6th Street, Austin, TX',
  'Barton Springs, Austin, TX',
]

export default function LocationModal() {
  const { location, setLocation, isModalOpen, closeLocationModal } = useLocation()
  const [inputValue, setInputValue] = useState(location)

  useEffect(() => {
    setInputValue(location)
  }, [location, isModalOpen])

  if (!isModalOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (inputValue.trim()) {
      setLocation(inputValue)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-cream-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-coral-50 text-coral-600 flex items-center justify-center">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-charcoal-900">
                Delivery Location
              </h3>
              <p className="text-xs text-charcoal-500">
                Enter your neighborhood or street address
              </p>
            </div>
          </div>
          <button
            onClick={closeLocationModal}
            className="p-1.5 rounded-lg text-charcoal-500 hover:bg-cream-100"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
              Street, Neighborhood, or City
            </label>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g. 742 Evergreen Terrace, Austin"
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-coral-500/30 focus:border-coral-500"
              required
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-charcoal-500 mb-2">Popular Areas</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_LOCATIONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLocation(preset)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    location === preset
                      ? 'bg-coral-50 border-coral-300 text-coral-700 font-semibold'
                      : 'bg-cream-50 border-cream-300 text-charcoal-700 hover:border-coral-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeLocationModal}
              className="px-4 py-2 rounded-xl text-sm font-medium text-charcoal-700 hover:bg-cream-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-coral-500 hover:bg-coral-600 text-white transition-colors"
            >
              Save Location
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
