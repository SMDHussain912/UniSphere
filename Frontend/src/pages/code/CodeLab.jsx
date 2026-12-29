import { useEffect, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { sql } from '@codemirror/lang-sql'
import { cpp } from '@codemirror/lang-cpp'
import { StreamLanguage } from '@codemirror/language'
import { ruby } from '@codemirror/legacy-modes/mode/ruby'
import { ArrowLeft, Play, RotateCcw, Save, Trash2, Terminal } from 'lucide-react'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthContext'

const languages = {
  javascript: ['JavaScript', javascript(), 'const skills = ["JavaScript", "SQL", "Python"]\n\nfor (const skill of skills) {\n  console.log("Learning " + skill)\n}'],
  python: ['Python', python(), 'for i in range(1, 6):\n    print(i, i ** 2)'],
  sql: ['SQL · SQLite', sql(), "SELECT 'UniSphere' AS school, 6 * 7 AS result;"],
  c: ['C', cpp(), '#include <stdio.h>\n\nint main(void) {\n  puts("Hello, UniSphere!");\n  return 0;\n}'],
  cpp: ['C++', cpp(), '#include <iostream>\n\nint main() {\n  std::cout << "Hello, UniSphere!";\n}'],
  ruby: ['Ruby', StreamLanguage.define(ruby), '3.times { |i| puts i + 1 }'],
}
const fresh = (language = 'javascript') => ({ language, code: languages[language][2], input: '', title: '' })

export default function CodeLab({ path }) {
  const { user } = useAuth()
  const [, slug, lessonId] = path.split('/')
  const storage = 'lab:' + (user?._id || user?.id || 'guest') + ':' + path
  const [draft, setDraft] = useState(() => {
    try {
      const saved = sessionStorage.getItem('guest:' + path) || sessionStorage.getItem(storage)
      if (saved) return JSON.parse(saved)
    } catch { /* Storage is optional. */ }
    return lessonId ? null : fresh()
  })
  const buffers = useRef(new Map())
  useEffect(() => {
    if (!draft) return
    try {
      sessionStorage.setItem(storage, JSON.stringify(draft))
      sessionStorage.setItem(storage + ':' + draft.language, JSON.stringify(draft))
    } catch { /* Keep editing without persistent storage. */ }
  }, [draft, storage])
  const [snippets, setSnippets] = useState([])
  const [status, setStatus] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState('')
  useEffect(() => {
    let live = true
    if (draft === null) api.get('/courses/' + slug).then(({ data }) => {
      const lesson = data.course.modules.flatMap(m => m.lessons).find(l => l.id === lessonId)
      if (!lesson?.starterCode) throw new Error('Example unavailable.')
      if (live) setDraft({ ...fresh(slug === 'sql-basics' ? 'sql' : 'javascript'), title: lesson.title, code: lesson.starterCode })
    }).catch(e => { if (live) { setDraft(fresh()); setStatus(e.message) } })
    return () => { live = false }
  }, [draft, slug, lessonId])
  useEffect(() => {
    if (!user) return
    let live = true
    try { sessionStorage.removeItem('guest:' + path) } catch { /* Storage is optional. */ }
    api.get('/code/snippets').then(({ data }) => { if (live) setSnippets(data) })
      .catch(e => { if (live) setStatus(e.message) })
    return () => { live = false }
  }, [user, path])
  if (!draft) return <p role="status">Loading example…</p>
  const { language, title, code, input, _id } = draft
  const support = Object.hasOwn(languages, language) && languages[language]
  const runnable = user && support && !busy && code.trim() && code.length <= 50000
  function replace(value) {
    setDraft(value)
    setStatus('')
    setResult(null)
  }
  function switchLanguage(next) {
    buffers.current.set(language, draft)
    let previous
    try { previous = JSON.parse(sessionStorage.getItem(storage + ':' + next)) } catch { /* optional */ }
    replace(buffers.current.get(next) || previous || fresh(next))
  }
  async function perform(action) {
    if (busy || !user) return
    setBusy(action)
    setStatus('')
    try {
      if (action === 'run') {
        setResult(null)
        const response = await api.post('/code/run', { language, code, input })
        setResult(response.data)
      } else if (action === 'delete') {
        await api.del('/code/snippets/' + _id)
        setSnippets(snippets.filter(s => s._id !== _id))
        buffers.current.delete(language)
        replace(fresh())
        setStatus('Snippet deleted.')
      } else {
        const body = { language, code, title: title.trim() }
        const { data } = _id ? await api.put('/code/snippets/' + _id, body) :
          await api.post('/code/snippets', { ...body, isPublic: false })
        setSnippets([data, ...snippets.filter(s => s._id !== data._id)])
        setDraft({ ...draft, _id: data._id })
        setStatus('Snippet saved.')
      }
    } catch (err) { setStatus(err.message) }
    finally { setBusy('') }
  }
  function remember() {
    try { sessionStorage.setItem('guest:' + path, JSON.stringify(draft)) }
    catch { setStatus('Draft storage unavailable.') }
  }
  return <div className="uni uni-lab" onKeyDownCapture={e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && runnable) { e.preventDefault(); e.stopPropagation(); perform('run') }
  }}>
    {lessonId && <a className="uni-link" href={`#/learn/${slug}/${lessonId}`}><ArrowLeft size={16}/> Back to lesson</a>}
    <div className="uni-between uni-heading"><h1>Code Lab</h1>
      {user && <select disabled={!!busy} value={_id || ''} aria-label="My snippets" onChange={e => {
        const item = snippets.find(s => s._id === e.target.value)
        replace(item ? { ...item, input: '' } : fresh())
      }}><option value="">New snippet</option>{snippets.map(s => <option key={s._id} value={s._id}>{s.title}</option>)}</select>}
    </div>
    <section className="uni-workspace">
      <div className="uni-between uni-toolbar">
        <div className="uni-row"><select aria-label="Programming language" value={language} disabled={!!busy}
          onChange={e => switchLanguage(e.target.value)}>
          {!support && <option value={language}>{language}</option>}
          {Object.entries(languages).map(([key, [name]]) => <option key={key} value={key}>{name}</option>)}
        </select>
        <button className="uni-icon" aria-label="Reset example" disabled={!support || !!busy}
          onClick={() => { if (window.confirm('Replace your code with the starter example?')) replace(fresh(language)) }}><RotateCcw/></button></div>
        {user ? <button className="uni-btn" disabled={!runnable} onClick={() => perform('run')}><Play size={16}/>{busy === 'run' ? 'Running…' : 'Run code'}</button> :
          <a className="uni-btn" href={'#/login/' + path} onClick={remember}>Sign in to run</a>}
      </div>
      <div className="uni-panes">
        <div className="uni-source">
          <CodeMirror key={_id || language} aria-label="Source code" theme="dark" height="390px" value={code} editable={!busy}
            extensions={support ? [support[1]] : []} onChange={value => replace({ ...draft, code: value })}/>
          <div className="uni-between"><span>{code.length} / 50000</span><span>Ctrl / ⌘ + Enter to run</span></div>
        </div>
        <div className="uni-results">
          <h3 className="uni-row"><Terminal size={18}/> Output</h3>
          <pre aria-live="polite">{!support ? 'This language is available for editing only.' :
            busy === 'run' ? (['cpp', 'c'].includes(language) ? 'Compiling and running in WebAssembly…' : 'Running in WebAssembly…') : result ?
              [result.output, result.error, 'Exit code ' + result.exitCode].filter(Boolean).join('\n') :
              'Run your code to see the result here.'}</pre>
          {language !== 'sql' && <label>Standard input<textarea value={input} maxLength={10000} disabled={!!busy}
            placeholder="Optional input, one value per line" onChange={e => replace({ ...draft, input: e.target.value })}/></label>}
        </div>
      </div>
    </section>
    {user && <div className="uni-row uni-save">
      <input aria-label="Snippet title" placeholder="Name this snippet" maxLength={120} value={title} disabled={!!busy} onChange={e => setDraft({ ...draft, title: e.target.value })}/>
      <button className="uni-btn uni-alt" disabled={!!busy || !title.trim() || code.length > 50000} onClick={() => perform('save')}><Save size={17}/>{_id ? 'Update' : 'Save snippet'}</button>
      {_id && <button className="uni-icon" aria-label="Delete snippet" disabled={!!busy}
        onClick={() => { if (window.confirm('Delete this saved snippet?')) perform('delete') }}><Trash2/></button>}
    </div>}
    <p role="status">{status}</p>
  </div>
}
