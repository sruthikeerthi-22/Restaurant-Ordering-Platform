import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { UserPlus, User, Mail, Lock, Phone, Store } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../services/api'

export default function RegisterPage() {
  const [searchParams] = useSearchParams()
  const initialRole = searchParams.get('role') === 'owner' ? 'owner' : 'customer'

  const { register } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [role, setRole] = useState(initialRole)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const data = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
      })
      showToast('Account created successfully!')
      if (data.user.role === 'owner') {
        navigate('/owner', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-cream-200 p-8 shadow-soft space-y-6">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-coral-50 text-coral-600 flex items-center justify-center mx-auto">
            <UserPlus className="h-6 w-6" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-charcoal-900">
            Create Your Account
          </h1>
          <p className="text-sm text-charcoal-500">
            Join CraveCraft as a food lover or partner kitchen owner.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-cream-100 border border-cream-200">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              role === 'customer'
                ? 'bg-white text-charcoal-900 shadow-xs'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <User className="h-4 w-4 text-coral-500" /> Customer
          </button>
          <button
            type="button"
            onClick={() => setRole('owner')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              role === 'owner'
                ? 'bg-white text-charcoal-900 shadow-xs'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <Store className="h-4 w-4 text-coral-500" /> Restaurant Owner
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1">Full Name</label>
            <div className="relative">
              <User className="h-4 w-4 text-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-coral-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan@example.com"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-coral-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1">Phone Number</label>
            <div className="relative">
              <Phone className="h-4 w-4 text-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1-555-0199"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-coral-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-coral-500"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Confirm</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat"
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-coral-500"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm transition-colors disabled:opacity-50 mt-2"
          >
            {loading
              ? 'Creating Account...'
              : role === 'owner'
              ? 'Create Owner Account'
              : 'Create Customer Account'}
          </button>
        </form>

        <p className="text-center text-sm text-charcoal-600">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-coral-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
