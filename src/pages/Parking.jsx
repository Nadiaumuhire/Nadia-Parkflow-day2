import { useState } from 'react'
import { useParking } from '../context/ParkingContext.jsx'
import SlotGrid from '../components/SlotGrid.jsx'
import { PageHead, Badge } from '../components/Common.jsx'
import { fmtTime } from '../utils.js'

export default function Parking({ go }) {
  const { parked, slots, floors, stats } = useParking()
  const [levelId, setLevelId] = useState(null), [filter, setFilter] = useState('all'), [selectedId, setSelectedId] = useState(null)
  const level = floors.find((floor) => floor.id === levelId) || floors[0]
  const levelSlots = level ? slots.filter((slot) => slot.floorId === level.id) : []
  const selectedSlot = slots.find((slot) => String(slot.id) === String(selectedId))
  const session = selectedSlot && parked.find((item) => item.slotId === selectedSlot.id)

  return (<>
    <PageHead title="Vehicle management" sub="Find open spaces and check the vehicles parked in each spot." action={<button className="btn primary" onClick={() => go('register')}>+ Register vehicle</button>} />
    <div className="between wrap"><div className="tabs">{floors.map((floor) => <button key={floor.id} className={level?.id === floor.id ? 'on' : ''} onClick={() => { setLevelId(floor.id); setSelectedId(null) }}>{floor.name} · {floor.slotCount}</button>)}</div>
      <div className="actions"><Badge tone="green">{stats.available} available</Badge><Badge tone="orange">{stats.occupied} occupied</Badge></div></div>
    {!floors.length && <div className="card empty">No parking floors have been configured yet.</div>}
    {level && <div className="two wide-left">
      <div className="card"><div className="between"><h3>{level.name}</h3><select aria-label="Filter spaces" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All spaces</option><option value="available">Available</option><option value="occupied">Occupied</option></select></div>
        <SlotGrid slots={levelSlots} filter={filter} selected={selectedId} onSelect={setSelectedId} />
        <p className="muted">Select a spot to see its availability and vehicle details.</p></div>
      <div className="card"><h3>{selectedSlot ? `Space ${selectedSlot.label}` : 'Space details'}</h3>
        {!selectedSlot && <p className="muted">No space selected.</p>}
        {selectedSlot && !session && selectedSlot.status === 'AVAILABLE' && <><Badge tone="green">Available</Badge><p className="muted">No vehicle is assigned to this space.</p><button className="btn primary wide" onClick={() => go('register')}>Register vehicle here</button></>}
        {selectedSlot && !session && selectedSlot.status !== 'AVAILABLE' && <><Badge tone="gray">{selectedSlot.status}</Badge><p className="muted">This space cannot be assigned right now.</p></>}
        {session && <><Badge tone="orange">Occupied</Badge><h2>{session.plate}</h2><dl><dt>Vehicle type</dt><dd>{session.type}</dd><dt>Driver or owner</dt><dd>{session.owner}</dd><dt>Entry time</dt><dd>{fmtTime(session.entry)}</dd><dt>Session</dt><dd>{session.ref}</dd></dl><button className="btn primary wide" onClick={() => go('exit')}>Process vehicle exit</button></>}
      </div></div>}
  </>)
}
