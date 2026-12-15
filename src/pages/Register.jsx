import { useState } from 'react'
import { useParking } from '../context/ParkingContext.jsx'
import { TYPES, SLOTS } from '../data.js'
import { Field, PageHead, Badge } from '../components/Common.jsx'
import { fmtDate, fmtTime } from '../utils.js'
const blank = { plate: '', type: 'Sedan', owner: '', phone: '', slot: '', photo: null }
export default function Register({ go }) {
  const { register, taken } = useParking()
  const [f, setF] = useState(blank), [errors, setErrors] = useState({}), [done, setDone] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const pick = (e) => { const file = e.target.files[0]; if (file && file.type.startsWith('image/')) setF({ ...f, photo: URL.createObjectURL(file) }) }
  const submit = (e) => { e.preventDefault(); const r = register(f); if (r.errors) setErrors(r.errors); else { setErrors({}); setDone(r.session) } }
  if (done) return (<>
    <PageHead title="Vehicle registered" sub={`${done.plate} is now parked in space ${done.slot}.`} />
    <div className="card ticket"><Badge tone="green">Entry confirmed</Badge><h2>{done.ref}</h2>
      <dl><dt>Vehicle</dt><dd>{done.plate} · {done.type}</dd><dt>Driver</dt><dd>{done.owner}</dd><dt>Space</dt><dd>{done.slot}</dd><dt>Entry</dt><dd>{fmtDate(done.entry)}, {fmtTime(done.entry)}</dd></dl>
      {done.photo && <img src={done.photo} alt="Vehicle" />}
      <div className="actions"><button className="btn" onClick={() => { setDone(null); setF(blank) }}>Register another</button><button className="btn primary" onClick={() => go('parking')}>View parking map</button></div></div></>)
  const now = new Date()
  return (<>
    <PageHead title="Register vehicle" sub="Record an arrival and assign an available parking space." action={<button className="btn" onClick={() => go('parking')}>View parking map</button>} />
    <form className="two wide-left" onSubmit={submit} noValidate>
      <div className="card"><h3>Vehicle details</h3><p className="muted">Fields marked * are required</p>
        <div className="formgrid">
          <Field label="Number plate *" error={errors.plate}><input className={errors.plate ? 'bad' : ''} value={f.plate} onChange={set('plate')} placeholder="RDA 381M" /></Field>
          <Field label="Vehicle type *"><select value={f.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Driver or owner name *" error={errors.owner}><input value={f.owner} onChange={set('owner')} placeholder="Full name" /></Field>
          <Field label="Phone number (optional)" error={errors.phone}><input value={f.phone} onChange={set('phone')} placeholder="+250 788 806 976" /></Field>
        </div>
        <h3>Parking assignment</h3>
        <div className="formgrid">
          <Field label="Parking space *" error={errors.slot}><select value={f.slot} onChange={set('slot')}><option value="">Select available space</option>{SLOTS.filter((s) => !taken.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.id} · Level {s.level}</option>)}</select></Field>
          <Field label="Entry date"><input value={fmtDate(now)} readOnly /></Field>
          <Field label="Entry time"><input value={fmtTime(now)} readOnly /></Field>
          <Field label="Vehicle photo (optional)"><input type="file" accept="image/*" capture="environment" onChange={pick} /></Field>
        </div>
        {f.photo && <div className="photo"><img src={f.photo} alt="Vehicle preview" /><button type="button" className="btn" onClick={() => setF({ ...f, photo: null })}>Remove photo</button></div>}
        <div className="actions end"><button type="button" className="btn" onClick={() => go('dashboard')}>Cancel</button><button className="btn primary">✓ Save and register</button></div></div>
      <div><div className="card"><h3>Assigned space</h3>{f.slot ? <p><b className="big">{f.slot}</b> <Badge tone="green">Available</Badge><br /><small className="muted">This spot will be marked occupied once the vehicle is registered.</small></p> : <p className="muted">No space selected yet.</p>}</div>
        <div className="card"><h3>Before registering</h3><ul className="checks"><li>Match the plate to the physical vehicle</li><li>Confirm the driver and vehicle type</li><li>Guide the driver to the assigned space</li></ul></div></div>
    </form></>)
}
