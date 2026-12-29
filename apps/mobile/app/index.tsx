import { Redirect } from 'expo-router'
import { ActivityIndicator } from 'react-native'
import { useAuth } from '../hooks/useAuth'
export default function Index() {
  const { user, loading } = useAuth()
  return loading ? <ActivityIndicator/> : <Redirect href={user ? '/dashboard' : '/login'}/>
}
