import { useState } from 'react'
import { useParking } from '../context/ParkingContext.jsx'
import { PageHead, Badge } from '../components/Common.jsx'
import { normPlate, fmtDate, fmtTime, duration } from '../utils.js'
export default function Exit({ go }) {
  const { parked, exitVehicle } = useParking()
  const [q, setQ] = useState(''), [found, setFound] = useState(null), [msg, setMsg] = useState(''), [done, setDone] = useState(null)
  const find = (e) => { e.preventDefault(); const s = parked.find((x) => x.plate === normPlate(q)); setFound(s || null); setMsg(s ? '' : 'No active parking session found for that plate.') }
  const confirm = () => { exitVehicle(found.id); setDone(found); setFound(null); setQ('') }
  return (<>
    <PageHead title="Process vehicle exit" sub="Find the active parking session and release the space." />
    {done && <div className="notice">Exit recorded. {done.plate} left space {done.slot}; it is available again. <button className="link" onClick={() => go('parking')}>View parking map →</button></div>}
    <div className="card"><h3>Find an active vehicle</h3>
      <form className="searchrow" onSubmit={find}><input aria-label="Plate number" placeholder="RDA 381M" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn primary">Find vehicle</button></form>
      {msg && <p className="empty" role="alert">{msg}</p>}</div>
    {found && <div className="two"><div className="card"><h2>{found.plate}</h2><Badge tone="orange">Occupied</Badge><dl><dt>Vehicle type</dt><dd>{found.type}</dd><dt>Driver or owner</dt><dd>{found.owner}</dd><dt>Parking space</dt><dd>{found.slot}</dd><dt>Entry</dt><dd>{fmtDate(found.entry)}, {fmtTime(found.entry)}</dd></dl></div>
      <div className="card"><h3>Exit summary</h3><dl><dt>Parking duration</dt><dd>{duration(found.entry, new Date())}</dd><dt>Exit time</dt><dd>{fmtTime(new Date())}</dd></dl><p className="muted">Space {found.slot} becomes available after you confirm.</p>
        <button className="btn primary wide" onClick={confirm}>⇥ Confirm vehicle exit</button><button className="btn wide" onClick={() => setFound(null)}>Cancel</button></div></div>}
  </>)
}
