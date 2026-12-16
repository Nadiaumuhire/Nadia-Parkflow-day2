import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
const Ctx = createContext(null)
export const useParking = () => useContext(Ctx)

export function ParkingProvider({ children }) {
  const [sessions, setSessions] = useState([])
  const [slots, setSlots] = useState([])
  const [floors, setFloors] = useState([])
  const [stats, setStats] = useState({ total: 0, occupied: 0, available: 0, active: 0 })
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')

  const refreshData = useCallback(async () => {
    const [dashboard, sessionRows, slotRows, floorRows] = await Promise.all([
      api('/dashboard'),
      api('/sessions'),
      api('/slots'),
      api('/floors')
    ])
    setStats(dashboard)
    setSessions(sessionRows)
    setSlots(slotRows.map((slot) => ({
      id: slot.slot_id,
      floorId: slot.floor_id,
      level: slot.floor_name,
      label: slot.slot_number,
      type: slot.slot_type,
      status: slot.slot_status,
      plate: slot.plate_number,
      ticket: slot.ticket_number,
      entry: slot.entry_time,
      vehicleType: slot.vehicle_type,
      owner: slot.driver_name,
      phone: slot.driver_phone
    })))
    setFloors(floorRows.map((floor) => ({ id: floor.floor_id, name: floor.floor_name, slotCount: Number(floor.slot_count) })))
    setLoadError('')
  }, [])

  useEffect(() => {
    let active = true
    api('/auth/me')
      .then(({ user: currentUser }) => { if (active) setUser(currentUser) })
      .catch((error) => { if (active && error.status !== 401) setLoadError(error.message) })
      .finally(() => { if (active) setReady(true) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!user) return
    refreshData().catch((error) => setLoadError(error.message))
  }, [user, refreshData])

  const parked = useMemo(() => sessions.filter((session) => session.status === 'Parked'), [sessions])
  const taken = useMemo(() => new Set(slots.filter((slot) => slot.status === 'OCCUPIED').map((slot) => slot.id)), [slots])

  const login = async (identifier, password, roleId) => {
    try {
      const { user: signedIn } = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password, roleId: Number(roleId) })
      })
      setUser(signedIn)
      setLoadError('')
      return null
    } catch (error) {
      return error.message
    }
  }

  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' })
      setLoadError('')
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setUser(null)
      setSessions([])
      setSlots([])
      setFloors([])
      setStats({ total: 0, occupied: 0, available: 0, active: 0 })
    }
  }

  const register = async (form) => {
    const body = new FormData()
    body.set('plate', form.plate)
    body.set('type', form.type)
    body.set('driverName', form.owner)
    body.set('phone', form.phone)
    body.set('slotId', form.slot)
    if (form.photo) body.set('photo', form.photo)
    const session = await api('/sessions', { method: 'POST', body })
    await refreshData()
    return { session }
  }

  const checkout = async (sessionId, method, transactionReference) => {
    const receipt = await api(`/sessions/${sessionId}/checkout`, {
      method: 'POST',
      body: JSON.stringify({ method, transactionReference })
    })
    await refreshData()
    return receipt
  }

  const quote = (sessionId) => api(`/sessions/${sessionId}/quote`)

  const confirmPayment = async (paymentId, success) => {
    const receipt = await api(`/payments/${paymentId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ success })
    })
    await refreshData()
    return receipt
  }

  const addSlot = async ({ floorId, slotNumber, slotType }) => {
    const result = await api('/slots', {
      method: 'POST',
      body: JSON.stringify({ floorId, slotNumber, slotType })
    })
    await refreshData()
    return result.slotId
  }

  const value = {
    sessions, slots, floors, parked, taken, stats, user, ready, loadError,
    login, logout, register, checkout, quote, confirmPayment, addSlot, refreshData
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
