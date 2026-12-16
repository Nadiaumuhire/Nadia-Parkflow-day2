import { describe, expect, it } from 'vitest'
import { calculateParkingFee, normalizeRole, normalizeVehicleType, toClientSession } from './domain.js'

describe('parking fee calculations', () => {
  it('applies grace time before rounding up billable hours', () => {
    expect(calculateParkingFee('2026-12-16T08:00:00Z', '2026-12-16T09:30:00Z', 100, 15, null))
      .toEqual({ durationMinutes: 90, amount: 200 })
  })

  it('does not charge a session entirely within the grace period', () => {
    expect(calculateParkingFee('2026-12-16T08:00:00Z', '2026-12-16T08:10:00Z', 500, 15, null).amount).toBe(0)
  })

  it('caps the fee at the configured daily maximum', () => {
    expect(calculateParkingFee('2026-12-16T00:00:00Z', '2026-12-16T20:00:00Z', 100, 0, 1500).amount).toBe(1500)
  })
})

describe('database value mapping', () => {
  it('maps database role and vehicle values to application roles and types', () => {
    expect(normalizeRole('Parking Attendant')).toBe('Attendant')
    expect(normalizeRole('ADMIN')).toBe('Owner')
    expect(normalizeVehicleType('SUV')).toBe('CAR')
    expect(normalizeVehicleType('Motorcycle')).toBe('MOTORCYCLE')
    expect(normalizeVehicleType('unknown')).toBe('')
  })

  it('maps a database session to the frontend record shape', () => {
    expect(toClientSession({
      session_id: 7,
      ticket_number: 'PF-TICKET',
      plate_number: 'RDA 381M',
      vehicle_type: 'CAR',
      driver_name: 'Driver',
      driver_phone: null,
      slot_id: 3,
      floor_id: 2,
      floor_name: 'Ground',
      slot_number: 'G-03',
      session_status: 'ACTIVE',
      entry_time: '2026-12-16 08:00:00',
      exit_time: null,
      amount_due: 0,
      duration_minutes: 0,
      hourly_rate: 100,
      photo_reference: null
    })).toMatchObject({ id: 7, ref: 'PF-TICKET', status: 'Parked', floorId: 2, slot: 'Ground · G-03' })
  })
})
