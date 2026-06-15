import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { API } from '../utils/api'
import './Auth.css'

// ── Toast ──────────────────────────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <motion.div
      className={`auth-toast auth-toast--${type}`}
      initial={{ opacity: 0, y: -30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
    >
      <span className="material-symbols-outlined">
        {type === 'success' ? 'check_circle' : 'error'}
      </span>
      {message}
    </motion.div>
  )
}

// ── Floating orbs background ───────────────────────────────────────────────
function FloatingOrbs() {
  return (
    <div className="auth-orbs" aria-hidden="true">
      <div className="auth-orb auth-orb--violet" />
      <div className="auth-orb auth-orb--cyan" />
      <div className="auth-orb auth-orb--silver" />
    </div>
  )
}

// ── Input field ────────────────────────────────────────────────────────────
function AuthInput({ icon, label, id, ...props }) {
  const [focused, setFocused] = useState(false)
  return (
    <div className={`auth-field ${focused ? 'auth-field--focused' : ''}`}>
      <label className="auth-label" htmlFor={id}>
        <span className="material-symbols-outlined">{icon}</span>
        {label}
      </label>
      <input
        id={id}
        className="auth-input"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
      />
      <div className="auth-field-line" />
    </div>
  )
}

// ── Login Form ─────────────────────────────────────────────────────────────
function LoginForm({ onSwitch, onToast }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!email || !password) { onToast('Please fill all fields', 'error'); return }
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      login(data.token, data.email)
      onToast('Welcome back! 🎉', 'success')
      setTimeout(() => navigate('/'), 1000)
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      key="login"
      className="auth-form-box"
      initial={{ opacity: 0, x: -40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <div className="auth-brand">
        <span className="auth-brand-icon material-symbols-outlined">phone_iphone</span>
        <span className="auth-brand-name">Xchange</span>
      </div>
      <h1 className="auth-heading">Welcome back</h1>
      <p className="auth-subtext">Sign in to access your dashboard</p>

      <form onSubmit={handleLogin} className="auth-form" noValidate>
        <AuthInput
          id="login-email"
          icon="mail"
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete="email"
        />

        <div className="auth-pass-wrap">
          <AuthInput
            id="login-password"
            icon="lock"
            label="Password"
            type={showPass ? 'text' : 'password'}
            placeholder="••••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <button
            type="button"
            className="auth-pass-toggle"
            onClick={() => setShowPass(v => !v)}
            aria-label="Toggle password visibility"
          >
            <span className="material-symbols-outlined">
              {showPass ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>

        <button
          id="btn-login"
          type="submit"
          className="auth-btn auth-btn--primary"
          disabled={loading}
        >
          {loading
            ? <span className="auth-spinner" />
            : <><span className="material-symbols-outlined">login</span> Sign In</>
          }
        </button>
      </form>

      <div className="auth-divider"><span>or</span></div>

      <div className="auth-socials">
        <button className="auth-social-btn" id="btn-google-login" onClick={() => onToast('Google login coming soon', 'error')}>
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#EA4335" d="M5.27 9.76A7.08 7.08 0 0 1 12 4.9c1.84 0 3.5.67 4.79 1.77l3.56-3.56A12 12 0 0 0 12 0C7.3 0 3.25 2.69 1.28 6.63l3.99 3.13z"/><path fill="#34A853" d="M16.04 18.01A7.07 7.07 0 0 1 12 19.1c-2.93 0-5.44-1.78-6.59-4.35l-4 3.08A12 12 0 0 0 12 24c3.2 0 5.9-1.13 7.85-3l-3.81-2.99z"/><path fill="#4A90D9" d="M19.85 21c2.1-1.96 3.38-4.94 3.38-9 0-.75-.08-1.47-.21-2.18H12v4.64h6.38a5.5 5.5 0 0 1-2.34 3.57L19.85 21z"/><path fill="#FBBC05" d="M5.41 14.75A7.1 7.1 0 0 1 4.9 12c0-.96.17-1.88.47-2.74L1.28 6.63A12.03 12.03 0 0 0 0 12c0 1.92.45 3.73 1.26 5.33l4.15-2.58z"/></svg>
          Continue with Google
        </button>
      </div>

      <p className="auth-switch">
        Don't have an account?{' '}
        <button id="btn-go-register" className="auth-link" onClick={onSwitch}>Create one</button>
      </p>
    </motion.div>
  )
}

// ── Register Form ──────────────────────────────────────────────────────────
function RegisterForm({ onSwitch, onToast }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpVerified, setOtpVerified] = useState(false)
  const [resendCountdown, setResendCountdown] = useState(0)
  const { login } = useAuth()
  const navigate = useNavigate()

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  // Countdown timer
  useEffect(() => {
    if (resendCountdown <= 0) return
    const t = setTimeout(() => setResendCountdown(v => v - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCountdown])

  const sendOtp = () => {
    if (!form.phone || form.phone.length < 10) {
      onToast('Enter a valid phone number', 'error'); return
    }
    setOtpSent(true)
    setResendCountdown(30)
    onToast('OTP sent to ' + form.phone + ' (demo: 123456)', 'success')
  }

  const verifyOtp = () => {
    if (otp === '123456') {
      setOtpVerified(true)
      onToast('Phone verified! ✅', 'success')
    } else {
      onToast('Incorrect OTP. Hint: 123456', 'error')
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.password) { onToast('Fill all required fields', 'error'); return }
    if (form.password !== form.confirm) { onToast('Passwords do not match', 'error'); return }
    if (form.password.length < 6) { onToast('Password must be at least 6 characters', 'error'); return }
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Registration failed')
      login(data.token, data.email)
      onToast('Account created! Welcome to Xchange 🎉', 'success')
      setTimeout(() => navigate('/'), 1200)
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      key="register"
      className="auth-form-box auth-form-box--register"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <div className="auth-brand">
        <span className="auth-brand-icon material-symbols-outlined">phone_iphone</span>
        <span className="auth-brand-name">Xchange</span>
      </div>
      <h1 className="auth-heading">Create account</h1>
      <p className="auth-subtext">Join thousands of smart sellers & buyers</p>

      <form onSubmit={handleRegister} className="auth-form" noValidate>
        <AuthInput id="reg-name" icon="person" label="Full name" type="text"
          placeholder="Your Name" value={form.name} onChange={set('name')} />

        <AuthInput id="reg-email" icon="mail" label="Email address" type="email"
          placeholder="you@example.com" value={form.email} onChange={set('email')} />

        {/* Phone + OTP */}
        <div className="auth-phone-row">
          <div className="auth-phone-input-wrap">
            <AuthInput id="reg-phone" icon="phone" label="Phone number" type="tel"
              placeholder="9876543210" value={form.phone} onChange={set('phone')} />
          </div>
          <button
            type="button"
            id="btn-send-otp"
            className="auth-btn auth-btn--otp"
            onClick={sendOtp}
            disabled={otpSent && resendCountdown > 0}
          >
            {otpSent
              ? resendCountdown > 0
                ? `Resend in ${resendCountdown}s`
                : 'Resend OTP'
              : 'Send OTP'
            }
          </button>
        </div>

        {/* OTP input */}
        <AnimatePresence>
          {otpSent && (
            <motion.div
              className="auth-otp-section"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35 }}
            >
              <label className="auth-label">
                <span className="material-symbols-outlined">pin</span>
                Enter OTP
              </label>
              <div className="auth-otp-single-wrap">
                <input
                  id="otp-input"
                  className={`auth-otp-single ${otpVerified ? 'auth-otp-single--verified' : ''}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  disabled={otpVerified}
                  autoComplete="one-time-code"
                />
              </div>
              {!otpVerified ? (
                <button type="button" id="btn-verify-otp" className="auth-btn auth-btn--verify" onClick={verifyOtp}>
                  <span className="material-symbols-outlined">verified</span>
                  Verify OTP
                </button>
              ) : (
                <div className="auth-otp-success">
                  <span className="material-symbols-outlined">check_circle</span> Phone verified
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="auth-pass-wrap">
          <AuthInput id="reg-password" icon="lock" label="Password" type={showPass ? 'text' : 'password'}
            placeholder="Min 6 characters" value={form.password} onChange={set('password')} />
          <button type="button" className="auth-pass-toggle" onClick={() => setShowPass(v => !v)}>
            <span className="material-symbols-outlined">{showPass ? 'visibility_off' : 'visibility'}</span>
          </button>
        </div>

        <AuthInput id="reg-confirm" icon="lock_open" label="Confirm password" type={showPass ? 'text' : 'password'}
          placeholder="Repeat password" value={form.confirm} onChange={set('confirm')} />

        <button id="btn-register" type="submit" className="auth-btn auth-btn--primary" disabled={loading}>
          {loading
            ? <span className="auth-spinner" />
            : <><span className="material-symbols-outlined">how_to_reg</span> Create Account</>
          }
        </button>
      </form>

      <p className="auth-switch">
        Already have an account?{' '}
        <button id="btn-go-login" className="auth-link" onClick={onSwitch}>Sign in</button>
      </p>
    </motion.div>
  )
}

// ── Main Auth Page ─────────────────────────────────────────────────────────
export default function Auth() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [toast, setToast] = useState(null)
  const { isLoggedIn } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isLoggedIn) navigate('/')
  }, [isLoggedIn, navigate])

  const showToast = (message, type) => setToast({ message, type })
  const clearToast = () => setToast(null)

  return (
    <div className="auth-page">
      <FloatingOrbs />

      {/* Toast */}
      <div className="auth-toast-area">
        <AnimatePresence>
          {toast && <Toast key="toast" message={toast.message} type={toast.type} onClose={clearToast} />}
        </AnimatePresence>
      </div>

      {/* Card */}
      <div className="auth-card">
        {/* Left panel – decorative */}
        <div className="auth-panel">
          <div className="auth-panel-content">
            <div className="auth-panel-icon material-symbols-outlined">phone_iphone</div>
            <h2 className="auth-panel-title">
              {mode === 'login' ? 'The smarter way to trade phones' : 'Sell smart. Buy smart.'}
            </h2>
            <p className="auth-panel-body">
              {mode === 'login'
                ? 'AI-powered valuation, transparent listings, and a marketplace you can trust.'
                : 'Get AI-predicted resale values, upload photos, and reach thousands of buyers instantly.'}
            </p>
            <ul className="auth-panel-features">
              <li><span className="material-symbols-outlined">auto_awesome</span> AI price prediction</li>
              <li><span className="material-symbols-outlined">photo_camera</span> Smart photo analysis</li>
              <li><span className="material-symbols-outlined">storefront</span> 10K+ active listings</li>
              <li><span className="material-symbols-outlined">verified</span> Verified buyers & sellers</li>
            </ul>
          </div>
          <div className="auth-panel-glow" />
        </div>

        {/* Right panel – form */}
        <div className="auth-form-panel">
          <AnimatePresence mode="wait">
            {mode === 'login'
              ? <LoginForm key="login" onSwitch={() => setMode('register')} onToast={showToast} />
              : <RegisterForm key="register" onSwitch={() => setMode('login')} onToast={showToast} />
            }
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
