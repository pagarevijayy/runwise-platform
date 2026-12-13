import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type AuthMode = 'signin' | 'signup' | 'otp'

interface Props {
  open: boolean
  onClose: () => void
  onAuthenticated: (userId: string) => void
}

export function AuthModal({ open, onClose, onAuthenticated }: Props) {
  const [mode, setMode] = useState<AuthMode>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [awaitingCode, setAwaitingCode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  if (!open) return null

  function switchMode(next: AuthMode) {
    setMode(next)
    setError('')
    setNotice('')
    setShowPassword(false)
    setAwaitingCode(false)
    setOtpCode('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')

    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
      setError('Please enter your email address.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'signin') {
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })
        if (err) throw err
        if (data.user) onAuthenticated(data.user.id)
      } else if (mode === 'signup') {
        if (!awaitingCode) {
          if (password.length < 6) {
            setError('Password must be at least 6 characters.')
            return
          }
          const { data, error: err } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: { data: { name: name.trim() || undefined } },
          })
          if (err) throw err
          if (data.session && data.user) {
            onAuthenticated(data.user.id)
          } else {
            setAwaitingCode(true)
            setNotice('Enter the verification code sent to your email.')
          }
        } else {
          const { data, error: err } = await supabase.auth.verifyOtp({
            email: cleanEmail,
            token: otpCode.trim(),
            type: 'signup',
          })
          if (err) throw err
          if (data.user) onAuthenticated(data.user.id)
        }
      } else {
        if (!awaitingCode) {
          const { error: err } = await supabase.auth.signInWithOtp({ email: cleanEmail })
          if (err) throw err
          setAwaitingCode(true)
          setNotice('Enter the sign-in code sent to your email.')
        } else {
          const { data, error: err } = await supabase.auth.verifyOtp({
            email: cleanEmail,
            token: otpCode.trim(),
            type: 'email',
          })
          if (err) throw err
          if (data.user) onAuthenticated(data.user.id)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>{mode === 'signup' ? 'Save your plan' : 'Sign in'}</h2>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="seg" style={{ width: '100%', display: 'flex', marginBottom: 14 }}>
          {(
            [
              { id: 'signup', label: 'Create account' },
              { id: 'signin', label: 'Sign in' },
              { id: 'otp', label: 'Email code' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              style={{ flex: 1 }}
              className={mode === m.id ? 'active' : ''}
              onClick={() => switchMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && !awaitingCode && (
            <div className="field">
              <label className="field-label">Name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
          )}

          <div className="field">
            <label className="field-label">Email</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              disabled={awaitingCode}
            />
          </div>

          {mode !== 'otp' && !awaitingCode && (
            <div className="field">
              <label className="field-label">Password</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          )}

          {awaitingCode && (
            <div className="field">
              <label className="field-label">Verification code</label>
              <input
                className="input"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter code from email"
                inputMode="numeric"
              />
            </div>
          )}

          {error ? <p className="error-text">{error}</p> : null}
          {notice ? <div className="status-banner">{notice}</div> : null}

          <button type="submit" className="btn btn-lime" style={{ marginTop: 12 }} disabled={loading}>
            {loading ? 'Please wait…' : awaitingCode ? 'Verify code' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  )
}
