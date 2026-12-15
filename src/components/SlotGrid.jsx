import { SLOTS } from '../data.js'
export default function SlotGrid({ level, filter = 'all', selected, onSelect, plateOf, allowOccupied = true, taken }) {
  const slots = SLOTS.filter((s) => s.level === level).filter((s) => filter === 'all' || (filter === 'available') === !taken.has(s.id))
  const row = (arr) => <div className="slots">{arr.map((s) => {
    const occ = taken.has(s.id), blocked = occ && !allowOccupied
    return <button key={s.id} disabled={blocked} aria-pressed={selected === s.id} className={`slot ${occ ? 'occ' : 'free'} ${selected === s.id ? 'sel' : ''}`} onClick={() => onSelect(s.id)}>
      <b>{s.id}</b><i>{occ ? '🚗' : '▢'}</i><span>{occ ? plateOf(s.id) : 'Available'}</span></button>
  })}</div>
  if (!slots.length) return <p className="empty">No {filter} spaces on this level.</p>
  const half = Math.ceil(slots.length / 2)
  return <div className="grid-wrap">{row(slots.slice(0, half))}{slots.length > 1 && <div className="lane">ENTRY ─────── DRIVE LANE ─────── EXIT</div>}{row(slots.slice(half))}</div>
}
