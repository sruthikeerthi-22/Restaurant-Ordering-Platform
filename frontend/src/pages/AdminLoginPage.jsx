import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, Lock, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../services/api'

export default function AdminLoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAdminLogin = async (loginEmail, loginPassword) => {
    setError('')
    setLoading(true)
    try {
      const data = await login({
        email: loginEmail,
        password: loginPassword,
        expected_role: 'admin',
      })
      showToast(`Signed in to Admin Console as ${data.user.name}`)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid administrator credentials'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-charcoal-900 text-white rounded-3xl p-8 shadow-xl space-y-6 border border-white/10">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-coral-500 text-white flex items-center justify-center mx-auto">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display font-extrabold text-2xl">Platform Admin Console</h1>
          <p className="text-xs text-cream-300">
            Restricted access for CraveCraft platform administrators.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/15 border border-red-400/40 px-4 py-3 text-xs font-semibold text-red-200">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleAdminLogin(email, password)
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-cream-200 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-cream-300/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@cravecraft.com"
                className="w-full rounded-xl border border-white/15 bg-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-cream-300/40 focus:outline-none focus:border-coral-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cream-200 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-cream-300/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-white/15 bg-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-cream-300/40 focus:outline-none focus:border-coral-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm transition-colors disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Sign In to Admin Console'}
          </button>
        </form>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-4 text-center space-y-2">
          <p className="text-[11px] text-cream-300">Demo Platform Admin Credentials</p>
          <button
            type="button"
            onClick={() => {
              setEmail('admin@cravecraft.com')
              setPassword('Admin@123')
              handleAdminLogin('admin@cravecraft.com', 'Admin@123')
            }}
            className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
          >
            Quick Login: admin@cravecraft.com
          </button>
        </div>

        <p className="text-center text-xs text-cream-300/70">
          <Link to="/" className="hover:text-white underline">
            ← Return to Customer Storefront
          </Link>
        </p>
      </div>
    </div>
  )
}
