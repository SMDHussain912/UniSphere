import { useEffect, useState } from 'react'
import { Link, router, useLocalSearchParams } from 'expo-router'
import { ScrollView, View, Text, TextInput, Pressable, Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { api, useAuth } from '../../hooks/useAuth'
import { styles as s } from '../../providers/ThemeProvider'

type Lesson = { id: string; title: string; content: string; starterCode?: string }
type Course = { course: { modules: { lessons: Lesson[] }[] } }
type Draft = { value:string; revision:number }
export default function LessonPage() {
  const { course, id } = useLocalSearchParams<{course:string; id:string}>()
  const { user } = useAuth()
  return <Reader key={course + '/' + id} course={course} id={id} userId={user!._id}/>
}

function Reader({ course, id, userId }: { course:string; id:string; userId:string }) {
  const [lessons, show] = useState<Lesson[]>([])
  const lesson = lessons.find(l => l.id === id) || lessons[0]
  const key = 'learn/' + course + '/' + lesson?.id
  const [draft, set] = useState<Draft | null>(null)
  const [status, report] = useState('')
  const [busy, wait] = useState(false)
  const [dirty, change] = useState(false)
  const local = ('notes.' + userId + '.' + key).replace(/[^a-zA-Z0-9.-]/g, '.')
  const native = Platform.OS !== 'web'
  useEffect(() => {
    let live = true
    api<Course>('/courses/' + encodeURIComponent(course)).then(data => {
      if (live) show(data.course.modules.flatMap(m => m.lessons))
    }).catch(e => { if (live) report(String(e)) })
    return () => { live = false }
  }, [course])
  useEffect(() => {
    if (!lesson) return
    let live = true
    async function load() {
      const cached = native && await SecureStore.getItemAsync(local)
      const data = await api<Draft>('/workspace/activity', { key, userId })
      if (!live) return
      if (cached) {
        const previous: Draft = JSON.parse(cached)
        set(previous)
        change(true)
        report(previous.revision === data.revision ? 'Recovered offline draft. Save to sync.' :
          'Your synced note changed. Copy your edits before discarding the offline draft.')
      } else set(data)
    }
    load().catch(e => { if (live) report(String(e)) })
    return () => { live = false }
  }, [key, userId, lesson, local, native])
  async function save() {
    if (!draft) return
    wait(true)
    let cached = false
    try {
      if (native) {
        try { await SecureStore.setItemAsync(local, JSON.stringify(draft)); cached = true }
        catch { /* Large drafts may exceed the platform storage limit. */ }
      }
      const data = await api<{revision:number}>('/workspace/activity', { key, userId, ...draft }, 'PUT')
      set({ ...draft, revision:data.revision })
      change(false)
      report('Synced')
      if (native) await SecureStore.deleteItemAsync(local)
    } catch (e) { report(String(e) + (cached ? ' · Saved on device.' : ' · Keep this page open.')) }
    finally { wait(false) }
  }
  async function complete() {
    wait(true)
    try {
      await api('/courses/' + course + '/lessons/' + lesson.id + '/complete', {})
      router.replace('/dashboard')
    } catch (e) { report(String(e)); wait(false) }
  }
  return <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    {lesson && <>
      <Text style={s.title}>{lesson.title}</Text>
      <Text selectable style={s.body}>{lesson.content}</Text>
      {lesson.starterCode && <Text selectable style={[s.panel,s.body]}>{lesson.starterCode}</Text>}
      <View style={s.panel}>
        <Text style={s.heading}>Private notes</Text>
        <TextInput multiline value={draft?.value || ''} accessibilityLabel="Private notes" maxLength={4000} style={s.input}
          editable={!!draft && !busy} onChangeText={value => { if (draft) { set({ ...draft, value }); change(true); report('Unsaved edits') } }}/>
        <Pressable disabled={busy || !dirty} onPress={save}><Text style={s.label}>Save notes</Text></Pressable>
        {dirty && native && <Pressable disabled={busy} onPress={async () => {
          await SecureStore.deleteItemAsync(local)
          router.replace('/dashboard')
        }}><Text style={s.error}>Discard local edits and leave</Text></Pressable>}
      </View>
      <Pressable disabled={busy || dirty} style={[s.button, dirty && { opacity:0.45 }]} onPress={complete}><Text style={s.action}>Mark complete</Text></Pressable>
    </>}
    {!!status && <Text style={s.body}>{status}</Text>}
    {!dirty && lessons.map(l => <Link style={s.label} key={l.id} replace href={{pathname:'/lesson',params:{course,id:l.id}}}>{l.title}</Link>)}
  </ScrollView>
}
