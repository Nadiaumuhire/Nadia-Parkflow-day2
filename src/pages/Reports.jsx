import { useState } from 'react'
import { useParking } from '../context/ParkingContext.jsx'
import { Stat, PageHead, Badge } from '../components/Common.jsx'
import { fmtDate, fmtTime, downloadCSV, duration } from '../utils.js'
const iso = (d) => new Date(d).toISOString().slice(0, 10)
export default function Reports() {
  const { sessions, stats } = useParking()
  const today = iso(Date.now())
  const [from, setFrom] = useState(iso(Date.now() - 2 * 864e5)), [to, setTo] = useState(today), [lot, setLot] = useState('All'), [q, setQ] = useState('')
  const rows = sessions.filter((s) => iso(s.entry) >= from && iso(s.entry) <= to && (lot === 'All' || s.slot[0] === lot) && (s.plate + s.ref + s.slot + s.owner).toLowerCase().includes(q.trim().toLowerCase()))
  const active = rows.filter((s) => s.status === 'Parked').length
  const exportCSV = () => downloadCSV(`parkflow-report-${today}.csv`, [['Session', 'Plate', 'Type', 'Space', 'Entry', 'Exit', 'Duration', 'Status'], ...rows.map((s) => [s.ref, s.plate, s.type, s.slot, `${fmtDate(s.entry)} ${fmtTime(s.entry)}`, s.exit ? `${fmtDate(s.exit)} ${fmtTime(s.exit)}` : '', duration(s.entry, s.exit || new Date()), s.status])])
  return (<>
    <PageHead title="Reports" sub="Review parking sessions and occupancy for a date range." action={<button className="btn primary" onClick={exportCSV} disabled={!rows.length}>⇩ Export CSV</button>} />
    <div className="card filters"><label className="field"><span>From</span><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label><label className="field"><span>To</span><input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
      <label className="field"><span>Parking lot</span><select value={lot} onChange={(e) => setLot(e.target.value)}><option value="All">All levels</option><option value="A">Level A</option><option value="B">Level B</option></select></label></div>
    <div className="stats five"><Stat label="Total sessions" value={rows.length} sub="In selected range" /><Stat label="Active sessions" value={active} sub="Currently parked" tone="green" /><Stat label="Occupied spaces" value={stats.occupied} sub="Right now" tone="orange" /><Stat label="Available spaces" value={stats.available} sub="Right now" tone="green" /><Stat label="Occupancy" value={`${Math.round((stats.occupied / stats.total) * 100)}%`} sub="Of 24 spaces" /></div>
    <div className="card"><input className="search" type="search" aria-label="Search report" placeholder="Search plate, session, space or driver" value={q} onChange={(e) => setQ(e.target.value)} />
      {rows.length === 0 ? <p className="empty">No records match these filters. Widen the date range or change the parking lot.</p> :
        <div className="tablewrap"><table><thead><tr><th>Session</th><th>Plate</th><th>Type</th><th>Space</th><th>Entry</th><th>Exit</th><th>Status</th></tr></thead>
          <tbody>{rows.map((s) => <tr key={s.id}><td>{s.ref}</td><td><b>{s.plate}</b></td><td>{s.type}</td><td>{s.slot}</td><td>{fmtDate(s.entry)} {fmtTime(s.entry)}</td><td>{s.exit ? fmtTime(s.exit) : '—'}</td><td><Badge tone={s.status === 'Parked' ? 'green' : 'gray'}>{s.status}</Badge></td></tr>)}</tbody></table></div>}</div></>)
}
