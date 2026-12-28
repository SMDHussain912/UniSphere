import { useEffect, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, Atom, BookOpen, BriefcaseBusiness, Clock3, CodeXml,
  Database, FlaskConical, GraduationCap, Hexagon, Search, Users, Trophy,
} from 'lucide-react'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthContext'

const paths = [
  ['challenges', 'Challenges', Trophy],
  ['exams', 'Exams', GraduationCap],
  ['jobs', 'Find jobs', BriefcaseBusiness],
  ['community', 'Community', Users],
]

function CourseCover({ slug }) {
  const type = slug.split('-')[0]
  return <div aria-hidden="true" className={'uni-cover uni-' + type}>
    <div className="uni-orbits" />
    <div className="uni-emblem">
      {type === 'react' ? <Atom size={68} strokeWidth={1.4}/> :
        type === 'sql' ? <Database size={55} strokeWidth={1.6}/> :
        type === 'nodejs' ? <><Hexagon size={70} strokeWidth={1.5}/><span>JS</span></> :
        type === 'javascript' ? 'JS' : <CodeXml size={56}/>}
    </div>
  </div>
}

function Hero({ user, resume }) {
  return <>
    <section className="uni-hero">
      <div className="uni-copy">
        <div className="uni-kicker"><span/> {user ? 'Your learning space' : 'Interactive learning'}</div>
        <h1>{user ? <>Welcome back,<br/><em>{user.fullname?.firstname || 'learner'}.</em></> :
          <>Learn to code.<br/><em>Build real skills.</em></>}</h1>
        <p>{resume ? `${resume.title} · ${resume.percent}% complete` :
          'Explore short lessons, run code in your browser and put your skills to work on projects.'}</p>
        <div className="uni-row">
          <a className="uni-btn" href={resume ? '#/learn/' + resume.slug : '#/courses'}>{resume ? 'Resume course' : 'Explore courses'} <ArrowRight size={18}/></a>
          <a className="uni-btn uni-glass" href="#/code"><CodeXml size={20}/> Open lab</a>
        </div>
      </div>
      <img src="/workstation.svg" alt="" fetchPriority="high"/>
    </section>
    <nav className="uni-shortcuts" aria-label="Explore UniSphere">
      {paths.map(([route, label, Icon]) => <a key={route} href={'#/' + route}>
        <i><Icon size={21}/></i>{label}<ArrowUpRight size={17}/></a>)}
    </nav>
  </>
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
    ]).then(([list, history, stats]) => {
      if (live) setData({ courses: list.data.courses, progress: history?.data.progress || [],
        stats: stats?.data, missing: user && !history })
    }).catch(e => { if (live) setError(e.message) })
    return () => { live = false }
  }, [user, reload])
  const courses = data?.courses || []
  const completed = data?.progress.filter(p => p.percent === 100).length
  const count = data?.progress.reduce((sum, p) => sum + p.completedLessons.length, 0)
  const ongoing = data?.progress.find(p => p.percent < 100 && courses.some(c => c.slug === p.courseSlug))
  const resume = ongoing && { ...courses.find(c => c.slug === ongoing.courseSlug), percent: ongoing.percent }
  const visible = home ? courses.slice(0, 4) : courses.filter(c =>
    (level === 'All levels' || level === c.level) &&
    [c.title, c.category, ...c.tags].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
  return <div className="uni">
    {home ? <Hero user={user} resume={resume}/> :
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
    </div>}
    {data?.missing && <p role="alert">Your progress is temporarily unavailable.</p>}
    {home && <div className="uni-between uni-heading"><h2>Featured courses</h2><a className="uni-link" href="#/courses">View all <ArrowRight size={17}/></a></div>}
    {error ? <p role="alert">{error} <button className="uni-link" onClick={() => { setError(''); setReload(reload + 1) }}>Try again</button></p> :
      !data ? <p role="status">Loading courses…</p> : !visible.length ?
        <div className="uni-panel">No courses found. <button className="uni-link" onClick={() => { setQuery(''); setLevel('All levels') }}>Clear filters</button></div> :
        <div className="uni-grid">{visible.map(c => {
          const progress = data.progress.find(p => p.courseSlug === c.slug)
          return <a key={c.slug} className="uni-course" href={'#/learn/' + c.slug}>
            <CourseCover slug={c.slug}/>
            <div className="uni-body">
              <div className="uni-between"><small>{c.category}</small><span>{c.level}</span></div>
              <h3>{c.title}</h3>
              {!home && <p>{c.description}</p>}
              <div className="uni-row uni-meta"><BookOpen/>{c.lessonCount} lessons <Clock3/>{c.totalMinutes} min</div>
              {progress && <div className="uni-row"><progress value={progress.percent} max="100"/>{progress.percent}%</div>}
            </div>
          </a>
        })}</div>}
    {home && <a className="uni-row uni-panel uni-build" href="#/projects"><FlaskConical/> Practice with a project <ArrowRight/></a>}
  </div>
}
