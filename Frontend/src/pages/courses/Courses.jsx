import { useEffect, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, Atom, BookOpen, Clock3, CodeXml, Sparkles,
  Database, FlaskConical, Hexagon, Search, Layers,
} from 'lucide-react'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthContext'
import Universe from '../../components/Universe'

const palette = { javascript: '#ffcb57', nodejs: '#64dfab', react: '#68d6ff', sql: '#c198ff' }

function CourseCover({ slug }) {
  const type = slug.split('-')[0]
  return <div aria-hidden="true" className={'uni-cover uni-' + type} style={{ '--accent': palette[type] || '#9289ff' }}>
    {palette[type] && <img src={'/' + type + '.webp'} alt=""/>}
    <div className="uni-emblem">
      {type === 'react' ? <Atom size={68} strokeWidth={1.4}/> :
        type === 'sql' ? <Database size={55} strokeWidth={1.6}/> :
        type === 'nodejs' ? <><Hexagon size={70} strokeWidth={1.5}/><span>JS</span></> :
        type === 'javascript' ? 'JS' : <CodeXml size={56}/>}
    </div>
  </div>
}

function Hero({ user, resume, courses }) {
  return <section className="observatory">
    <div className="intro">
      <div className="space-tag"><Sparkles size={15}/>{user ? 'Welcome back, ' + (user.fullname?.firstname || 'learner') : 'Interactive learning'}</div>
      <h1>Your coding<br/><em>universe.</em></h1>
      <p>{resume ? `Continue ${resume.title} · ${resume.percent}% complete` :
        'Learn to code, tackle challenges and build real projects. Each planet opens a new course.'}</p>
      <div className="uni-row">
        <a className="uni-btn" href={resume ? '#/learn/' + resume.slug : '#/courses'}>{resume ? 'Resume course' : 'Explore courses'} <ArrowRight size={18}/></a>
        <a className="uni-btn" href="/orbit.html">▶ Play Orbit Run</a>
        <a className="uni-btn" href="/developer.html">Developer Lab ↗</a>
        <a className="uni-btn" href="/cargo.html"><Layers size={18}/> Cargo Lab · Python</a>
        <a className="uni-btn space-lab" href="#/code"><CodeXml size={20}/> Open Code Lab</a>
      </div>
    </div>
    <Universe courses={courses}/>
  </section>
}

export default function Courses({ home = false }) {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('All levels')
  useEffect(() => {
    let live = true
    Promise.all([
      api.get('/courses?limit=50'),
      user ? api.get('/courses/my/progress').catch(() => null) : null,
      user ? api.get('/my/level').catch(() => null) : null,
      home && user ? api.get('/challenges').catch(() => null) : null,
      home && user ? api.get('/challenges/mine').catch(() => null) : null,
    ]).then(([list, history, stats, practice, attempts]) => {
      const tasks = practice?.data.challenges
      const lessons = history?.data.progress.find(p => p.courseSlug === 'javascript-fundamentals')?.completedLessons
      const remaining = attempts && tasks?.filter(c => !attempts.data.solved.includes(c.slug))
      const suggested = remaining?.find(task => lessons?.includes(task.lesson)) || remaining?.[0]
      if (live) setData({ courses: list.data.courses, progress: history?.data.progress || [],
        stats: stats?.data, suggested, missing: user && !history })
    }).catch(e => { if (live) setError(e.message) })
    return () => { live = false }
  }, [user, reload, home])
  const courses = data?.courses || []
  const completed = data?.progress.filter(p => p.percent === 100).length
  const count = data?.progress.reduce((sum, p) => sum + p.completedLessons.length, 0)
  const ongoing = data?.progress.find(p => p.percent < 100 && courses.some(c => c.slug === p.courseSlug))
  const resume = ongoing && { ...courses.find(c => c.slug === ongoing.courseSlug), percent: ongoing.percent }
  const visible = home ? courses.slice(0, 4) : courses.filter(c =>
    (level === 'All levels' || level === c.level) &&
    [c.title, c.category, ...c.tags].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
  return <div className={home ? "uni space-home" : "uni space-list"}>
    {home ? <Hero user={user} resume={resume} courses={courses}/> :
      <><div className="uni-kicker"><BookOpen size={17}/> Learning library</div><h1>Courses</h1>
        <div className="uni-filters">
          <label className="uni-row"><Search size={20}/><input aria-label="Search courses" placeholder="Search by subject or technology" value={query} onChange={e => setQuery(e.target.value)}/></label>
          <select aria-label="Course level" value={level} onChange={e => setLevel(e.target.value)}>
            {['All levels', ...new Set(courses.map(c => c.level))].map(l => <option key={l}>{l}</option>)}
          </select>
        </div></>}
    {data && user && !data.missing && <div className="uni-row uni-stats">
      <span>{completed} course{completed !== 1 && 's'} completed</span>
      <span>{count} lesson{count !== 1 && 's'} done</span>
      {data.stats && <a href="#/achievements">{data.stats.xp} XP · {data.stats.levelName}</a>}
      {data.suggested && <a className="next-task" href={'#/challenges/' + data.suggested.slug}>
        Next challenge · {data.suggested.title} <ArrowRight size={17}/></a>}
    </div>}
    {data?.missing && <p role="alert">Your progress is temporarily unavailable.</p>}
    {home && <div className="uni-between uni-heading"><h2>Featured courses</h2><a className="uni-link" href="#/courses">All courses <ArrowUpRight size={17}/></a></div>}
    {error ? <p role="alert">{error} <button className="uni-link" onClick={() => { setError(''); setReload(reload + 1) }}>Try again</button></p> :
      !data ? <p role="status">Loading courses…</p> : !visible.length ?
        <div className="uni-panel">No courses found. <button className="uni-link" onClick={() => { setQuery(''); setLevel('All levels') }}>Clear filters</button></div> :
        <div className="uni-grid">{visible.map(c => {
          const progress = data.progress.find(p => p.courseSlug === c.slug)
          return <a key={c.slug} className="uni-course" style={{ '--accent': palette[c.slug.split('-')[0]] || '#9289ff' }} href={'#/learn/' + c.slug}>
            <CourseCover slug={c.slug}/>
            <div className="uni-body">
              <div className="uni-between"><small>{c.category}</small><span>{c.level}</span></div>
              <h3>{c.title}</h3>
              {!home && <p>{c.description}</p>}
              <div className="uni-row uni-meta"><BookOpen/>{c.lessonCount} lessons <Clock3/>{c.totalMinutes} min</div>
              {progress && <div className="uni-row"><progress aria-label="Course progress" value={progress.percent} max="100"/>{progress.percent}%</div>}
            </div>
          </a>
        })}</div>}
    {home && <div className="launchpad">
      <a href="#/challenges"><CodeXml/>Solve a challenge<ArrowUpRight/></a>
      <a href="#/projects"><FlaskConical/>Build a project<ArrowUpRight/></a>
      <a href="#/community"><Sparkles/>Join the community<ArrowUpRight/></a>
    </div>}
  </div>
}
