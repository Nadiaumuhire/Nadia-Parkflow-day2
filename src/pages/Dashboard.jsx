import { useParking } from '../context/ParkingContext.jsx'
import { Stat, PageHead } from '../components/Common.jsx'
import { fmtTime } from '../utils.js'
export default function Dashboard({ go }) {
  const { stats, sessions, floors } = useParking()
  const pct = stats.total ? Math.round((stats.occupied / stats.total) * 100) : 0
  const hours = Array.from({ length: 10 }, (_, i) => 8 + i)
  const count = (h, k) => sessions.filter((s) => new Date(k === 'in' ? s.entry : s.exit || 0).getHours() === h).length
  const max = Math.max(1, ...hours.map((h) => count(h, 'in')))
  const recent = sessions.flatMap((s) => [{ t: s.entry, txt: `Entry · Space ${s.slot}`, p: s.plate, in: true }, ...(s.exit ? [{ t: s.exit, txt: `Exit · Space ${s.slot}`, p: s.plate }] : [])]).sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 5)
  return (<>
    <PageHead title="Dashboard" sub="Monitor parking availability and vehicle activity." action={<div className="actions"><button className="btn" onClick={() => go('records')}>View records</button><button className="btn primary" onClick={() => go('register')}>+ Register vehicle</button></div>} />
    <div className="stats">
      <Stat label="Total parking spaces" value={stats.total} sub={`Across ${floors.length} floors`} />
      <Stat label="Available spaces" value={stats.available} sub="Ready to assign" tone="green" />
      <Stat label="Occupied spaces" value={stats.occupied} sub={`${pct}% of total capacity`} tone="orange" />
      <Stat label="Currently parked" value={stats.active} sub="Active vehicle sessions" />
    </div>
    <div className="two">
      <div className="card"><h3>Vehicle movement</h3><p className="muted">Entries and exits by hour</p>
        <div className="chart">{hours.map((h) => <div key={h}><span style={{ height: `${(count(h, 'in') / max) * 100}%` }} className="bar in" /><span style={{ height: `${(count(h, 'out') / max) * 100}%` }} className="bar out" /><small>{String(h).padStart(2, '0')}:00</small></div>)}</div></div>
      <div className="card"><h3>Space occupancy</h3><p className="muted">Live availability across both levels</p>
        <div className="donutrow"><div className="donut" style={{ '--p': pct }}><b>{pct}%</b><small>Occupied</small></div><ul className="legend2"><li><i className="occ" /> {stats.occupied} Occupied</li><li><i className="free" /> {stats.available} Available</li></ul></div>
        <button className="link" onClick={() => go('parking')}>Open parking map →</button></div>
    </div>
    <div className="card"><div className="between"><h3>Recent activity</h3><button className="link" onClick={() => go('records')}>View all records →</button></div>
      {recent.map((r, i) => <div className="act" key={i}><span className={r.in ? 'g' : 'o'}>{r.in ? '↘' : '↗'}</span><b>{r.p}</b><em>{r.txt}</em><time>{fmtTime(r.t)}</time></div>)}</div>
  </>)
}
