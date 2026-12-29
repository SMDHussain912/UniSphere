import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowRight, ArrowLeft, CheckCircle2, Clock3, Sparkles, Trophy } from 'lucide-react'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthContext'

const Playground = lazy(() => import('./Playground'))
const planets = ['javascript', 'react', 'sql']

export default function Challenges({ slug }) {
  const { user } = useAuth()
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let live = true
    Promise.all([
      api.get('/challenges' + (slug ? '/' + encodeURIComponent(slug) : '')),
      user && api.get('/challenges/mine'),
    ]).then(([r, history]) => {
      if (live) setResult({ ...r.data, solved: history?.data?.solved || [] })
    }).catch(e => { if (live) setError(e.message) })
    return () => { live = false }
  }, [user, slug, retry])
  const back = <a href="#/challenges" className="uni-link"><ArrowLeft size={16}/> All challenges</a>
  if (error) return <div className="uni">{slug && back}<div className="uni-panel" role="alert">
    {error} <button className="uni-link" onClick={() => { setError(''); setRetry(retry + 1) }}>Try again</button>
  </div></div>
  if (!result) return <p role="status">Loading challenges…</p>
  if (slug) return <div className="uni">{back}
    <Suspense fallback={<p role="status">Opening the editor…</p>}>
      <Playground task={result.challenge} user={user} solved={result.solved.includes(slug)}/>
    </Suspense>
  </div>
  return <div className="uni challenges">
    <div className="space-tag"><Trophy size={15}/> JavaScript practice</div>
    <h1>Challenges</h1>
    <div className="uni-between"><p>Start with a short problem, then apply the same idea to a project.</p>
      {user && <strong>{result.solved.length} of {result.challenges.length} solved</strong>}
    </div>
    {result.challenges.length ? <div className="tasks">
      {result.challenges.map((task, i) => <a className="task" key={task.slug} href={'#/challenges/' + task.slug}>
        <img src={'/' + planets[i % planets.length] + '.webp'} alt=""/>
        <div><div className="space-tag">{task.topic}</div>
          <h2>{task.title}</h2>
          <p className="uni-row"><Clock3 size={16}/>{task.minutes} min <Sparkles size={16}/> {task.points} points</p>
        </div>
        <span className="uni-row">{result.solved.includes(task.slug) ? <><CheckCircle2 size={19}/> Solved</> : <>Open challenge <ArrowRight size={18}/></>}</span>
      </a>)}
    </div> : <p>No challenges have been published yet.</p>}
  </div>
}
