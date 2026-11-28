import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, Mail, Lock, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../services/api'

export default function LoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const performLogin = async (loginEmail, loginPassword) => {
    setError('')
    setLoading(true)
    try {
      const data = await login({ email: loginEmail, password: loginPassword })
      showToast(`Welcome back, ${data.user.name}!`)
      if (data.user.role === 'owner') {
        navigate('/owner', { replace: true })
      } else if (data.user.role === 'admin') {
        navigate('/admin', { replace: true })
      } else {
        const nextPath = location.state?.from || '/'
        navigate(nextPath, { replace: true })
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials'))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    performLogin(email, password)
  }

  const fillAndLogin = (demoEmail, demoPassword) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    performLogin(demoEmail, demoPassword)
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-cream-200 p-8 shadow-soft space-y-6">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-coral-50 text-coral-600 flex items-center justify-center mx-auto">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-charcoal-900">
            Sign in to CraveCraft
          </h1>
          <p className="text-sm text-charcoal-500">
            Order your favorite dishes or manage your restaurant kitchen.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-coral-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-coral-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Sign-In */}
        <div className="rounded-2xl bg-cream-50 border border-cream-200 p-4 space-y-2.5">
          <p className="text-xs font-bold text-charcoal-700 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-coral-500" /> Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillAndLogin('maya@cravecraft.com', 'Customer@123')}
              className="px-3 py-2 rounded-xl bg-white border border-cream-300 hover:border-coral-400 text-xs font-semibold text-charcoal-800 text-left transition-colors"
            >
              <span className="block text-coral-600 font-bold">Customer</span>
              maya@cravecraft.com
            </button>
            <button
              type="button"
              onClick={() => fillAndLogin('owner1@cravecraft.com', 'Owner@123')}
              className="px-3 py-2 rounded-xl bg-white border border-cream-300 hover:border-coral-400 text-xs font-semibold text-charcoal-800 text-left transition-colors"
            >
              <span className="block text-coral-600 font-bold">Owner (Saffron)</span>
              owner1@cravecraft.com
            </button>
          </div>
          <div className="text-center pt-1">
            <Link to="/admin/login" className="text-[11px] font-semibold text-charcoal-500 hover:text-coral-600">
              Platform Administrator Login →
            </Link>
          </div>
        </div>

        <p className="text-center text-sm text-charcoal-600">
          Don’t have an account?{' '}
          <Link to="/register" className="font-bold text-coral-600 hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  )
}
