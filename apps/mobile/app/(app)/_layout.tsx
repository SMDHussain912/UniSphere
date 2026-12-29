import { Redirect, Stack } from 'expo-router'
import { ActivityIndicator } from 'react-native'
import { useAuth } from '../../hooks/useAuth'
export default function LearnerLayout() {
  const { user, loading } = useAuth()
  if (loading) return <ActivityIndicator/>
  if (!user) return <Redirect href="/login"/>
  return <Stack key={user._id} screenOptions={{ title:'UniSphere', headerStyle: {backgroundColor:'#0d1024'}, headerTintColor:'#fff', contentStyle:{backgroundColor:'#07091a'} }}/>
}
