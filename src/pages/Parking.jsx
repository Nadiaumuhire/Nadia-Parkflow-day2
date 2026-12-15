import { useState } from 'react'
import { useParking } from '../context/ParkingContext.jsx'
import SlotGrid from '../components/SlotGrid.jsx'
import { PageHead, Badge } from '../components/Common.jsx'
import { fmtTime } from '../utils.js'
export default function Parking({ go }) {
  const { parked, taken, stats } = useParking()
  const [level, setLevel] = useState('A'), [filter, setFilter] = useState('all'), [sel, setSel] = useState(null)
  const plateOf = (id) => parked.find((s) => s.slot === id)?.plate
  const s = sel && parked.find((x) => x.slot === sel)
  return (<>
    <PageHead title="Parking management" sub="Find open spaces and check the vehicles parked in each spot." action={<button className="btn primary" onClick={() => go('register')}>+ Register vehicle</button>} />
    <div className="between wrap"><div className="tabs">{['A', 'B'].map((l) => <button key={l} className={level === l ? 'on' : ''} onClick={() => { setLevel(l); setSel(null) }}>Level {l} · 12</button>)}</div>
      <div className="actions"><Badge tone="green">{stats.available} available</Badge><Badge tone="orange">{stats.occupied} occupied</Badge></div></div>
    <div className="two wide-left">
      <div className="card"><div className="between"><h3>Level {level}</h3><select aria-label="Filter spaces" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All spaces</option><option value="available">Available</option><option value="occupied">Occupied</option></select></div>
        <SlotGrid level={level} filter={filter} selected={sel} onSelect={setSel} plateOf={plateOf} taken={taken} />
        <p className="muted">Select a spot to see its availability and vehicle details.</p></div>
      <div className="card"><h3>{sel ? `Space ${sel}` : 'Space details'}</h3>
        {!sel && <p className="muted">No space selected.</p>}
        {sel && !s && <><Badge tone="green">Available</Badge><p className="muted">No vehicle is assigned to this space.</p><button className="btn primary wide" onClick={() => go('register')}>Register vehicle here</button></>}
        {s && <><Badge tone="orange">Occupied</Badge><h2>{s.plate}</h2><dl><dt>Vehicle type</dt><dd>{s.type}</dd><dt>Driver or owner</dt><dd>{s.owner}</dd><dt>Entry time</dt><dd>{fmtTime(s.entry)}</dd><dt>Session</dt><dd>{s.ref}</dd></dl><button className="btn primary wide" onClick={() => go('exit')}>Process vehicle exit</button></>}
      </div></div></>)
}
