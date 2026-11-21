import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api'
import { logoutAuthSession, restoreAuthSession } from './authLifecycle'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    localStorage.removeItem('unisphere_token')
    const clearUser = () => {
      setUser(null)
      setLoading(false)
    }

    window.addEventListener('unisphere:unauthorized', clearUser)
    void restoreAuthSession(
      () => api.get('/auth/me'),
      (nextUser) => {
        if (active) setUser(nextUser)
      },
      () => {
        if (active) setLoading(false)
      }
    )

    return () => {
      active = false
      window.removeEventListener('unisphere:unauthorized', clearUser)
    }
  }, [])

  const login = async (email, password, captcha) => {
    const res = await api.post(
      '/auth/login',
      { email, password, captcha },
      { 'X-Auth-Mode': 'cookie' }
    )
    setUser(res.data.user)
    setLoading(false)
  }

  const register = async (fields) => {
    const res = await api.post('/auth/register', fields, { 'X-Auth-Mode': 'cookie' })
    setUser(res.data.user)
    setLoading(false)
  }

  const logout = async () => {
    return logoutAuthSession(() => api.post('/auth/logout'), () => {
      setUser(null)
      setLoading(false)
    })
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
