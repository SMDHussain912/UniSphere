import { useEffect, useState } from 'react'
import { ArrowRight, Braces, Layers3 } from 'lucide-react'
import { api } from '../api'
import { Loader, Alert, Badge, EmptyState, Pagination } from '../components/UI'

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced']

const kindFor = (d) => (d === 'beginner' ? 'ok' : d === 'advanced' ? 'warn' : 'info')

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [q, setQ] = useState('')
  const [difficulty, setDifficulty] = useState('all')
  const [skillKey, setSkillKey] = useState('')
  const [query, setQuery] = useState({})

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '9' })
    if (query.q) params.set('q', query.q)
    if (query.difficulty && query.difficulty !== 'all') params.set('difficulty', query.difficulty)
    if (query.skillKey) params.set('skillKey', query.skillKey)
    let live = true
    api
      .get(`/projects?${params.toString()}`)
      .then((res) => {
        if (!live) return
        setProjects(res.data.projects || [])
        setTotalPages(res.data.pagination?.totalPages || 1)
      })
      .catch((e) => { if (live) setError(e.message) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [page, query])

  const apply = (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setPage(1)
    setQuery({ q, difficulty, skillKey })
  }

  return (
    <div className="uni uni-projects">
      <div className="uni-kicker"><Layers3 size={16}/> Hands-on practice</div>
      <h1>Projects</h1>
      <p className="sub">Choose a brief, write your solution and check the output.</p>
      <form className="toolbar" onSubmit={apply}>
        <input className="input" aria-label="Project title" placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="select" aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="all">All Levels</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
          ))}
        </select>
        <input className="input" aria-label="Skill" placeholder="Skill, e.g. JavaScript" value={skillKey} onChange={(e) => setSkillKey(e.target.value)} />
        <button className="uni-btn">Search</button>
      </form>
      <Alert>{error}</Alert>
      {loading ? (
        <Loader />
      ) : projects.length === 0 ? (
        <EmptyState label="No projects match your filters." />
      ) : (
        <div className="grid">
          {projects.map((p) => (
            <div className="uni-panel" key={p._id}>
              <Braces className="uni-project-icon" size={44}/>
              <div className="row-between">
                <h3 className="card-title">{p.title}</h3>
                <Badge kind={kindFor(p.difficulty)}>{p.difficulty}</Badge>
              </div>
              <p className="muted mt">{p.description}</p>
              <div className="meta">
                {(p.skillKeys || []).map((s) => (
                  <span className="tag" key={s}>{s}</span>
                ))}
              </div>
              <p className="muted mt">
                {p.totalPoints} points &nbsp;•&nbsp; ~{p.estimatedHours}h estimated
              </p>
              <div className="mt">
                <a href={`#/projects/${p.slug}`} className="uni-link">Start project <ArrowRight size={17}/></a>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  )
}
