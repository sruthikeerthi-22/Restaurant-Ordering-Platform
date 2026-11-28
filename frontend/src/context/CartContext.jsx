import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(null)
const TAX_RATE = 0.08

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('cravecraft_cart')
      return saved ? JSON.parse(saved) : { restaurant: null, items: [] }
    } catch {
      return { restaurant: null, items: [] }
    }
  })

  // Holds { restaurant, item, quantity } if user attempts to add from a different restaurant
  const [conflictPrompt, setConflictPrompt] = useState(null)

  useEffect(() => {
    localStorage.setItem('cravecraft_cart', JSON.stringify(cart))
  }, [cart])

  const addItem = (restaurant, item, quantity = 1) => {
    if (!item.is_available || !restaurant.is_open) return false

    if (cart.restaurant && cart.items.length > 0 && cart.restaurant.id !== restaurant.id) {
      setConflictPrompt({ restaurant, item, quantity })
      return false
    }

    setCart((prev) => {
      const existing = prev.items.find((i) => i.id === item.id)
      const nextItems = existing
        ? prev.items.map((i) =>
            i.id === item.id ? { ...i, quantity: Math.min(50, i.quantity + quantity) } : i
          )
        : [
            ...prev.items,
            {
              id: item.id,
              name: item.name,
              price: Number(item.price),
              image_url: item.image_url,
              is_veg: item.is_veg,
              quantity,
            },
          ]
      return {
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          delivery_fee: Number(restaurant.delivery_fee || 0),
          min_order_amount: Number(restaurant.min_order_amount || 0),
          delivery_time_min: restaurant.delivery_time_min,
          delivery_time_max: restaurant.delivery_time_max,
          image_url: restaurant.image_url,
        },
        items: nextItems,
      }
    })
    return true
  }

  const confirmReplaceCart = () => {
    if (!conflictPrompt) return
    const { restaurant, item, quantity } = conflictPrompt
    setCart({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        delivery_fee: Number(restaurant.delivery_fee || 0),
        min_order_amount: Number(restaurant.min_order_amount || 0),
        delivery_time_min: restaurant.delivery_time_min,
        delivery_time_max: restaurant.delivery_time_max,
        image_url: restaurant.image_url,
      },
      items: [
        {
          id: item.id,
          name: item.name,
          price: Number(item.price),
          image_url: item.image_url,
          is_veg: item.is_veg,
          quantity,
        },
      ],
    })
    setConflictPrompt(null)
  }

  const cancelReplaceCart = () => setConflictPrompt(null)

  const updateQuantity = (itemId, delta) => {
    setCart((prev) => {
      const nextItems = prev.items
        .map((item) =>
          item.id === itemId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      }
    })
  }

  const removeItem = (itemId) => {
    setCart((prev) => {
      const nextItems = prev.items.filter((item) => item.id !== itemId)
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      }
    })
  }

  const clearCart = () => {
    setCart({ restaurant: null, items: [] })
  }

  const totalCount = cart.items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = Number(
    cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  )
  const deliveryFee = cart.items.length > 0 && cart.restaurant ? Number(cart.restaurant.delivery_fee) : 0
  const taxAmount = Number((subtotal * TAX_RATE).toFixed(2))
  const totalAmount = Number((subtotal + deliveryFee + taxAmount).toFixed(2))

  return (
    <CartContext.Provider
      value={{
        cart,
        restaurant: cart.restaurant,
        items: cart.items,
        totalCount,
        subtotal,
        deliveryFee,
        taxAmount,
        totalAmount,
        conflictPrompt,
        addItem,
        confirmReplaceCart,
        cancelReplaceCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
