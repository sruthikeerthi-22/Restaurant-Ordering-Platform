import { createContext, useContext, useState } from 'react'

const LocationContext = createContext(null)

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(() => {
    return localStorage.getItem('cravecraft_location') || 'Downtown Austin, TX'
  })
  const [isModalOpen, setIsModalOpen] = useState(false)

  const setLocation = (nextLocation) => {
    const cleaned = (nextLocation || '').trim()
    if (!cleaned) return
    setLocationState(cleaned)
    localStorage.setItem('cravecraft_location', cleaned)
    setIsModalOpen(false)
  }

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        isModalOpen,
        openLocationModal: () => setIsModalOpen(true),
        closeLocationModal: () => setIsModalOpen(false),
      }}
    >
      {children}
    </LocationContext.Provider>
  )
}

export const useLocation = () => useContext(LocationContext)
