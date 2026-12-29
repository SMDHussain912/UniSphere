import { useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { RevisionControls } from './Revision'
import { Loader, Alert, Badge, formatDate, ProgressBar } from '../components/UI'

const badgeKind = (s) => ({ passed: 'ok', failed: 'error', reviewed: 'info', testing: 'warn', submitted: 'muted' }[s] || 'muted')
const levelKind = (d) => (d === 'beginner' ? 'ok' : d === 'advanced' ? 'warn' : 'info')

export default function ProjectDetail({ slug }) {
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submissions, setSubmissions] = useState([])
  const [repoUrl, setRepoUrl] = useState('')
  const [demoUrl, setDemoUrl] = useState('')
  const [code, setCode] = useState('')
  const [explanation, setExplanation] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let live = true
    api
      .get(`/projects/${slug}`)
      .then(async (res) => {
        if (!live) return
        setProject(res.data)
        setCode(res.data.starterCode || '')
        if (user) {
          const mine = await api.get('/projects/submissions/mine')
          if (live) {
            const history = mine.data.filter(s => s.projectId?.slug === slug)
            setSubmissions(history)
            if (history[0]?.code) setCode(history[0].code)
          }
        }
      })
      .catch((e) => { if (live) setError(e.message) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [slug, user])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNotice('')
    try {
      const res = await api.post(`/projects/${project._id}/submit`, {
        code, explanation, excerpt, repoUrl: repoUrl.trim() || undefined, demoUrl: demoUrl.trim() || undefined,
      })
      setSubmissions([res.data, ...submissions])
      setNotice('Project submitted. Run the tests to get scored.')
    } catch (err) {
      setNotice(err.message)
    } finally {
      setBusy(false)
    }
  }

  const runTests = async (id) => {
    setBusy(true)
    setNotice('')
    try {
      const res = await api.post(`/projects/submissions/${id}/test`, {})
      setSubmissions(submissions.map((s) => (s._id === id ? res.data.submission : s)))
      setNotice(res.message)
    } catch (err) {
      setNotice(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loader />
  if (error) return <Alert>{error}</Alert>
  if (!project) return <Alert>Project not found.</Alert>

  return (
    <div className="uni uni-project">
      <a href="#/projects" className="uni-link">← All projects</a>
      <h1>{project.title}</h1>
      <div className="meta">
        <Badge kind={levelKind(project.difficulty)}>{project.difficulty}</Badge>
        <span className="tag">{project.totalPoints} points</span>
        <span className="tag">~{project.estimatedHours}h</span>
      </div>
      <p className="sub mt">{project.description}</p>
      <div className="meta">
        {(project.skillKeys || []).map((s) => (
          <span className="tag" key={s}>{s}</span>
        ))}
      </div>
      <ProjectWorkspace
        project={project}
        user={user}
        submissions={submissions}
        busy={busy}
        notice={notice}
        update={item => setSubmissions(all => all.map(s => s._id === item._id ? item : s))}
        form={{ repoUrl, demoUrl, code, setRepoUrl, setDemoUrl, setCode, explanation, setExplanation, excerpt, setExcerpt }}
        runTests={runTests}
        submit={submit}
      />
    </div>
  )
}

function ProjectWorkspace({ project, user, submissions, busy, notice, form, runTests, submit, update }) {
  return (
    <>
      <div className="grid mt">
        <div className="card">
          <h3 className="card-title">Practice rubric</h3>
          {(project.testCriteria || []).map((t) => (
            <div className="row-between" key={t.name}>
              <span>{t.name}</span>
              <Badge kind="muted">{t.points} pts</Badge>
            </div>
          ))}
          <p className="muted mt">{['study-streak','cart-calculator','tournament-leaderboard'].includes(project.slug) ?
            'Keep the starter function name. Print one line per check for each input. All checks must pass across multiple examples.' :
            'Earn at least 60% by matching the expected output.'} These are practice results.</p>
        </div>
        <div className="card">
          <h3 className="card-title">Submit Your Work</h3>
          {user ? (
            <form onSubmit={submit}>
              <input type="url" aria-label="Repository URL" className="input" placeholder="Repository URL (optional)" value={form.repoUrl} onChange={(e) => form.setRepoUrl(e.target.value)} />
              <input type="url" aria-label="Demo URL" className="input mt" placeholder="Demo URL (optional)" value={form.demoUrl} onChange={(e) => form.setDemoUrl(e.target.value)} />
              <textarea className="code-editor mt" aria-label="JavaScript solution" maxLength={50000} rows={8} value={form.code} onChange={(e) => form.setCode(e.target.value)} spellCheck="false" />
              <textarea className="input mt" aria-label="Design notes" placeholder="Explain a design choice or what changed after feedback" rows={3} maxLength={1000} value={form.explanation} onChange={e => form.setExplanation(e.target.value)}/>
              <textarea className="input mt" aria-label="Code excerpt" placeholder="Optional · paste a code excerpt for review or sharing" rows={3} maxLength={4000} value={form.excerpt} onChange={e => form.setExcerpt(e.target.value)}/>
              <p>Submissions are private. Preview what others will see before sharing.</p>
              <button className="uni-btn mt" disabled={busy || !form.code.trim()}>{busy ? 'Working...' : 'Submit Project'}</button>
            </form>
          ) : (
            <p className="muted"><a className="uni-link" href={`#/login/projects/${project.slug}`}>Sign in to submit your work</a></p>
          )}
        </div>
      </div>
      {notice && <Alert kind="info">{notice}</Alert>}
      <h3 className="heading mt">Revision history</h3>
      {submissions.length === 0 ? (
        <p className="muted">No submissions yet.</p>
      ) : (
        submissions.map((s, index) => (
          <div className="card mt" key={s._id}>
            <div className="row-between">
              <div>
                <strong>Revision {submissions.length - index} · {formatDate(s.submittedAt)}</strong>
                <div className="muted">Score {s.score}/{s.maxScore}</div>
              </div>
              <div>
                <Badge kind={badgeKind(s.status)}>{s.status}</Badge>
                {s.status === 'submitted' && (
                  <button type="button" className="uni-btn" style={{ marginLeft: 8 }} disabled={busy} onClick={() => runTests(s._id)}>
                    Run Tests
                  </button>
                )}
              </div>
            </div>
            {s.status === 'testing' && <Loader />}
            {(s.testResults || []).length > 0 && (
              <div className="mt">
                {s.testResults.map((t) => (
                  <div className="row-between" key={t.name}>
                    <span>{t.name}</span>
                    <Badge kind={t.passed ? 'ok' : 'error'}>{t.passed ? `+${t.points}` : 'failed'}</Badge>
                  </div>
                ))}
                {s.testResults[0].output && <pre>{s.testResults[0].output}</pre>}
                <ProgressBar value={(s.score / (s.maxScore || 1)) * 100} />
              </div>
            )}
            <RevisionControls item={s} title={project.title} update={update} revise={item => {
              if (form.code !== item.code && !window.confirm('Replace the current editor contents with this revision?')) return
              form.setCode(item.code)
              form.setRepoUrl(item.repoUrl || '')
              form.setDemoUrl(item.demoUrl || '')
              form.setExcerpt('')
              form.setExplanation('')
              document.querySelector('.code-editor')?.focus()
            }}/>
          </div>
        ))
      )}
    </>
  )
}

