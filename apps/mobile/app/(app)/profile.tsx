import { ScrollView, Text, Pressable } from 'react-native'
import { useAuth } from '../../hooks/useAuth'
import { styles as s } from '../../providers/ThemeProvider'
export default function Profile() {
  const { user, logout } = useAuth()
  return <ScrollView contentContainerStyle={s.page}>
    <Text style={s.title}>{user?.fullname.firstname} {user?.fullname.lastname}</Text>
    <Text style={s.body}>{user?.email}</Text>
    <Pressable accessibilityRole="button" style={s.button} onPress={logout}><Text style={s.action}>Sign out</Text></Pressable>
  </ScrollView>
}
