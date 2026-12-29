import { useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'

function Preview({ item }) {
  return <div className="revision-preview">
    <h2>{item.title}</h2>
    <p>Revision from {new Date(item.submittedAt).toLocaleString()}</p>
    <strong>Practice rubric v{item.rubricVersion || 1} · {item.status} · {item.score}/{item.maxScore}</strong>
    {(item.checks || item.testResults || []).map(c => <p key={c.name}>{c.name} · {c.passed ? 'Passed' : 'Retry'}</p>)}
    {item.explanation && <><h3>Design notes</h3><p>{item.explanation}</p></>}
    {item.excerpt && <><h3>Selected code</h3><pre>{item.excerpt}</pre></>}
  </div>
}

function Safety({ id, reviewId, onBlock }) {
  const [status, setStatus] = useState('')
  async function act(action) {
    const reason = action === 'report' ? window.prompt('What should a moderator know?') : ''
    if (action === 'report' ? !reason : !window.confirm('Block future reviews with this person and cancel all invitations between you?')) return
    try {
      const res = await api.post('/projects/revisions/' + id + '/safety', { reviewId, action, reason })
      setStatus(res.message)
      if (action === 'block') onBlock()
    } catch (e) { setStatus(e.message) }
  }
  return <div className="uni-row safety">
    <button onClick={() => act('report')}>Report</button>
    <button onClick={() => act('block')}>Block peer</button><span role="status">{status}</span>
  </div>
}

export function RevisionControls({ item, title, update, revise }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  async function manage(action) {
    setBusy(true)
    try {
      const { data } = await api.post('/projects/revisions/' + item._id + '/access', { action, email })
      update(data)
      setEmail('')
      setNotice({ invite:'Invitation added to their review inbox.', revoke:'Invitation revoked.', share:'Link created.', unshare:'Link revoked.', read:'Feedback marked as read.' }[action])
    } catch (e) { setNotice(e.message) }
    finally { setBusy(false) }
  }
  const link = window.location.href.split('#')[0] + '#/share/' + item.shareId
  return <div className="revision">
    <div className="uni-row">
      <button className="uni-link" onClick={() => revise(item)}>Revise this solution ↗</button>
      {item.reviews.some(r => !item.reviewedAt || r.updatedAt > item.reviewedAt) &&
        <button disabled={busy} className="uni-link" onClick={() => manage('read')}>Mark feedback read</button>}
    </div>
    {item.reviews.map(r => <div key={r._id} className="revision-preview">
      <strong>Peer feedback · {r.rating}/5</strong><p>{r.feedback}</p>
      <Safety id={item._id} reviewId={r._id} onBlock={() => window.location.reload()}/>
    </div>)}
    <details><summary>Preview &amp; share this revision</summary>
      <p>Only the information in this preview is shared. Your full solution, links and feedback stay private.</p>
      <Preview item={{ ...item, title }}/>
      {item.invited ? <button className="uni-link" disabled={busy} onClick={() => manage('revoke')}>Revoke reviewer access</button> :
        item.excerpt ? <form className="uni-row" onSubmit={e => { e.preventDefault(); manage('invite') }}>
          <input type="email" className="input" required aria-label="Reviewer email" placeholder="Reviewer email" value={email} onChange={e => setEmail(e.target.value)}/>
          <button className="uni-btn uni-alt" disabled={busy}>Invite reviewer</button>
        </form> : <p>Include a code excerpt in a new revision to request feedback.</p>}
      {item.shareId ? <div className="uni-row">
        <a className="uni-link" href={link}>View public entry ↗</a>
        <button className="uni-link" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setNotice('Copied link.') }
          catch { setNotice(link) }
        }}>Copy link</button>
        <button disabled={busy} className="uni-link" onClick={() => manage('unshare')}>Revoke public link</button>
      </div> : item.status === 'passed' && <button className="uni-btn" disabled={busy} onClick={() => manage('share')}>Create public portfolio link</button>}
      <p role="status">{notice}</p>
    </details>
  </div>
}

export default function Revision({ id, shared }) {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const path = '/projects/revisions/' + (shared ? 'shared/' : '') + encodeURIComponent(id)
  useEffect(() => {
    let live = true
    if (user || shared) api.get(path).then(r => { if (live) setData(r.data) })
      .catch(e => { if (live) setMessage(e.message) })
    return () => { live = false }
  }, [user, shared, path])
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await api.post(path + '/review', Object.fromEntries(new FormData(event.target)))
      setDone(true)
      setMessage('Feedback sent to the author.')
    } catch (e) { setMessage(e.message) }
    finally { setBusy(false) }
  }
  if (!user && !shared) return <div className="uni"><a className="uni-btn" href={'#/login/review/' + id}>Sign in to review</a></div>
  return <div className="uni uni-project revision uni-panel">
    <div className="uni-kicker">{shared ? 'Portfolio · Practice project' : 'Private peer review'}</div>
    {data ? <>
      <Preview item={data}/>
      {!shared && !data.owner && <>
        {!done && <form onSubmit={submit}>
          <label>Rating <select name="rating" required defaultValue=""><option value="" disabled>Select</option>
            {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label>
          <textarea required maxLength={1000} name="feedback" aria-label="Feedback" rows={4} placeholder="What worked? What should the author try next?"/>
          <button className="uni-btn" disabled={busy}>Send feedback</button>
        </form>}
        <Safety id={id} onBlock={() => { setData(null); setMessage('Peer blocked.') }}/>
      </>}
    </> : !message && <p>Loading revision…</p>}
    <p role="status">{message}</p>
  </div>
}
