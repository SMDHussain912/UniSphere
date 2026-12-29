import { createContext, useContext } from 'react'
import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

export type User = { _id: string; email: string; fullname: { firstname: string; lastname: string } }
export const Auth = createContext<{
  user: User | null
  loading: boolean
  signIn: (path: string, fields: Record<string,string>) => Promise<void>
  logout: () => Promise<void>
} | null>(null)
export const useAuth = () => useContext(Auth)!
export const endpoint = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '')
const native = Platform.OS !== 'web'
const tokenKey = 'unisphere.session'

export async function api<T>(path: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
  const token = native ? await SecureStore.getItemAsync(tokenKey) : null
  const res = await fetch(endpoint + path, {
    method, credentials: native && token ? 'omit' : 'include',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(!native ? { 'X-Auth-Mode': 'cookie' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = await res.json()
  if (!res.ok) throw new Error(payload.message || 'Request failed')
  return payload.data
}

export async function signIn(path: string, fields: Record<string,string>) {
  const data = await api<{token?: string; user: Omit<User, '_id'> & { id: string }}>(path, fields)
  if (native && data.token) await SecureStore.setItemAsync(tokenKey, data.token)
  return { ...data.user, _id: data.user.id }
}

export async function restore() {
  if (native && !(await SecureStore.getItemAsync(tokenKey))) return null
  return (await api<{user: User}>('/auth/me')).user
}

export async function signOut() {
  try { await api('/auth/logout', {}) }
  finally { if (native) await SecureStore.deleteItemAsync(tokenKey) }
}
