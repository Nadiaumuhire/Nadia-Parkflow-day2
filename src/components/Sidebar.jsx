import { NAV } from '../data.js'
import { useParking } from '../context/ParkingContext.jsx'
export default function Sidebar({ page, go, open, close }) {
  const { user, logout } = useParking()
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand"><span className="logo">P</span> ParkFlow</div>
      <nav aria-label="Main">
        <small>WORKSPACE</small>
        {NAV.filter((n) => n.roles.includes(user.key)).map((n) => (
          <button key={n.id} className={page === n.id ? 'active' : ''} onClick={() => { go(n.id); close() }}><i>{n.icon}</i>{n.label}</button>
        ))}
      </nav>
      <div className="side-foot">
        <div className="facility"><b>Central Garage</b><span>Main facility</span></div>
        <div className="me"><span className="avatar">{user.name[0]}</span><div><b>{user.name}</b><span>{user.role}</span></div></div>
        <button className="logout" onClick={logout}>Log out</button>
      </div>
    </aside>
  )
}
