import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useParking } from '../context/ParkingContext.jsx'
import { Stat, PageHead, Badge } from '../components/Common.jsx'
import { fmtDate, fmtTime, downloadCSV, duration } from '../utils.js'

const iso = (date) => new Date(date).toISOString().slice(0, 10)
const money = (value) => new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(value)

export default function Reports() {
  const { stats, floors } = useParking()
  const today = iso(Date.now())
  const [from, setFrom] = useState(iso(Date.now() - 2 * 864e5)), [to, setTo] = useState(today)
  const [floorId, setFloorId] = useState('All'), [query, setQuery] = useState('')
  const [rows, setRows] = useState([]), [revenue, setRevenue] = useState(0), [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ from, to })
    if (floorId !== 'All') params.set('floorId', floorId)
    if (query.trim()) params.set('q', query.trim())
    api(`/reports?${params}`)
      .then((report) => {
        if (!active) return
        setRows(report.sessions)
        setRevenue(report.revenue)
        setError('')
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [from, to, floorId, query])

  const active = rows.filter((session) => session.status === 'Parked').length
  const exportCSV = () => downloadCSV(`parkflow-report-${today}.csv`, [
    ['Session', 'Plate', 'Type', 'Space', 'Entry', 'Exit', 'Duration', 'Status'],
    ...rows.map((session) => [
      session.ref, session.plate, session.type, session.slot,
      `${fmtDate(session.entry)} ${fmtTime(session.entry)}`,
      session.exit ? `${fmtDate(session.exit)} ${fmtTime(session.exit)}` : '',
      duration(session.entry, session.exit || new Date()), session.status
    ])
  ])

  return (<>
    <PageHead title="Reports" sub="Review parking sessions, occupancy, and collected payments." action={<button className="btn primary" onClick={exportCSV} disabled={!rows.length}>⇩ Export CSV</button>} />
    <div className="card filters"><label className="field"><span>From</span><input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /></label><label className="field"><span>To</span><input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} /></label>
      <label className="field"><span>Parking floor</span><select value={floorId} onChange={(event) => setFloorId(event.target.value)}><option value="All">All floors</option>{floors.map((floor) => <option key={floor.id} value={floor.id}>{floor.name}</option>)}</select></label></div>
    <div className="stats six"><Stat label="Total sessions" value={rows.length} sub="In selected range" /><Stat label="Active sessions" value={active} sub="Currently parked" tone="green" /><Stat label="Occupied spaces" value={stats.occupied} sub="Right now" tone="orange" /><Stat label="Available spaces" value={stats.available} sub="Right now" tone="green" /><Stat label="Occupancy" value={`${stats.total ? Math.round((stats.occupied / stats.total) * 100) : 0}%`} sub={`Of ${stats.total} spaces`} /><Stat label="Collected" value={money(revenue)} sub="Successful payments" tone="green" /></div>
    <div className="card"><input className="search" type="search" aria-label="Search report" placeholder="Search plate, session, space or driver" value={query} onChange={(event) => setQuery(event.target.value)} />
      {error && <p className="notice" role="alert">{error}</p>}
      {!error && rows.length === 0 ? <p className="empty">No records match these filters. Widen the date range or change the parking floor.</p> :
        !error && <div className="tablewrap"><table><thead><tr><th>Session</th><th>Plate</th><th>Type</th><th>Space</th><th>Entry</th><th>Exit</th><th>Status</th></tr></thead>
          <tbody>{rows.map((session) => <tr key={session.id}><td>{session.ref}</td><td><b>{session.plate}</b></td><td>{session.type}</td><td>{session.slot}</td><td>{fmtDate(session.entry)} {fmtTime(session.entry)}</td><td>{session.exit ? fmtTime(session.exit) : '—'}</td><td><Badge tone={session.status === 'Parked' ? 'green' : 'gray'}>{session.status}</Badge></td></tr>)}</tbody></table></div>}</div>
  </>)
}
