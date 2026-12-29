import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Clock3, CodeXml, ListChecks } from 'lucide-react'
import { navigate } from '../../router'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthContext'

import useActivity from '../../useActivity'
import DraftChoice from '../../components/DraftChoice'

function Notes({ user, path }) {
  const draft = useActivity(user, path, '')
  return <div className="lesson-notes">
    <div className="uni-between"><strong>Private notes</strong><small role="status">{draft.status}</small></div>
    <DraftChoice draft={draft}/>
    <textarea aria-label="Private notes" maxLength={4000} rows={3} disabled={!draft.ready} value={draft.value}
      onChange={e => draft.edit(e.target.value)} placeholder="Write down a question or idea…"/>
  </div>
}

const practice = { 'm0-l2': 'best-score', 'm1-l0': 'study-days', 'm1-l1': 'cart-total' }

function Quiz({ quiz, next }) {
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/quizzes/' + quiz._id + '/attempt', {
        answers: quiz.questions.map((_, questionIndex) => ({ questionIndex, selected: answers[questionIndex] })),
      })
      setResult(data.attempt)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  if (result) return <div role="status">
    <h2>{result.passed ? 'Quiz passed' : 'Keep practicing'} · {result.percent}%</h2>
    <p>You earned {result.score} of {result.totalMarks} marks. The passing score is {quiz.passPercent}%.</p>
    <div className="uni-row">
      <button className="uni-btn uni-alt" onClick={() => { setResult(null); setAnswers({}) }}>Try again</button>
      <a className="uni-btn" href={next || '#/courses'}>{next ? 'Next lesson' : 'Browse courses'} <ArrowRight size={17}/></a>
    </div>
  </div>
  return <form onSubmit={submit}>
    {quiz.questions.map((q, i) => <fieldset key={i} disabled={busy}>
      <legend>{i + 1}. {q.question}</legend>
      {q.options.map((option, j) => <label key={j}><input type="radio" name={'q' + i} required
        onChange={() => setAnswers({ ...answers, [i]: j })}/>{option}</label>)}
    </fieldset>)}
    {error && <p role="alert">{error}</p>}
    <button className="uni-btn" disabled={busy}>{busy ? 'Scoring…' : 'Submit answers'}</button>
  </form>
}

export default function Learn({ slug, step }) {
  const { user } = useAuth()
  const [chapters, showChapters] = useState(false)
  const [course, setCourse] = useState(null)
  const [history, setHistory] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let live = true
    Promise.all([
      api.get('/courses/' + slug),
      user && api.get('/courses/my/progress'),
      user && step?.startsWith('quiz-') && api.get('/quizzes/course/' + slug),
    ]).then(([detail, progress, tests]) => {
      if (!live) return
      setCourse(detail.data.course)
      setHistory(progress?.data.progress.find(p => p.courseSlug === slug))
      setQuiz(tests?.data?.quizzes.find(q => 'quiz-' + q.moduleId === step))
    }).catch(err => { if (live) setError(err.message) })
    return () => { live = false }
  }, [slug, step, user, retry])
  const back = <a className="uni-link" href="#/courses"><ArrowLeft size={16}/> All courses</a>
  if (!course) return <div className="uni">{back}<div className="uni-panel">{error ?
    <p role="alert">{error} <button className="uni-link" onClick={() => { setError(''); setRetry(retry + 1) }}>Retry</button></p> :
    <p role="status">Loading lesson…</p>}</div></div>
  const done = history?.completedLessons || []
  const groups = course.modules.map((m, i) => m.quiz ? [...m.lessons, { ...m.quiz, id: 'quiz-' + i, quiz: true }] : m.lessons)
  const steps = groups.flat()
  const first = steps.find(s => !s.quiz && !done.includes(s.id))
  const current = steps.find(s => s.id === step) || first || steps[0]
  const index = steps.indexOf(current)
  const url = s => s && `#/learn/${slug}/${s.id}`
  const next = url(steps[index + 1])
  const login = <a className="uni-btn" href={`#/login/learn/${slug}/${current.id}`}>Sign in to {current.quiz ? 'take the quiz' : 'save progress'}</a>
  async function complete() {
    setSaving(true)
    setError('')
    try {
      const { data } = await api.post(`/courses/${slug}/lessons/${current.id}/complete`, {})
      if (next) navigate(next.slice(1))
      else setHistory(data.progress)
    } catch (err) { setError(err.message) }
    finally { setSaving(false) }
  }
  return <div className="uni">
    {back}
    <div className="uni-reader">
      <button className="uni-btn uni-alt chapter-toggle" aria-expanded={chapters} onClick={() => showChapters(!chapters)}><ListChecks size={18}/> Chapters · {history?.percent || 0}%</button>
      <aside className="uni-panel" data-open={chapters}>
        <h3>{course.title}</h3>
        <div className="uni-row uni-meta"><progress aria-label="Course progress" max="100" value={history?.percent || 0}/>{history?.percent || 0}%</div>
        {groups.map((group, i) => <details key={i} open={group.includes(current)}>
          <summary>{i + 1}. {course.modules[i].title}</summary>
          {group.map(s => <a key={s.id} aria-current={current === s ? 'step' : undefined} href={url(s)}>
            {s.quiz ? <ListChecks/> : done.includes(s.id) ? <CheckCircle2/> : <Circle/>}{s.title}</a>)}
        </details>)}
      </aside>
      <article className="uni-panel">
        <div className="uni-kicker">{current.quiz ? 'Module quiz' : <><Clock3 size={16}/>{current.durationMinutes} min lesson</>}</div>
        <h1>{current.title}</h1>
        {current.quiz ? !user ? login : quiz ? <Quiz quiz={quiz} next={next}/> : <p>Quiz unavailable.</p> : <>
          {current.content.trim().split(/\n\s*\n/).map((text, i) =>
            /^(const |let |function |SELECT |import |for |if |<|app\.|db\.|use[A-Z])/.test(text) ?
              <pre key={i}>{text}</pre> : <p key={i}>{text}</p>)}
          {current.starterCode && <><h3>Try it yourself</h3><pre>{current.starterCode.trim()}</pre>
            {['javascript-fundamentals', 'sql-basics'].includes(slug) &&
              <a className="uni-link" href={`#/code/${slug}/${current.id}`}><CodeXml size={20}/> Open example in Code Lab</a>}
          </>}
          {slug === 'javascript-fundamentals' && practice[current.id] &&
            <div className="lesson-challenge"><a href={'#/challenges/' + practice[current.id]} className="uni-link">Practice this lesson <ArrowRight size={17}/></a></div>}
          {user && <Notes user={user} key={current.id} path={'learn/' + slug + '/' + current.id}/>}
          {error && <p role="alert">{error}</p>}
          <div className="uni-between uni-actions">
            {user && !done.includes(current.id) ? <button className="uni-btn" disabled={saving} onClick={complete}>
              {saving ? 'Saving…' : 'Mark complete'} <CheckCircle2 size={18}/></button> :
              user ? <strong>Lesson complete</strong> : login}
            {next && <a className="uni-link" href={next}>{steps[index + 1].quiz ? 'Take quiz' : 'Next lesson'} <ArrowRight size={17}/></a>}
          </div>
        </>}
        {index > 0 && <a className="uni-link uni-previous" href={url(steps[index - 1])}><ArrowLeft size={16}/> Previous</a>}
      </article>
    </div>
  </div>
}
