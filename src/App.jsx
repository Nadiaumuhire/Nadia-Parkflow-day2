import { useState } from 'react'
import { useParking } from './context/ParkingContext.jsx'
import { NAV } from './data.js'
import { fmtDate } from './utils.js'
import Sidebar from './components/Sidebar.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Register from './pages/Register.jsx'
import Parking from './pages/Parking.jsx'
import Records from './pages/Records.jsx'
import Exit from './pages/Exit.jsx'
import Reports from './pages/Reports.jsx'
const PAGES = { dashboard: Dashboard, register: Register, parking: Parking, records: Records, exit: Exit, reports: Reports }
export default function App() {
  const { user, ready, loadError } = useParking()
  const [page, setPage] = useState('dashboard'), [open, setOpen] = useState(false)
  if (!ready) return <p className="empty" role="status">Connecting to ParkFlow…</p>
  if (!user) return <Login />
  const allowed = NAV.find((n) => n.id === page)?.roles.includes(user.key)
  const id = allowed ? page : 'dashboard'
  const Page = PAGES[id]
  return (
    <div className="shell">
      <Sidebar page={id} go={setPage} open={open} close={() => setOpen(false)} />
      <div className="main">
        {loadError && <p className="notice" role="alert">{loadError}</p>}
        <header className="top"><button className="menu" aria-label="Open menu" onClick={() => setOpen(!open)}>☰</button><span className="crumb">Operations › {NAV.find((n) => n.id === id).label}</span><span className="date">{fmtDate(Date.now())}</span><span className="badge green">On shift</span></header>
        <main><Page go={setPage} /></main>
      </div>
    </div>
  )
}
