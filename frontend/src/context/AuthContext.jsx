import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cravecraft_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [restaurant, setRestaurant] = useState(() => {
    try {
      const saved = localStorage.getItem('cravecraft_owner_restaurant')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  const syncSession = useCallback((userData, restData, token) => {
    if (token) {
      localStorage.setItem('cravecraft_token', token)
    }
    if (userData) {
      localStorage.setItem('cravecraft_user', JSON.stringify(userData))
      setUser(userData)
    } else {
      localStorage.removeItem('cravecraft_user')
      setUser(null)
    }
    if (restData) {
      localStorage.setItem('cravecraft_owner_restaurant', JSON.stringify(restData))
      setRestaurant(restData)
    } else {
      localStorage.removeItem('cravecraft_owner_restaurant')
      setRestaurant(null)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('cravecraft_token')
    syncSession(null, null, null)
  }, [syncSession])

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('cravecraft_token')
    if (!token) {
      setLoading(false)
      return null
    }
    try {
      const { data } = await authAPI.me()
      syncSession(data.user, data.restaurant, null)
      return data
    } catch {
      logout()
      return null
    } finally {
      setLoading(false)
    }
  }, [logout, syncSession])

  useEffect(() => {
    refreshMe()
  }, [refreshMe])

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials)
    syncSession(data.user, data.restaurant, data.token)
    return data
  }

  const register = async (payload) => {
    const { data } = await authAPI.register(payload)
    syncSession(data.user, data.restaurant, data.token)
    return data
  }

  const updateLocalUser = (userData) => {
    localStorage.setItem('cravecraft_user', JSON.stringify(userData))
    setUser(userData)
  }

  const updateLocalRestaurant = (restData) => {
    if (restData) {
      localStorage.setItem('cravecraft_owner_restaurant', JSON.stringify(restData))
    } else {
      localStorage.removeItem('cravecraft_owner_restaurant')
    }
    setRestaurant(restData)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        restaurant,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshMe,
        updateLocalUser,
        updateLocalRestaurant,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
