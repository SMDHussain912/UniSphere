import { useEffect, useState } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Auth, User, restore, signIn, signOut } from '../hooks/useAuth'

export default function RootLayout() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let live = true
    restore().then(u => { if (live) setUser(u) }).catch(() => {}).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])
  return <Auth.Provider value={{
    user, loading,
    signIn: async (path, fields) => setUser(await signIn(path, fields)),
    logout: async () => { try { await signOut() } catch { /* Local session cleared. */ } finally { setUser(null) } },
  }}>
    <StatusBar style="light"/>
    <Stack screenOptions={{ headerStyle: { backgroundColor: '#0d1024' }, headerTintColor: '#fff', title: 'UniSphere', contentStyle: { backgroundColor:'#07091a' } }}>
      <Stack.Screen name="(app)" options={{ headerShown: false }}/>
    </Stack>
  </Auth.Provider>
}
