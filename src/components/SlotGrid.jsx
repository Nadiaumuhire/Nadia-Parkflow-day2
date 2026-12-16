export default function SlotGrid({ slots, filter = 'all', selected, onSelect }) {
  const visible = slots.filter((slot) => filter === 'all' || slot.status === filter.toUpperCase())
  const row = (arr) => <div className="slots">{arr.map((slot) => {
    const occupied = slot.status === 'OCCUPIED'
    const available = slot.status === 'AVAILABLE' && slot.type !== 'DISABLED'
    const state = occupied ? 'occ' : available ? 'free' : 'unavailable'
    return <button key={slot.id} aria-pressed={String(selected) === String(slot.id)} className={`slot ${state} ${String(selected) === String(slot.id) ? 'sel' : ''}`} onClick={() => onSelect(slot.id)}>
      <b>{slot.label}</b><i>{occupied ? '🚗' : '▢'}</i><span>{occupied ? slot.plate : available ? 'Available' : slot.status.toLowerCase()}</span></button>
  })}</div>
  if (!visible.length) return <p className="empty">No {filter} spaces on this level.</p>
  const half = Math.ceil(visible.length / 2)
  return <div className="grid-wrap">{row(visible.slice(0, half))}{visible.length > 1 && <div className="lane">ENTRY ─────── DRIVE LANE ─────── EXIT</div>}{row(visible.slice(half))}</div>
}
