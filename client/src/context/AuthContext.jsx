import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('xchange_token'))

  useEffect(() => {
    if (token) {
      const stored = localStorage.getItem('xchange_user')
      if (stored) {
        try {
          setUser(JSON.parse(stored))
        } catch (err) {
          console.error('JSON parse error for stored user:', err)
          localStorage.removeItem('xchange_user')
          setUser({ email: 'user@xchange.com' })
        }
      } else {
        setUser({ email: 'user@xchange.com' })
      }
    }
  }, [token])

  const login = (tokenValue, email) => {
    localStorage.setItem('xchange_token', tokenValue)
    localStorage.setItem('xchange_user', JSON.stringify({ email }))
    setToken(tokenValue)
    setUser({ email })
  }

  const logout = () => {
    localStorage.removeItem('xchange_token')
    localStorage.removeItem('xchange_user')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoggedIn: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
