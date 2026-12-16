import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { PageHead, Badge } from '../components/Common.jsx'
import { fmtDate, fmtTime } from '../utils.js'
export default function Records({ go }) {
  const [tab, setTab] = useState('All'), [q, setQ] = useState('')
  const [rows, setRows] = useState([]), [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (tab !== 'All') params.set('status', tab)
    if (q.trim()) params.set('q', q.trim())
    api(`/sessions?${params}`)
      .then((result) => { if (active) { setRows(result); setError('') } })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [tab, q])
  return (<>
    <PageHead title="Vehicle records" sub="Search active and completed parking sessions." action={<button className="btn primary" onClick={() => go('exit')}>⇥ Process exit</button>} />
    <div className="card"><div className="between wrap"><h3>Parking sessions</h3>
      <div className="tabs">{[['All', 'All sessions'], ['Parked', 'Currently parked'], ['Exited', 'Exited']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div></div>
      <input className="search" type="search" aria-label="Search sessions" placeholder="Search plate number or parking space" value={q} onChange={(e) => setQ(e.target.value)} />
      {error && <p className="notice" role="alert">{error}</p>}
      {!error && rows.length === 0 ? <p className="empty">No parking sessions match your search. Clear the search or switch tabs.</p> :
        !error && <div className="tablewrap"><table><thead><tr><th>Session</th><th>Number plate</th><th>Type</th><th>Entry</th><th>Exit time</th><th>Space</th><th>Status</th></tr></thead>
          <tbody>{rows.map((s) => <tr key={s.id}><td>{s.ref}</td><td><b>{s.plate}</b></td><td>{s.type}</td><td>{fmtDate(s.entry)} {fmtTime(s.entry)}</td><td>{s.exit ? fmtTime(s.exit) : '—'}</td><td>{s.slot}</td><td><Badge tone={s.status === 'Parked' ? 'green' : 'gray'}>{s.status}</Badge></td></tr>)}</tbody></table></div>}
    </div></>)
}
