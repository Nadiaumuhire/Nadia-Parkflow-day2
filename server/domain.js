export function calculateParkingFee(entryTime, exitTime, hourlyRate, graceMinutes = 0, dailyMax = null) {
  const durationMinutes = Math.max(0, Math.ceil((new Date(exitTime) - new Date(entryTime)) / 60000))
  const chargeableMinutes = Math.max(0, durationMinutes - Number(graceMinutes || 0))
  const chargeableHours = Math.ceil(chargeableMinutes / 60)
  const uncapped = chargeableHours * Number(hourlyRate)
  const capDays = Math.max(1, Math.ceil(durationMinutes / 1440))
  const amount = dailyMax == null ? uncapped : Math.min(uncapped, capDays * Number(dailyMax))

  return {
    durationMinutes,
    amount: Math.round(amount * 100) / 100
  }
}

export function normalizeRole(roleName = '') {
  const role = roleName.trim().toLowerCase()
  if (role.includes('owner') || role === 'admin') return 'Owner'
  if (role.includes('manager')) return 'Manager'
  if (role.includes('cashier')) return 'Cashier'
  if (role.includes('attendant')) return 'Attendant'
  return roleName
}

export function normalizeVehicleType(type = '') {
  const value = type.trim().toUpperCase()
  if (['CAR', 'MOTORCYCLE', 'VAN', 'TRUCK', 'OTHER'].includes(value)) return value
  if (['SEDAN', 'SUV', 'PICKUP', 'VMW'].includes(value)) return 'CAR'
  return ''
}

export function toClientSession(row) {
  const exited = row.session_status === 'COMPLETED'
  return {
    id: row.session_id,
    ref: row.ticket_number,
    plate: row.plate_number,
    type: row.vehicle_type,
    owner: row.driver_name || '',
    phone: row.driver_phone || '',
    slotId: row.slot_id,
    floorId: row.floor_id,
    slot: `${row.floor_name} · ${row.slot_number}`,
    entry: row.entry_time,
    exit: exited ? row.exit_time : null,
    status: exited ? 'Exited' : row.session_status === 'ACTIVE' ? 'Parked' : 'Cancelled',
    photo: row.photo_reference,
    amountDue: Number(row.amount_due || 0),
    durationMinutes: Number(row.duration_minutes || 0),
    hourlyRate: Number(row.hourly_rate || 0)
  }
}
