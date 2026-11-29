import { useState, useEffect, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '@/hooks/useAuth'
import Input from '@/components/common/Input'
import Button from '@/components/common/Button'

const ATTEMPTS_KEY = 'admin_login_failed_attempts'
const LOCKOUT_KEY = 'admin_login_lockout_until'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0)
  const [attempts, setAttempts] = useState<number>(() => {
    return Number(localStorage.getItem(ATTEMPTS_KEY) || '0')
  })

  const { signIn, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  // Check if Supabase keys are configured in environment
  const isSupabaseConfigured = Boolean(
    import.meta.env.VITE_SUPABASE_URL &&
      (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
        import.meta.env.VITE_SUPABASE_ANON_KEY)
  )

  // Redirect to /admin if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      navigate('/admin', { replace: true })
    }
  }, [user, authLoading, navigate])

  // Live timer for rate-limiting lockout
  useEffect(() => {
    const checkLockout = () => {
      const lockoutUntil = Number(localStorage.getItem(LOCKOUT_KEY) || '0')
      const now = Date.now()
      if (lockoutUntil > now) {
        setLockoutSeconds(Math.ceil((lockoutUntil - now) / 1000))
      } else {
        setLockoutSeconds(0)
      }
    }

    checkLockout()
    const interval = setInterval(checkLockout, 1000)
    return () => clearInterval(interval)
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (lockoutSeconds > 0) return

    setError(null)
    setLoading(true)

    const cleanEmail = email.trim().toLowerCase()
    const cleanPassword = password

    try {
      await signIn(cleanEmail, cleanPassword)
      // Reset rate limiting on successful login
      localStorage.removeItem(ATTEMPTS_KEY)
      localStorage.removeItem(LOCKOUT_KEY)
      setAttempts(0)
      setLockoutSeconds(0)
      navigate('/admin')
    } catch (err) {
      const newAttempts = attempts + 1
      setAttempts(newAttempts)
      localStorage.setItem(ATTEMPTS_KEY, String(newAttempts))

      // Rate limiting rules: 5 attempts = 30s lockout, 8+ attempts = 60s lockout
      if (newAttempts >= 8) {
        const lockUntil = Date.now() + 60 * 1000
        localStorage.setItem(LOCKOUT_KEY, String(lockUntil))
        setLockoutSeconds(60)
        setError('Too many failed attempts. Security cooldown active for 60 seconds.')
      } else if (newAttempts >= 5) {
        const lockUntil = Date.now() + 30 * 1000
        localStorage.setItem(LOCKOUT_KEY, String(lockUntil))
        setLockoutSeconds(30)
        setError('Too many failed attempts. Security cooldown active for 30 seconds.')
      } else {
        const rawMsg = err instanceof Error ? err.message : ''
        if (rawMsg.toLowerCase().includes('invalid login credentials') || rawMsg.toLowerCase().includes('invalid credentials')) {
          setError(`Invalid email or password (${5 - newAttempts} attempts remaining before temporary lockout).`)
        } else {
          setError(rawMsg || 'Login failed. Please verify your email and password.')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const isLocked = lockoutSeconds > 0

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-4">
      <Helmet>
        <title>Admin Login — Yash Chourey CMS</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border border-ink/10 shadow-xl">
        <div className="text-center mb-8">
          <div className="inline-block px-3 py-1 rounded-full bg-accent/15 text-accent font-mono text-xs font-semibold mb-3">
            PORTFOLIO CMS
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Admin Access
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-2">
            Sign in to manage projects, site headings, categories, and portfolio content.
          </p>
        </div>

        {/* Warning if Supabase credentials missing in production/Vercel */}
        {!isSupabaseConfigured && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed space-y-1">
            <p className="font-bold">⚠️ Supabase Environment Variables Missing!</p>
            <p>
              Please add <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">VITE_SUPABASE_URL</code> and <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code> in your Vercel Project Settings &rarr; Environment Variables, then redeploy.
            </p>
          </div>
        )}

        {/* Lockout Banner */}
        {isLocked && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-300 text-error text-xs leading-relaxed flex items-center gap-3">
            <span className="text-xl">🛡️</span>
            <div>
              <p className="font-bold">Security Lockout Active</p>
              <p>
                Too many incorrect attempts. Please wait{' '}
                <span className="font-mono font-bold text-sm text-red-700">{lockoutSeconds}s</span> before retrying.
              </p>
            </div>
          </div>
        )}

        {error && !isLocked && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-error text-xs leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Email Address"
            type="email"
            placeholder="admin@yashchourey.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            disabled={isLocked || loading}
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            disabled={isLocked || loading}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            loading={loading}
            disabled={isLocked || !isSupabaseConfigured}
          >
            {isLocked ? `Locked (${lockoutSeconds}s)` : 'Enter Admin Dashboard'}
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-ink/5 text-center text-xs text-ink-muted">
          Protected by Supabase Authentication, RLS Policies & Rate Limiting
        </div>
      </div>
    </div>
  )
}

