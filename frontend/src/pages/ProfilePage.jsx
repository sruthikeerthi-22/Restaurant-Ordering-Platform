import { useEffect, useState } from 'react'
import { User, MapPin, Plus, Trash2, Check, Edit2 } from 'lucide-react'
import { authAPI, customerAPI, getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function ProfilePage() {
  const { user, updateLocalUser } = useAuth()
  const { showToast } = useToast()

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    current_password: '',
    new_password: '',
  })
  const [savingProfile, setSavingProfile] = useState(false)

  const [addresses, setAddresses] = useState([])
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [editingAddrId, setEditingAddrId] = useState(null)
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    street: '',
    city: 'Austin',
    state: 'TX',
    postal_code: '',
    delivery_instructions: '',
    is_default: false,
  })

  const loadAddresses = async () => {
    try {
      const { data } = await customerAPI.getAddresses()
      setAddresses(data.addresses || [])
    } catch {
      showToast('Failed to load addresses', 'error')
    }
  }

  useEffect(() => {
    loadAddresses()
  }, [])

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const payload = {
        name: profileForm.name,
        phone: profileForm.phone,
      }
      if (profileForm.new_password) {
        payload.current_password = profileForm.current_password
        payload.new_password = profileForm.new_password
      }
      const { data } = await authAPI.updateProfile(payload)
      updateLocalUser(data.user)
      setProfileForm((prev) => ({ ...prev, current_password: '', new_password: '' }))
      showToast('Profile updated successfully')
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update profile'), 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  const openNewAddress = () => {
    setEditingAddrId(null)
    setAddrForm({
      label: 'Home',
      street: '',
      city: 'Austin',
      state: 'TX',
      postal_code: '',
      delivery_instructions: '',
      is_default: addresses.length === 0,
    })
    setShowAddrForm(true)
  }

  const openEditAddress = (addr) => {
    setEditingAddrId(addr.id)
    setAddrForm({
      label: addr.label,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      delivery_instructions: addr.delivery_instructions || '',
      is_default: addr.is_default,
    })
    setShowAddrForm(true)
  }

  const handleSaveAddress = async (e) => {
    e.preventDefault()
    try {
      if (editingAddrId) {
        await customerAPI.updateAddress(editingAddrId, addrForm)
        showToast('Address updated')
      } else {
        await customerAPI.createAddress(addrForm)
        showToast('Address added')
      }
      setShowAddrForm(false)
      loadAddresses()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save address'), 'error')
    }
  }

  const handleDeleteAddress = async (id) => {
    try {
      await customerAPI.deleteAddress(id)
      showToast('Address removed')
      loadAddresses()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete address'), 'error')
    }
  }

  const handleSetDefault = async (id) => {
    try {
      await customerAPI.updateAddress(id, { is_default: true })
      showToast('Default delivery address updated')
      loadAddresses()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update default address'), 'error')
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-3xl text-charcoal-900">
          Profile & Delivery Addresses
        </h1>
        <p className="text-sm text-charcoal-600 mt-1">
          Manage your account details, password, and saved delivery drop-off locations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Account Settings */}
        <form
          onSubmit={handleProfileSave}
          className="lg:col-span-5 bg-white rounded-2xl border border-cream-200 p-6 shadow-card space-y-4 h-fit"
        >
          <h2 className="font-display font-bold text-lg text-charcoal-900 flex items-center gap-2">
            <User className="h-5 w-5 text-coral-500" /> Personal Details
          </h2>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1">Email</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full rounded-xl border border-cream-200 bg-cream-100 px-3.5 py-2.5 text-sm text-charcoal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1">Full Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-coral-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1">Phone Number</label>
            <input
              type="text"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-coral-500"
            />
          </div>

          <div className="pt-3 border-t border-cream-100 space-y-3">
            <p className="text-xs font-bold text-charcoal-700">Change Password (optional)</p>
            <input
              type="password"
              value={profileForm.current_password}
              onChange={(e) => setProfileForm({ ...profileForm, current_password: e.target.value })}
              placeholder="Current password"
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
            />
            <input
              type="password"
              value={profileForm.new_password}
              onChange={(e) => setProfileForm({ ...profileForm, new_password: e.target.value })}
              placeholder="New password (min 6 chars)"
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>

        {/* Address Book */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-charcoal-900 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-coral-500" /> Saved Delivery Addresses
            </h2>
            <button
              onClick={openNewAddress}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-charcoal-900 hover:bg-charcoal-800 text-white text-xs font-bold transition-colors"
            >
              <Plus className="h-4 w-4" /> Add Address
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleSaveAddress}
              className="bg-white rounded-2xl border border-coral-200 p-5 shadow-card space-y-3"
            >
              <h3 className="font-display font-bold text-base text-charcoal-900">
                {editingAddrId ? 'Edit Address' : 'Add New Address'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  placeholder="Label (Home, Work)"
                  className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                  required
                />
                <input
                  type="text"
                  value={addrForm.street}
                  onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                  placeholder="Street & Apt"
                  className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                  required
                />
                <input
                  type="text"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  placeholder="City"
                  className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    placeholder="State"
                    className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="text"
                    value={addrForm.postal_code}
                    onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })}
                    placeholder="Postal Code"
                    className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <input
                  type="text"
                  value={addrForm.delivery_instructions}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, delivery_instructions: e.target.value })
                  }
                  placeholder="Delivery instructions (optional)"
                  className="sm:col-span-2 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-charcoal-700">
                <input
                  type="checkbox"
                  checked={addrForm.is_default}
                  onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })}
                  className="accent-coral-500"
                />
                Set as default delivery address
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddrForm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-charcoal-700 hover:bg-cream-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-xs font-bold"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-cream-200 p-8 text-center text-sm text-charcoal-500">
              No saved addresses yet. Add your first delivery address above.
            </div>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-white rounded-2xl border border-cream-200 p-4 shadow-card flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm text-charcoal-900">
                        {addr.label}
                      </span>
                      {addr.is_default && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-charcoal-700 mt-1">{addr.formatted}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!addr.is_default && (
                      <button
                        onClick={() => handleSetDefault(addr.id)}
                        className="p-2 rounded-lg text-charcoal-500 hover:text-emerald-600 hover:bg-emerald-50"
                        title="Set as default"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => openEditAddress(addr)}
                      className="p-2 rounded-lg text-charcoal-500 hover:text-coral-600 hover:bg-coral-50"
                      title="Edit address"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="p-2 rounded-lg text-charcoal-500 hover:text-red-600 hover:bg-red-50"
                      title="Delete address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
