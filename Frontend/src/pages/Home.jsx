import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, BookOpen, Check, Clock3, CodeXml, Compass, Layers, MessageSquare, Orbit, Sparkles } from 'lucide-react'
import Campus from './campus/Campus'
import { city } from './campus/city.mjs'
const skyline=city(.62,2)
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'

export default function Home() {
  const { user } = useAuth()
  return user ? <Dashboard key={user._id || user.id} user={user}/> : <Campus/>
}

function Dashboard({ user }) {
  const [pilot, setPilot] = useState(null)
  useEffect(() => {
    let active = true
    api.get('/orbit').then(data => {
      if (active && data.pilot) setPilot(data)
    }).catch(() => { /* The workspace also works without the game server. */ })
    return () => { active = false }
  }, [])
  const [model, setModel] = useState(null)
  const [retry, setRetry] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    api.get('/workspace').then(({data}) => { if (live) setModel(data) })
      .catch(e => { if (live) setError(e.message) })
    return () => { live = false }
  }, [retry])
  async function choose(slug) {
    setBusy(true)
    setError('')
    try {
      await api.put('/workspace/goal', {slug})
      setRetry(x => x + 1)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  const failure = error && <div role="alert">{error} <button className="uni-link" onClick={() => { setError(''); setRetry(x => x + 1) }}>Retry</button></div>
  if (!model) return <div className="uni uni-panel">{failure || <p role="status">Loading your workspace…</p>}</div>
  const { courses, resume, goal, started, work, requests, challenges, attempts, solved, practice, build } = model
  const course = courses.find(c => c.slug === resume?.course)
  const focus = courses.find(c => c.slug === goal && c.next)
  const todo = work.find(w => ['submitted','failed'].includes(w.status) && w.projectId &&
    work.find(s => s.projectId?._id === w.projectId._id) === w)
  const target = practice || build || challenges.find(t => t.slug !== resume?.slug && !solved.includes(t.slug))
  const next = todo ? ['projects/' + todo.projectId.slug, todo.projectId.title, todo.status === 'failed' ? 'Review your last test and revise your code.' : 'Run the checks on your latest submission.'] :
    focus && focus.next.path !== resume?.path ? [focus.next.path, focus.next.title, 'Next lesson in your chosen course.'] :
    target ? [target === build ? 'projects/' + target.project : 'challenges/' + target.slug,
      target === build ? 'Build a project' : target.title,
      target === build ? 'Apply your solution to ' + target.title + '.' : practice ? 'Practice a lesson you completed.' : 'Try a short ' + target.minutes + '-minute exercise.'] :
      ['projects','Projects','Put your practice to work in a project.']
  const feedback = work.filter(w => w.projectId && w.reviews.some(r => !w.reviewedAt || r.updatedAt > w.reviewedAt))
  const finished = courses.reduce((n,c) => n + c.done, 0)
  return <div className="uni dashboard">
    <div className="uni-between dash-title">
      <div><div className="uni-kicker"><Orbit size={16}/>My workspace</div><h1>{started ? 'Welcome back' : 'Welcome'}, {user.fullname?.firstname || 'learner'}</h1></div>
      <div className="uni-row"><a className="uni-btn" href="/orbit.html">▶ Orbit Run{pilot && <span>· {pilot.title} · {pilot.xp} XP</span>}</a>
      <a className="uni-btn" href="/developer.html">Developer Lab ↗</a>
        <a className="uni-btn" href="/cargo.html"><Layers size={17}/> Cargo Lab {pilot?.cargo && <span>· {pilot.cargo.filter(Boolean).length}/8</span>}</a>
      <a href="#/map" className="uni-link">Explore planet map <ArrowUpRight size={17}/></a></div>
    </div>
    {failure}
    <a className="u-launch" href="#/campus">
      <svg viewBox="0 -70 800 670" aria-hidden="true" dangerouslySetInnerHTML={{__html:skyline}}/>
      <div><strong>Explore the 3D campus</strong><span>10 interactive labs · Open the city</span></div>
      <ArrowUpRight size={21}/>
    </a>
    <div className="dash-grid">
      <section className="resume-card">
        <div className="dash-planet" aria-hidden="true"><img src={'/' + (course?.slug.split('-')[0] || 'javascript') + '.webp'} alt=""/></div>
        <div className="uni-kicker"><Sparkles size={16}/>{resume ? started ? 'Continue where you left off' : 'First lesson' : 'All caught up'}</div>
        <h2>{resume?.title || 'Build something new'}</h2>
        <div className="uni-row">{course?.title || (resume ? 'JavaScript practice' : 'Project library')}{resume && <><span className="uni-row"><Clock3 size={15}/>{resume.minutes} min</span></>}</div>
        <a className="uni-btn" href={'#/' + (resume?.path || 'projects')}>{resume ? started ? 'Resume' : 'Start learning' : 'Browse projects'} <ArrowRight size={18}/></a>
      </section>
      <section className="uni-panel next-panel">
        <div className="uni-kicker"><Compass size={17}/>Recommended next</div>
        <h2>{next[1]}</h2><p>{next[2]}</p>
        <a className="uni-link" href={'#/' + next[0]}>Open activity <ArrowRight size={16}/></a>
      </section>
    </div>
    <div className="dash-grid">
      <div>
        <div className="uni-between dash-label"><h2>My courses</h2>
          <select aria-label="Course goal" disabled={busy} value={goal || ''} onChange={e => choose(e.target.value)}>
            <option value="" disabled>Choose a goal</option>
            {courses.map(c => <option key={c.slug} value={c.slug}>{c.title}</option>)}
          </select></div>
        <div className="uni-panel dash-list">{courses.map(c => <a key={c.slug} href={'#/' + (c.next?.path || 'learn/' + c.slug)}>
          <img alt="" src={'/' + c.slug.split('-')[0] + '.webp'}/>
          <div><strong>{c.title}{goal === c.slug && <small>Goal</small>}</strong>
            <progress aria-label={c.title} max={c.count} value={c.done}/></div>
          <span>{c.done} / {c.count}</span>{c.next ? <ArrowUpRight/> : <Check/>}</a>)}</div>
      </div>
      <div>
        <h2 className="dash-label">Progress</h2>
        <div className="uni-panel dash-summary">
          {[[BookOpen,finished,'Lessons','courses'],[CodeXml,solved.length,'Solved','challenges'],[Layers,model.submissionCount,'Submissions','projects']].map(([Icon,value,label,path]) =>
            <a href={'#/' + path} key={path}><Icon size={20}/><strong>{value}</strong>{label}</a>)}
        </div>
        <h2 className="dash-label">Review inbox</h2>
        <div className="uni-panel dash-list">
          {requests.map(r => <a key={r._id} href={'#/review/' + r._id}><MessageSquare/><div>{r.projectId?.title}<p>Review requested</p></div><ArrowRight/></a>)}
          {feedback.map(w => <a key={w._id} href={'#/projects/' + w.projectId.slug}><MessageSquare/><div>{w.projectId.title}<p>New feedback</p></div><ArrowRight/></a>)}
          {!feedback.length && !requests.length && <p>No pending reviews. Invite a peer from a project revision.</p>}
        </div>
      </div>
    </div>
    <div className="dash-grid">
      <section><h2 className="dash-label">Submitted work</h2><div className="uni-panel dash-list">
        {work.length ? work.filter(w => w.projectId).slice(0,5).map(w => <a key={w._id} href={'#/projects/' + w.projectId.slug}>
          <Layers/><div>{w.projectId.title}<p>{new Date(w.submittedAt).toLocaleDateString()} · {w.status}</p></div><span>{w.score}/{w.maxScore}</span><ArrowUpRight/></a>) :
          <a href="#/projects">Choose a first project <ArrowRight/></a>}
      </div></section>
      <section><h2 className="dash-label">Recent practice</h2><div className="uni-panel dash-list">
        {attempts.length ? attempts.map(a => <a key={a._id} href={'#/challenges/' + a.slug}><CodeXml/><div>{challenges.find(c => c.slug === a.slug)?.title}<p>{a.feedback}</p></div><span>{a.matched}/{a.total}</span></a>) :
          <a href="#/challenges">Open challenges <ArrowRight/></a>}
      </div></section>
    </div>
  </div>
}
