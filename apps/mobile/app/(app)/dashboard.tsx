import { useCallback, useState } from 'react'
import { Link, useFocusEffect } from 'expo-router'
import { ScrollView, Text, View, RefreshControl } from 'react-native'
import { api, useAuth } from '../../hooks/useAuth'
import { styles as s } from '../../providers/ThemeProvider'

type Lesson = { course: string; id: string; title: string }
type Workspace = {
  resume?: Lesson & { slug?: string }
  courses: { title: string; slug: string; count: number; done: number; next?: Lesson }[]
  work: { _id: string; projectId?: { title: string }; reviews: { _id: string; feedback: string; rating: number }[] }[]
}
const lessonLink = (item: Lesson) => ({ pathname: '/lesson', params: { course:item.course, id:item.id } })

export default function Dashboard() {
  const { user } = useAuth()
  const [data, show] = useState<Workspace | null>(null)
  const [refresh, reload] = useState(0)
  const [loading, wait] = useState(true)
  const [error, report] = useState('')
  useFocusEffect(useCallback(() => {
    let live = true
    wait(true)
    api<Workspace>('/workspace?refresh=' + refresh).then(result => { if (live) { show(result); report('') } })
      .catch(e => { if (live) report(String(e)) }).finally(() => { if (live) wait(false) })
    return () => { live = false }
  }, [refresh]))
  const reviews = data?.work.flatMap(w => w.reviews.map(r => ({ ...r, title:w.projectId?.title })))
  return <ScrollView contentContainerStyle={s.page} refreshControl={<RefreshControl refreshing={loading} onRefresh={() => reload(n => n + 1)}/>}>
    <Link style={s.label} href="/profile">My profile ↗</Link>
    <Text style={s.title}>Welcome, {user?.fullname.firstname}</Text>
    {!!error && <Text style={s.error}>{error} · Pull to retry</Text>}
    {data?.resume && <View style={s.panel}>
      <Text style={s.label}>UP NEXT</Text>
      <Text style={s.heading}>{data.resume.title}</Text>
      {data.resume.slug ? <Text style={s.body}>Open this challenge in your web workspace.</Text> :
        <Link style={s.label} href={lessonLink(data.resume)}>Resume lesson →</Link>}
    </View>}
    <Text style={s.heading}>My courses</Text>
    {data?.courses.map(c => <View key={c.slug} style={s.panel}>
      <Text style={s.heading}>{c.title}</Text>
      <Text style={s.body}>{c.done} of {c.count} lessons complete</Text>
      <Link style={s.label} href={{pathname:'/lesson',params:{course:c.slug,id:c.next?.id || ''}}}>{c.next?.title || 'Review course'} →</Link>
    </View>)}
    <Text style={s.heading}>Peer feedback</Text>
    {reviews?.length ? reviews.map(r => <View key={r._id} style={s.panel}>
      <Text style={s.heading}>{r.title} · {r.rating}/5</Text><Text style={s.body}>{r.feedback}</Text>
    </View>) : <Text style={s.body}>No feedback yet.</Text>}
  </ScrollView>
}
