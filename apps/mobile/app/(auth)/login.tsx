import { useEffect, useState } from 'react'
import { Link, Redirect } from 'expo-router'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SvgXml } from 'react-native-svg'
import { endpoint, useAuth } from '../../hooks/useAuth'
import { styles as s } from '../../providers/ThemeProvider'

const fields = ['firstname','lastname','phone','dob','gender','qualification']
export function Account({ register = false }) {
  const { user, signIn } = useAuth()
  const [values, set] = useState<Record<string,string>>({})
  const [captcha, show] = useState('')
  const [error, report] = useState('')
  const [busy, wait] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let live = true
    fetch(endpoint + '/auth/captcha?t=' + Date.now(), { credentials: 'include' })
      .then(r => { if (!r.ok) throw new Error(); return r.text() })
      .then(svg => { if (live) show(svg) })
      .catch(() => { if (live) report('Cannot load the challenge. Check the API connection and refresh.') })
    return () => { live = false }
  }, [attempt])
  if (user) return <Redirect href="/dashboard"/>
  function refresh() {
    set(v => ({ ...v, captcha:'' }))
    show('')
    retry(n => n + 1)
  }
  async function submit() {
    wait(true)
    report('')
    try { await signIn(register ? '/auth/register' : '/auth/login', values) }
    catch (e) { report(String(e)); refresh() }
    finally { wait(false) }
  }
  function field(name: string) {
    const hint = ({ dob:'Date of birth (YYYY-MM-DD)', gender:'Male, Female or Other', qualification:'Degree, B.Tech, Diploma, 10th Pass or 12th Pass', firstname:'First name', lastname:'Last name' } as Record<string,string>)[name] || name
    return <TextInput key={name} style={s.input} accessibilityLabel={name} placeholder={hint} placeholderTextColor="#a0a5c4"
      autoCapitalize="none" secureTextEntry={name === 'password'} value={values[name] || ''} onChangeText={value => set(v => ({ ...v, [name]:value }))}/>
  }
  return <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <Text style={s.title}>{register ? 'Create account' : 'Welcome back'}</Text>
    {register && fields.map(field)}
    {field('email')}{field('password')}
    {captcha && <View style={{backgroundColor:'white',alignSelf:'flex-start'}}><SvgXml xml={captcha} width={160} height={56}/></View>}
    <Pressable onPress={refresh}><Text style={s.label}>Refresh captcha</Text></Pressable>
    {field('captcha')}
    {!!error && <Text style={s.error}>{error}</Text>}
    <Pressable style={s.button} disabled={busy || !captcha} onPress={submit}><Text style={s.action}>{busy ? 'Please wait…' : register ? 'Register' : 'Sign in'}</Text></Pressable>
    <Link replace href={register ? '/login' : '/register'} style={s.label}>{register ? 'Sign in' : 'Create an account'}</Link>
  </ScrollView>
}
export default function Login() { return <Account/> }
