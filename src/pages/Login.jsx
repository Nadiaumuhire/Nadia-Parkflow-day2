import { useState } from 'react'
import { useParking } from '../context/ParkingContext.jsx'
export default function Login() {
  const { login } = useParking()
  const [id, setId] = useState(''), [pw, setPw] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState({})
  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!id.trim()) er.id = 'Enter your email or phone number.'
    else if (!/^\S+@\S+\.\S+$/.test(id) && !/^\+?\d{9,13}$/.test(id.replace(/\s/g, ''))) er.id = 'Enter a valid email or phone number.'
    if (!pw) er.pw = 'Enter your password.'
    else if (pw.length < 6) er.pw = 'Password must be at least 6 characters.'
    if (!er.id && !er.pw) { const m = login(id, pw); if (m) er.form = m }
    setErr(er)
  }
  return (
    <div className="login">
      <section className="hero">
        <div className="brand"><span className="logo">P</span> ParkFlow</div>
        <span className="tag">PARKING MANAGEMENT PORTAL</span>
        <h1>Keep parking moving.</h1>
        <p>Manage arrivals, departures and parking spaces from one workspace.</p>
        <div className="lot" aria-hidden="true">
          {[[0, 4], [3]].map((occ, r) => (
            <div key={r} className="lotblock">
              <div className="lotrow">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`bay ${occ.includes(i) ? 'taken' : ''} ${r === 0 && i === 2 ? 'pick' : ''}`}>{occ.includes(i) && <b className="car"><i /></b>}</span>)}</div>
              {r === 0 && <div className="lotlane"><u /><em>▶</em></div>}
            </div>
          ))}
        </div>
        <div className="legend"><span><i className="free" /> Available space</span><span><i className="occ" /> Occupied space</span></div>
        <footer><span>PARKFLOW / OPERATIONS</span><span>CENTRAL GARAGE</span></footer>
      </section>
      <form className="loginform" onSubmit={submit} noValidate>
        <h2>Welcome back</h2><p>Sign in to start your parking shift.</p>
        {err.form && <div className="alert" role="alert">{err.form}</div>}
        <label className="field"><span>Email or phone number</span><input value={id} onChange={(e) => setId(e.target.value)} placeholder="Enter your email or phone number" autoComplete="username" />{err.id && <em role="alert">{err.id}</em>}</label>
        <label className="field"><span>Password</span><div className="pw"><input type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Enter your password" autoComplete="current-password" /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div>{err.pw && <em role="alert">{err.pw}</em>}</label>
        <div className="row"><label className="check"><input type="checkbox" /> Remember me</label><a href="#forgot">Forgot password?</a></div>
        <button className="btn primary wide">Sign in →</button>
        <small className="hint">For authorized parking attendants only. Demo: nadia@parkflow.rw / Park@1234</small>
      </form>
    </div>
  )
}
