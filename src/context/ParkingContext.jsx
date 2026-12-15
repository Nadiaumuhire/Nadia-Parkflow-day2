import { createContext, useContext, useState } from 'react'
import { INITIAL, SLOTS, USERS, PASSWORD } from '../data.js'
import { normPlate, validPlate, validPhone } from '../utils.js'
const Ctx = createContext(null)
export const useParking = () => useContext(Ctx)
export function ParkingProvider({ children }) {
  const [sessions, setSessions] = useState(INITIAL)
  const [user, setUser] = useState(null)
  const parked = sessions.filter((s) => s.status === 'Parked')
  const taken = new Set(parked.map((s) => s.slot))
  const stats = { total: SLOTS.length, occupied: taken.size, available: SLOTS.length - taken.size, active: parked.length }
  const login = (id, pw, role) => {
    const u = USERS.find((x) => x.email === id.trim().toLowerCase() || x.phone === id.replace(/\s/g, ''))
    if (!u) return 'No account matches that email or phone number.'
    if (pw !== PASSWORD) return 'Incorrect password. Try again.'
    if (u.role !== role) return 'These sign-in details do not match the selected role.'
    setUser({ ...u, key: u.key || u.role }); return null
  }
  const register = (f) => {
    const errors = {}
    const plate = normPlate(f.plate)
    if (!validPlate(plate)) errors.plate = 'Use a plate like RDA 381M.'
    else if (parked.some((s) => s.plate === plate)) errors.plate = 'This plate is already parked in the garage.'
    if (!f.owner.trim()) errors.owner = 'Enter the driver or owner name.'
    if (!validPhone(f.phone)) errors.phone = 'Enter a valid Rwandan phone number.'
    if (!f.slot) errors.slot = 'Select an available parking space.'
    else if (taken.has(f.slot)) errors.slot = 'That space is already occupied.'
    if (Object.keys(errors).length) return { errors }
    const n = sessions.length + 1
    const s = { id: n, ref: `PF-${1000 + n}`, plate, type: f.type, owner: f.owner.trim(), phone: f.phone, slot: f.slot, entry: new Date().toISOString(), exit: null, status: 'Parked', photo: f.photo }
    setSessions([s, ...sessions]); return { session: s }
  }
  const exitVehicle = (id) => setSessions(sessions.map((s) => (s.id === id ? { ...s, status: 'Exited', exit: new Date().toISOString() } : s)))
  return <Ctx.Provider value={{ sessions, parked, taken, stats, user, login, logout: () => setUser(null), register, exitVehicle }}>{children}</Ctx.Provider>
}
