import { useEffect, useState } from 'react'
import { useParking } from '../context/ParkingContext.jsx'
import { api } from '../api.js'
import LotIllustration from '../components/LotIllustration.jsx'
const Ico = ({ children }) => <svg className="lg-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
const Mail = () => <Ico><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></Ico>
const Lock = () => <Ico><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></Ico>
const Eye = ({ off }) => <Ico><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</Ico>
const Shield = () => <Ico><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" /></Ico>
const Logo = () => <div className="lg-brand"><span className="lg-logo"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#0f1b3d" strokeWidth="3.2" strokeLinejoin="round" aria-hidden="true"><path d="M8 20V4h5a5 5 0 010 10H8" /></svg></span>ParkFlow</div>
export default function Login() {
  const { login, loadError } = useParking()
  const [roles, setRoles] = useState([]), [role, setRole] = useState(''), [id, setId] = useState(''), [pw, setPw] = useState('')
  const [show, setShow] = useState(false), [err, setErr] = useState({}), [submitting, setSubmitting] = useState(false)
  const [rolesError, setRolesError] = useState(''), [rolesLoading, setRolesLoading] = useState(true), [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    setRolesLoading(true)
    api('/auth/roles')
      .then((result) => {
        if (!active) return
        setRoles(result)
        setRolesError(result.length ? '' : 'No roles are configured in the database.')
      })
      .catch((error) => {
        if (active) setRolesError(`${error.message} Start the API with "npm run server" in a second terminal, then retry.`)
      })
      .finally(() => { if (active) setRolesLoading(false) })
    return () => { active = false }
  }, [retry])
  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!role) er.role = 'Choose your role.'
    if (!id.trim()) er.id = 'Enter your email or phone number.'
    else if (!/^\S+@\S+\.\S+$/.test(id) && !/^\+?\d{9,13}$/.test(id.replace(/\s/g, ''))) er.id = 'Enter a valid email or phone number.'
    if (!pw) er.pw = 'Enter your password.'
    else if (pw.length < 6) er.pw = 'Password must be at least 6 characters.'
    if (!er.role && !er.id && !er.pw) {
      setSubmitting(true)
      const message = await login(id, pw, role)
      if (message) er.form = message
      setSubmitting(false)
    }
    setErr(er)
  }
  return (
    <div className="lg">
      <section className="lg-hero">
        <Logo />
        <div className="lg-mid">
          <span className="lg-tag">PARKING MANAGEMENT PORTAL</span>
          <h1>Keep parking moving.</h1>
          <p>Manage arrivals, departures and parking spaces from one workspace.</p>
          <LotIllustration />
          <div className="lg-legend"><span><i className="m" />Available space</span><span><i className="p" />Occupied space</span></div>
        </div>
        <footer><span>PARKFLOW / OPERATIONS</span><span>CENTRAL GARAGE</span></footer>
      </section>
      <div className="lg-pane">
        <form className="lg-form" onSubmit={submit} noValidate autoComplete="off">
          <div className="lg-mbrand"><Logo /></div>
          <h2>Welcome back</h2><p className="lg-sub">Sign in to start your parking shift.</p>
          {(err.form || loadError) && <div className="notice" role="alert">{err.form || loadError}</div>}
          <label className="lg-field"><span>Sign in as</span>
            <select value={role} onChange={(e) => setRole(e.target.value)} name="parkflow-login-role" disabled={rolesLoading || !roles.length}>
              <option value="">{rolesLoading ? 'Loading roles…' : 'Choose your role'}</option>
              {roles.map((item) => <option key={item.role_id} value={item.role_id}>{item.role_name}</option>)}
            </select>
            {rolesError && <em role="alert">{rolesError} <button type="button" className="link" onClick={() => setRetry((value) => value + 1)}>Retry</button></em>}
            {err.role && <em role="alert">{err.role}</em>}</label>
          <label className="lg-field"><span>Email or phone number</span>
            <div className="lg-input"><Mail /><input value={id} onChange={(e) => setId(e.target.value)} placeholder="Enter your email or phone number" autoComplete="off" name="parkflow-login-id" /></div>
            {err.id && <em role="alert">{err.id}</em>}</label>
          <label className="lg-field"><span>Password</span>
            <div className="lg-input"><Lock /><input type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Enter your password" autoComplete="new-password" name="parkflow-login-pw" />
              <button type="button" className="lg-eye" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}><Eye off={show} /></button></div>
            {err.pw && <em role="alert">{err.pw}</em>}</label>
          <div className="lg-row"><label className="lg-check"><input type="checkbox" />Remember me</label><a href="#forgot">Forgot password?</a></div>
          <button className="lg-btn" disabled={submitting || rolesLoading || !roles.length}>{submitting ? 'Signing in…' : 'Sign in'} <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
          <p className="lg-note"><Shield />For authorized parking attendants only</p>
        </form>
      </div>
    </div>
  )
}
