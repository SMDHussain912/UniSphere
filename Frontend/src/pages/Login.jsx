import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getPath, navigate } from '../router'
import { CaptchaField, Field, Alert } from '../components/UI'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captcha, setCaptcha] = useState('')
  const [captchaKey, setCaptchaKey] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password, captcha)
      const [, target, ...parts] = getPath().split('/')
      navigate(['learn', 'code', 'projects', 'challenges', 'profile', 'review'].includes(target) ? [target, ...parts].join('/') : '/')
    } catch (err) {
      setCaptcha('')
      setCaptchaKey((k) => k + 1)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h2 className="heading">Welcome Back</h2>
        <p className="muted">Sign in to continue learning and access your workspace.</p>
        <Alert>{error}</Alert>
        <form className="form mt" onSubmit={submit}>
          <Field label="Email">
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password">
            <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Captcha">
            <CaptchaField value={captcha} onChange={setCaptcha} refreshKey={captchaKey} />
          </Field>
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p className="muted mt">
          New here? <a className="link" href="#/register">Create an account</a>
        </p>
      </div>
    </div>
  )
}
