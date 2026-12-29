import { useState } from 'react'
import CodeMirror, { EditorView } from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { ArrowRight, BookOpen, CheckCircle2, Clock3, Play, RotateCcw, Terminal } from 'lucide-react'
import { api } from '../../api'

import useActivity from '../../useActivity'
import DraftChoice from '../../components/DraftChoice'

const extensions = [javascript(), EditorView.lineWrapping]

function Hint({ task, attemptId }) {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function getHint(consent) {
    setBusy(true)
    setError('')
    try {
      const res = await api.post('/ai/challenges/' + task.slug + '/hint', { attemptId, consent })
      setData(res.data)
      if (consent && !res.data.generated) setError('Tutor unavailable. Your lesson hint is still here.')
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <div className="lesson-challenge">
    {!data ? <button className="uni-link" disabled={busy} onClick={() => getHint(false)}>Show lesson hint</button> : <>
      <p>{data.hint}</p>
      <a className="uni-link" href={'#/learn/javascript-fundamentals/' + data.lesson}>{data.context.lesson} ↗</a>
      {data.available && !data.generated && <details>
        <summary>Ask the AI tutor</summary>
        <p>Only the following text will be sent to OpenAI.</p>
        <pre>{JSON.stringify(data.context, null, 2)}</pre>
        <button className="uni-btn uni-alt" disabled={busy} onClick={() => getHint(true)}>Share this context and get a hint</button>
      </details>}
    </>}
    {error && <p role="alert">{error}</p>}
  </div>
}

export default function Playground({ task, user, solved }) {
  const draft = useActivity(user, 'challenges/' + task.slug + '/' + task.version, task.starterCode, 'signin:' + task.slug + ':' + task.version)
  const code = draft.value
  const [panel, setPanel] = useState('Problem')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState('')
  const [complete, setComplete] = useState(solved)
  function edit(value) {
    draft.edit(value)
    setResult(null)
  }
  const valid = !!user && draft.ready && !busy && !!code.trim() && code.length <= 40000
  async function check(action) {
    if (!valid) return
    setPanel('Output')
    setBusy(action)
    setResult(null)
    try {
      if (action === 'run') {
        const { data } = await api.post('/code/run', { language: task.language, code })
        setResult({ output: [data.output, data.error, 'Exit code ' + data.exitCode].filter(Boolean).join('\n') })
      } else {
        const { data } = await api.post('/challenges/' + task.slug + '/submit', { code, version: task.version })
        setResult(data)
        if (data.passed) setComplete(true)
      }
    } catch (e) { setResult({ error: e.message }) }
    finally { setBusy('') }
  }
  return <section className="playground" onKeyDownCapture={event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      check('run')
    }
  }}>
    <div className="uni-between">
      <h1>{task.title}</h1>
      {complete && <a href={'#/projects/' + task.project} className="uni-link"><CheckCircle2 size={17}/> Solved · Try the project <ArrowRight size={17}/></a>}
    </div>
    <DraftChoice draft={draft}/>
    <div className="practice-switch">{['Problem','Editor','Output'].map(name =>
      <button key={name} aria-pressed={panel === name} onClick={() => setPanel(name)}>{name}</button>)}</div>
    <div className="uni-workspace" data-panel={panel}>
      <aside>
        <div className="uni-kicker"><Clock3 size={15}/> {task.minutes} min · {task.points} points</div>
        <h3>Your task</h3>
        <p>{task.prompt}</p>
        <h3>Example</h3>
        <pre>{task.example}</pre>
        <p>Expected return value <strong>{task.expected}</strong></p>
        <a className="uni-link" href={'#/learn/javascript-fundamentals/' + task.lesson}><BookOpen size={17}/> Review the lesson</a>
      </aside>
      <div className="challenge-editor">
        <div className="uni-toolbar uni-between">
          <div className="uni-row"><strong>JavaScript</strong>
            <button className="uni-icon" aria-label="Reset starter code" disabled={!draft.ready || !!busy} onClick={() => {
              if (window.confirm('Replace this draft with the starter code?')) edit(task.starterCode)
            }}><RotateCcw/></button>
          </div>
          {user ? <div className="uni-row">
            <button disabled={!valid} className="uni-btn uni-alt" onClick={() => check('run')}><Play size={15}/>Run</button>
            <button disabled={!valid} className="uni-btn" onClick={() => check('submit')}>Submit</button>
          </div> : <a href={'#/login/challenges/' + task.slug} className="uni-btn" onClick={draft.remember}>Sign in to run</a>}
        </div>
        <div className="uni-source">
          <CodeMirror aria-label="Challenge solution" theme="dark" height="288px" value={code}
            editable={draft.ready && !busy} extensions={extensions} onChange={edit}/>
          <div className="uni-between">
            <span>{draft.status}</span><span>{code.length} / 40000</span>
          </div>
        </div>
        <div className={result?.passed ? 'challenge-feedback planet-solved' : 'challenge-feedback'} role="status">
          <h3 className="uni-row"><Terminal size={18}/> {result?.total ? `${result.matched} of ${result.total} checks passed` : 'Output'}</h3>
          {busy ? <p>{busy === 'run' ? 'Running example…' : 'Checking your solution…'}</p> :
            result ? <pre>{result.error || result.output || result.feedback}{result.awarded ? ` +${result.awarded} learning points` : ''}</pre> :
              <p>Run the example with Ctrl / ⌘ + Enter. Submit to check additional cases.</p>}
          {result?.attemptId && !result.passed && <Hint key={result.attemptId} task={task} attemptId={result.attemptId}/>}
        </div>
      </div>
    </div>
  </section>
}
