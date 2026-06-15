import { useState, useEffect } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { user, isLoggedIn, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  useEffect(() => { if (open) document.body.style.overflow = 'hidden'; else document.body.style.overflow = ''; }, [open])

  const ADMIN_EMAIL = 'athaarrvv1@gmail.com'

  const links = [
    { to: '/', label: 'Home' },
    { to: '/buy', label: 'Marketplace' },
    { to: '/sell', label: 'Valuation' },
    { to: '/how-it-works', label: 'How It Works' },
    ...(user?.email === ADMIN_EMAIL ? [{ to: '/admin', label: 'Review Appeals' }] : []),
    { to: '/tutorial', label: 'AI Guide' },
    { to: '/contact', label: 'Contact' },
  ]

  const handleLogout = () => {
    logout()
    setOpen(false)
    navigate('/')
  }

  return (
    <header className={`navbar ${scrolled ? 'scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="container nav-inner">
        <Link to="/" className="nav-logo" onClick={() => setOpen(false)}>
          <img src="/logo.png" alt="Xchange Logo" className="nav-logo-img" />
          <span className="gradient-text">Xchange</span>
        </Link>

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          {links.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          <Link to="/sell" className="btn-primary nav-cta" onClick={() => setOpen(false)}>
            Scan Device
          </Link>

          {isLoggedIn ? (
            <div className="nav-user">
              <Link
                to="/profile"
                className="nav-user-profile-link"
                onClick={() => setOpen(false)}
                title="My Profile"
              >
                <span className="nav-user-avatar material-symbols-outlined">account_circle</span>
                <span className="nav-user-email">{user?.email?.split('@')[0]}</span>
              </Link>
              <button id="btn-nav-logout" className="nav-logout-btn" onClick={handleLogout} title="Sign out">
                <span className="material-symbols-outlined">logout</span>
              </button>
            </div>
          ) : (
            <Link id="btn-nav-login" to="/auth" className="nav-auth-btn" onClick={() => setOpen(false)}>
              <span className="material-symbols-outlined">login</span>
              Sign In
            </Link>
          )}
        </nav>

        <button
          className="nav-hamburger"
          onClick={() => setOpen(o => !o)}
          aria-label="Toggle menu"
        >
          <span style={open ? { transform: 'rotate(45deg) translateY(6px)' } : {}} />
          <span style={open ? { opacity: 0 } : {}} />
          <span style={open ? { transform: 'rotate(-45deg) translateY(-6px)' } : {}} />
        </button>
      </div>
    </header>
  )
}
