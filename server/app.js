import { randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import multer from 'multer'
import { config } from './config.js'
import { pool } from './db.js'
import { calculateParkingFee, normalizeRole, normalizeVehicleType, toClientSession } from './domain.js'

const app = express()
const uploadsDir = path.resolve('uploads')
if (config.production) app.set('trust proxy', 1)
const roles = {
  managers: ['Owner', 'Manager'],
  operations: ['Owner', 'Manager', 'Attendant'],
  payments: ['Owner', 'Manager', 'Attendant', 'Cashier']
}
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
const fail = (status, message) => Object.assign(new Error(message), { status })
const trim = (value) => typeof value === 'string' ? value.trim() : ''
const emailOrPhone = (value) => trim(value).toLowerCase()
const parseDateFilter = (value, label) => {
  const date = trim(value)
  if (!date) return null
  const parsed = new Date(`${date}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw fail(400, `${label} must be a valid YYYY-MM-DD date.`)
  }
  return date
}
const parseIdFilter = (value, label) => {
  const raw = trim(value)
  if (!raw) return null
  const id = Number(raw)
  if (!Number.isInteger(id) || id < 1) throw fail(400, `${label} must be a positive integer.`)
  return id
}

app.disable('x-powered-by')
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: config.clientOrigin, credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use('/api/', rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false
}))

function authenticate(req, res, next) {
  const token = req.cookies.parkflow_session
  if (!token) return next(fail(401, 'Please sign in to continue.'))
  try {
    req.user = jwt.verify(token, config.jwtSecret, {
      issuer: 'parkflow-api',
      audience: 'parkflow-web'
    })
    return next()
  } catch {
    return next(fail(401, 'Your sign-in has expired. Please sign in again.'))
  }
}

function allowRoles(allowed) {
  return (req, res, next) => {
    if (!allowed.includes(normalizeRole(req.user.role))) return next(fail(403, 'You do not have permission to perform this action.'))
    return next()
  }
}

async function writeAudit(connection, req, action, entityType, entityId, details = {}) {
  await connection.execute(
    'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user?.userId || null, action, entityType, entityId || null, JSON.stringify(details), req.ip]
  )
}

async function savePhoto(file) {
  if (!file) return null
  const signatures = [
    { bytes: [0xff, 0xd8, 0xff], extension: '.jpg' },
    { bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], extension: '.png' },
    { bytes: [0x52, 0x49, 0x46, 0x46], extension: '.webp', tail: 'WEBP' }
  ]
  const signature = signatures.find(({ bytes, offset = 0, tail }) =>
    bytes.every((byte, index) => file.buffer[offset + index] === byte) &&
    (!tail || file.buffer.subarray(8, 12).toString('ascii') === tail)
  )
  if (!signature) throw fail(400, 'Upload a valid JPEG, PNG, or WebP vehicle photo.')
  await mkdir(uploadsDir, { recursive: true })
  const filename = `${randomUUID()}${signature.extension}`
  await writeFile(path.join(uploadsDir, filename), file.buffer, { flag: 'wx' })
  return `/api/photos/${filename}`
}

async function fetchSessions(filters = {}) {
  const clauses = []
  const params = []
  if (filters.status === 'Parked') clauses.push("ps.session_status = 'ACTIVE'")
  if (filters.status === 'Exited') clauses.push("ps.session_status = 'COMPLETED'")
  if (filters.query) {
    clauses.push('(v.plate_number LIKE ? OR ps.ticket_number LIKE ? OR v.driver_name LIKE ? OR s.slot_number LIKE ?)')
    const term = `%${filters.query}%`
    params.push(term, term, term, term)
  }
  if (filters.from) { clauses.push('DATE(ps.entry_time) >= ?'); params.push(filters.from) }
  if (filters.to) { clauses.push('DATE(ps.entry_time) <= ?'); params.push(filters.to) }
  if (filters.floorId) { clauses.push('s.floor_id = ?'); params.push(filters.floorId) }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
  const [rows] = await pool.execute(
    `SELECT ps.session_id, ps.ticket_number, ps.vehicle_id, ps.slot_id, ps.entry_time, ps.exit_time,
            ps.duration_minutes, ps.hourly_rate, ps.amount_due, ps.session_status,
            v.plate_number, v.vehicle_type, v.driver_name, v.driver_phone, v.photo_reference,
            s.floor_id, s.slot_number, f.floor_name
     FROM parking_sessions ps
     JOIN vehicles v ON v.vehicle_id = ps.vehicle_id
     JOIN parking_slots s ON s.slot_id = ps.slot_id
     JOIN parking_floors f ON f.floor_id = s.floor_id
     ${where}
     ORDER BY ps.entry_time DESC
     LIMIT 500`,
    params
  )
  return rows.map(toClientSession)
}

app.get('/api/health', asyncRoute(async (req, res) => {
  await pool.query('SELECT 1')
  const requiredTables = [
    'roles', 'users', 'parking_floors', 'parking_slots', 'vehicles',
    'pricing_rules', 'parking_sessions', 'payments', 'audit_logs'
  ]
  const placeholders = requiredTables.map(() => '?').join(', ')
  const [presentTables] = await pool.execute(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (${placeholders})`,
    requiredTables
  )
  const present = new Set(presentTables.map((table) => table.TABLE_NAME))
  const missingTables = requiredTables.filter((table) => !present.has(table))
  if (missingTables.length) return res.status(503).json({ status: 'error', database: 'connected', missingTables })
  res.json({ status: 'ok', database: 'connected' })
}))

app.get('/api/auth/roles', asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT role_id, role_name FROM roles ORDER BY role_id')
  res.json(rows)
}))

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false })
app.post('/api/auth/login', loginLimiter, asyncRoute(async (req, res) => {
  const identifier = emailOrPhone(req.body?.identifier)
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const roleId = Number(req.body?.roleId)
  if (!identifier || !password || !Number.isInteger(roleId) || roleId < 1) throw fail(400, 'Enter your sign-in details and select your role.')

  const [rows] = await pool.execute(
    `SELECT u.user_id, u.role_id, u.full_name, u.email, u.phone, u.password, u.status, r.role_name
     FROM users u JOIN roles r ON r.role_id = u.role_id
     WHERE LOWER(u.email) = ? OR REPLACE(u.phone, ' ', '') = ?
     LIMIT 1`,
    [identifier, identifier.replace(/\s/g, '')]
  )
  const user = rows[0]
  const isBcrypt = user?.password && /^\$2[aby]\$\d\d\$/.test(user.password)
  const validPassword = isBcrypt
    ? await bcrypt.compare(password, user.password)
    : Boolean(user?.password && Buffer.byteLength(user.password) === Buffer.byteLength(password) &&
      timingSafeEqual(Buffer.from(user.password), Buffer.from(password)))
  if (!user || !validPassword || user.status !== 'ACTIVE' || user.role_id !== roleId) {
    throw fail(401, 'The sign-in details are not valid for the selected role.')
  }
  if (!isBcrypt) {
    const passwordHash = await bcrypt.hash(password, 12)
    await pool.execute('UPDATE users SET password = ? WHERE user_id = ?', [passwordHash, user.user_id])
  }
  await pool.execute(
    'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
    [user.user_id, 'LOGIN', 'user', user.user_id, JSON.stringify({ method: 'password' }), req.ip]
  )

  const token = jwt.sign(
    { userId: user.user_id, roleId: user.role_id, role: user.role_name, name: user.full_name },
    config.jwtSecret,
    { expiresIn: '8h', issuer: 'parkflow-api', audience: 'parkflow-web' }
  )
  res.cookie('parkflow_session', token, {
    httpOnly: true,
    secure: config.production,
    sameSite: 'strict',
    maxAge: 8 * 60 * 60 * 1000,
    path: '/'
  })
  res.json({ user: { id: user.user_id, name: user.full_name, role: user.role_name, key: normalizeRole(user.role_name), email: user.email, phone: user.phone } })
}))

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: { id: req.user.userId, name: req.user.name, role: req.user.role, key: normalizeRole(req.user.role) } })
})

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('parkflow_session', { httpOnly: true, secure: config.production, sameSite: 'strict', path: '/' })
  res.status(204).end()
})

app.get('/api/photos/:filename', authenticate, (req, res, next) => {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(req.params.filename)) return next(fail(404, 'Photo not found.'))
  res.sendFile(path.join(uploadsDir, req.params.filename), (error) => {
    if (error) next(error)
  })
})

app.get('/api/floors', authenticate, asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT f.floor_id, f.floor_name, f.description, COUNT(s.slot_id) AS slot_count
     FROM parking_floors f LEFT JOIN parking_slots s ON s.floor_id = f.floor_id
     GROUP BY f.floor_id, f.floor_name, f.description ORDER BY f.floor_id`
  )
  res.json(rows)
}))

app.post('/api/floors', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const name = trim(req.body?.floorName)
  if (!name || name.length > 50) throw fail(400, 'Floor name is required and must be 50 characters or fewer.')
  const [result] = await pool.execute('INSERT INTO parking_floors (floor_name, description) VALUES (?, ?)', [name, trim(req.body?.description) || null])
  res.status(201).json({ floorId: result.insertId, floorName: name })
}))

app.patch('/api/floors/:id', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const floorId = Number(req.params.id)
  const name = trim(req.body?.floorName)
  if (!Number.isInteger(floorId) || floorId < 1 || !name || name.length > 50) throw fail(400, 'A valid floor ID and name are required.')
  const [result] = await pool.execute('UPDATE parking_floors SET floor_name = ?, description = ? WHERE floor_id = ?', [name, trim(req.body?.description) || null, floorId])
  if (!result.affectedRows) {
    const [existing] = await pool.execute('SELECT floor_id FROM parking_floors WHERE floor_id = ?', [floorId])
    if (!existing.length) throw fail(404, 'Floor not found.')
  }
  res.json({ floorId, floorName: name })
}))

app.get('/api/slots', authenticate, asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT s.slot_id, s.floor_id, f.floor_name, s.slot_number, s.slot_type, s.slot_status,
            v.plate_number, ps.ticket_number, ps.entry_time, ps.vehicle_id, v.vehicle_type,
            v.driver_name, v.driver_phone
     FROM parking_slots s
     JOIN parking_floors f ON f.floor_id = s.floor_id
     LEFT JOIN parking_sessions ps ON ps.slot_id = s.slot_id AND ps.session_status = 'ACTIVE'
     LEFT JOIN vehicles v ON v.vehicle_id = ps.vehicle_id
     ORDER BY f.floor_id, s.slot_number`
  )
  res.json(rows)
}))

app.post('/api/slots', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const floorId = Number(req.body?.floorId)
  const slotNumber = trim(req.body?.slotNumber)
  const slotType = trim(req.body?.slotType || 'CAR').toUpperCase()
  if (!Number.isInteger(floorId) || floorId < 1 || !slotNumber || slotNumber.length > 20 || !['CAR', 'MOTORCYCLE', 'DISABLED'].includes(slotType)) {
    throw fail(400, 'Enter a valid floor, slot number, and slot type.')
  }
  const [result] = await pool.execute(
    "INSERT INTO parking_slots (floor_id, slot_number, slot_type, slot_status) VALUES (?, ?, ?, 'AVAILABLE')",
    [floorId, slotNumber, slotType]
  )
  res.status(201).json({ slotId: result.insertId })
}))

app.patch('/api/slots/:id', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const slotId = Number(req.params.id)
  const status = trim(req.body?.slotStatus).toUpperCase()
  if (!Number.isInteger(slotId) || slotId < 1 || !['AVAILABLE', 'RESERVED', 'MAINTENANCE'].includes(status)) {
    throw fail(400, 'Use a valid slot ID and an AVAILABLE, RESERVED, or MAINTENANCE status.')
  }
  const [result] = await pool.execute(
    "UPDATE parking_slots SET slot_status = ? WHERE slot_id = ? AND slot_status <> 'OCCUPIED'",
    [status, slotId]
  )
  if (!result.affectedRows) {
    const [existing] = await pool.execute('SELECT slot_status FROM parking_slots WHERE slot_id = ?', [slotId])
    if (!existing.length) throw fail(404, 'Slot not found.')
    if (existing[0].slot_status === 'OCCUPIED') throw fail(409, 'An occupied slot cannot be changed.')
  }
  res.json({ slotId, slotStatus: status })
}))

app.get('/api/dashboard', authenticate, asyncRoute(async (req, res) => {
  const [[stats]] = await pool.execute(
    `SELECT SUM(slot_type <> 'DISABLED') AS total,
            SUM(slot_status = 'AVAILABLE' AND slot_type <> 'DISABLED') AS available,
            SUM(slot_status = 'OCCUPIED') AS occupied
     FROM parking_slots`
  )
  const [[active]] = await pool.execute("SELECT COUNT(*) AS active FROM parking_sessions WHERE session_status = 'ACTIVE'")
  const [[registeredToday]] = await pool.execute(
    "SELECT COUNT(*) AS registered_today FROM vehicles WHERE DATE(created_at) = CURDATE()"
  )
  res.json({
    total: Number(stats.total || 0),
    available: Number(stats.available || 0),
    occupied: Number(stats.occupied || 0),
    active: Number(active.active || 0),
    vehiclesRegisteredToday: Number(registeredToday.registered_today || 0)
  })
}))

app.get('/api/reports', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const from = parseDateFilter(req.query.from, 'Start date')
  const to = parseDateFilter(req.query.to, 'End date')
  const floorId = parseIdFilter(req.query.floorId, 'Floor ID')
  if (from && to && from > to) throw fail(400, 'The start date must be before the end date.')
  const query = trim(req.query.q)
  if (query.length > 100) throw fail(400, 'Search text must be 100 characters or fewer.')
  const sessions = await fetchSessions({ from, to, floorId, query })
  const conditions = ["p.payment_status = 'SUCCESS'"]
  const params = []
  if (from) { conditions.push('DATE(p.payment_date) >= ?'); params.push(from) }
  if (to) { conditions.push('DATE(p.payment_date) <= ?'); params.push(to) }
  if (floorId) { conditions.push('s.floor_id = ?'); params.push(floorId) }
  const [[summary]] = await pool.execute(
    `SELECT COALESCE(SUM(p.amount), 0) AS revenue, COUNT(*) AS successful_payments
     FROM payments p JOIN parking_sessions ps ON ps.session_id = p.session_id
     JOIN parking_slots s ON s.slot_id = ps.slot_id WHERE ${conditions.join(' AND ')}`,
    params
  )
  res.json({ sessions, revenue: Number(summary.revenue || 0), successfulPayments: Number(summary.successful_payments || 0) })
}))

app.get('/api/sessions', authenticate, asyncRoute(async (req, res) => {
  const status = trim(req.query.status)
  if (status && !['Parked', 'Exited'].includes(status)) throw fail(400, 'Status must be Parked or Exited.')
  const query = trim(req.query.q)
  if (query.length > 100) throw fail(400, 'Search text must be 100 characters or fewer.')
  const sessions = await fetchSessions({
    query,
    status,
    from: parseDateFilter(req.query.from, 'Start date'),
    to: parseDateFilter(req.query.to, 'End date'),
    floorId: parseIdFilter(req.query.floorId, 'Floor ID')
  })
  res.json(sessions)
}))

app.get('/api/sessions/:id/quote', authenticate, allowRoles(roles.payments), asyncRoute(async (req, res) => {
  const sessionId = Number(req.params.id)
  if (!Number.isInteger(sessionId) || sessionId < 1) throw fail(400, 'Enter a valid session ID.')
  const [rows] = await pool.execute(
    `SELECT ps.entry_time, ps.hourly_rate, pr.grace_minutes, pr.daily_max
     FROM parking_sessions ps LEFT JOIN pricing_rules pr ON pr.pricing_id = ps.pricing_id
     WHERE ps.session_id = ? AND ps.session_status = 'ACTIVE'`,
    [sessionId]
  )
  if (!rows[0]) throw fail(404, 'Active parking session not found.')
  res.json(calculateParkingFee(rows[0].entry_time, new Date(), rows[0].hourly_rate, rows[0].grace_minutes, rows[0].daily_max))
}))

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return done(fail(400, 'Upload a JPEG, PNG, or WebP image.'))
    done(null, true)
  }
}).single('photo')

app.post('/api/sessions', authenticate, allowRoles(roles.operations), imageUpload, asyncRoute(async (req, res) => {
  const plate = trim(req.body?.plate).toUpperCase().replace(/\s+/g, ' ')
  const vehicleType = normalizeVehicleType(req.body?.type)
  const driverName = trim(req.body?.driverName)
  const phone = trim(req.body?.phone)
  const slotId = Number(req.body?.slotId)
  if (!/^[A-Z]{3}\s?\d{3}[A-Z]$/.test(plate)) throw fail(400, 'Enter a valid plate number, for example RDA 381M.')
  if (!vehicleType || !driverName || driverName.length > 100 || !Number.isInteger(slotId) || slotId < 1) throw fail(400, 'Enter the vehicle type, driver name, and a valid parking slot.')
  if (phone && !/^(\+250|0)?7\d{8}$/.test(phone.replace(/\s/g, ''))) throw fail(400, 'Enter a valid Rwandan phone number.')

  const connection = await pool.getConnection()
  let photoReference = null
  let createdSession = null
  let lockAcquired = false
  try {
    photoReference = await savePhoto(req.file)
    const [[lock]] = await connection.execute('SELECT GET_LOCK(?, 5) AS acquired', [`parkflow:plate:${plate}`])
    if (Number(lock.acquired) !== 1) throw fail(409, 'Could not reserve this vehicle registration. Please retry.')
    lockAcquired = true
    await connection.beginTransaction()

    const [existing] = await connection.execute('SELECT vehicle_id FROM vehicles WHERE plate_number = ? FOR UPDATE', [plate])
    let vehicleId
    if (existing[0]) {
      vehicleId = existing[0].vehicle_id
      await connection.execute(
        `UPDATE vehicles SET vehicle_type = ?, driver_name = ?, driver_phone = ?, brand = ?, color = ?,
          photo_reference = COALESCE(?, photo_reference) WHERE vehicle_id = ?`,
        [vehicleType, driverName, phone || null, trim(req.body.brand) || null, trim(req.body.color) || null, photoReference, vehicleId]
      )
    } else {
      const [vehicle] = await connection.execute(
        `INSERT INTO vehicles (plate_number, vehicle_type, brand, color, driver_name, driver_phone, photo_reference)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [plate, vehicleType, trim(req.body.brand) || null, trim(req.body.color) || null, driverName, phone || null, photoReference]
      )
      vehicleId = vehicle.insertId
    }

    const [active] = await connection.execute(
      "SELECT session_id FROM parking_sessions WHERE vehicle_id = ? AND session_status = 'ACTIVE' FOR UPDATE",
      [vehicleId]
    )
    if (active.length) throw fail(409, 'This vehicle already has an active parking session.')
    const [slots] = await connection.execute('SELECT slot_id, slot_type, slot_status FROM parking_slots WHERE slot_id = ? FOR UPDATE', [slotId])
    const slot = slots[0]
    if (!slot) throw fail(404, 'Parking slot not found.')
    if (slot.slot_status !== 'AVAILABLE' || slot.slot_type === 'DISABLED') throw fail(409, 'That parking slot is not available.')
    if (slot.slot_type === 'MOTORCYCLE' && vehicleType !== 'MOTORCYCLE') throw fail(409, 'Only motorcycles can use this slot.')
    if (slot.slot_type === 'CAR' && vehicleType === 'MOTORCYCLE') throw fail(409, 'Motorcycles must use a motorcycle slot.')
    const [activeSlot] = await connection.execute(
      "SELECT session_id FROM parking_sessions WHERE slot_id = ? AND session_status = 'ACTIVE' FOR UPDATE",
      [slotId]
    )
    if (activeSlot.length) throw fail(409, 'That parking slot already has an active session.')

    const [prices] = await connection.execute(
      'SELECT pricing_id, hourly_rate FROM pricing_rules WHERE vehicle_type = ? AND is_active = 1 ORDER BY pricing_id DESC LIMIT 1',
      [vehicleType]
    )
    if (!prices[0]) throw fail(409, `No active pricing rule is configured for ${vehicleType}.`)
    const ticket = `PF-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`
    const [session] = await connection.execute(
      `INSERT INTO parking_sessions
       (ticket_number, vehicle_id, slot_id, pricing_id, attendant_id, hourly_rate, session_status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [ticket, vehicleId, slotId, prices[0].pricing_id, req.user.userId, prices[0].hourly_rate]
    )
    const [updated] = await connection.execute(
      "UPDATE parking_slots SET slot_status = 'OCCUPIED' WHERE slot_id = ? AND slot_status = 'AVAILABLE'",
      [slotId]
    )
    if (!updated.affectedRows) throw fail(409, 'That parking slot was just taken. Choose another slot.')
    await writeAudit(connection, req, 'SESSION_CREATED', 'parking_session', session.insertId, { ticket, plate, slotId })
    await connection.commit()
    createdSession = session.insertId
  } catch (error) {
    await connection.rollback()
    if (photoReference) {
      try {
        await unlink(path.join(uploadsDir, path.basename(photoReference)))
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') console.error('Could not remove the failed vehicle photo upload:', cleanupError)
      }
    }
    throw error
  } finally {
    if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [`parkflow:plate:${plate}`])
    connection.release()
  }
  const rows = await fetchSessions({ query: plate })
  res.status(201).json(rows.find((session) => session.id === createdSession))
}))

app.post('/api/sessions/:id/checkout', authenticate, allowRoles(roles.payments), asyncRoute(async (req, res) => {
  const sessionId = Number(req.params.id)
  const method = trim(req.body?.method).toUpperCase()
  if (!Number.isInteger(sessionId) || sessionId < 1 || !['CASH', 'MOBILE_MONEY'].includes(method)) throw fail(400, 'Select a valid session and payment method.')
  const connection = await pool.getConnection()
  let response
  try {
    await connection.beginTransaction()
    const [sessions] = await connection.execute(
      `SELECT ps.*, pr.grace_minutes, pr.daily_max, s.slot_status
       FROM parking_sessions ps
       LEFT JOIN pricing_rules pr ON pr.pricing_id = ps.pricing_id
       JOIN parking_slots s ON s.slot_id = ps.slot_id
       WHERE ps.session_id = ? FOR UPDATE`,
      [sessionId]
    )
    const session = sessions[0]
    if (!session) throw fail(404, 'Parking session not found.')
    if (session.session_status !== 'ACTIVE') throw fail(409, 'This parking session is already closed.')
    const [prior] = await connection.execute(
      "SELECT payment_id FROM payments WHERE session_id = ? AND payment_status IN ('PENDING', 'SUCCESS') FOR UPDATE",
      [sessionId]
    )
    if (prior.length) throw fail(409, 'A pending or successful payment already exists for this session.')
    const fee = calculateParkingFee(session.entry_time, new Date(), session.hourly_rate, session.grace_minutes, session.daily_max)
    const paymentStatus = method === 'CASH' ? 'SUCCESS' : 'PENDING'
    const reference = trim(req.body?.transactionReference) || (method === 'CASH' ? `CASH-${session.ticket_number}` : null)
    if (reference && reference.length > 100) throw fail(400, 'Payment reference must be 100 characters or fewer.')
    const [payment] = await connection.execute(
      `INSERT INTO payments (session_id, received_by, amount, payment_method, transaction_reference, payment_status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [sessionId, req.user.userId, fee.amount, method, reference, paymentStatus]
    )
    await connection.execute(
      'UPDATE parking_sessions SET amount_due = ?, duration_minutes = ?, exit_time = CURRENT_TIMESTAMP WHERE session_id = ?',
      [fee.amount, fee.durationMinutes, sessionId]
    )
    if (paymentStatus === 'SUCCESS') {
      await completeSession(connection, req, session, payment.insertId, fee.durationMinutes)
    }
    await writeAudit(connection, req, 'PAYMENT_RECORDED', 'payment', payment.insertId, { sessionId, method, status: paymentStatus, amount: fee.amount })
    await connection.commit()
    response = { paymentId: payment.insertId, ticket: session.ticket_number, amount: fee.amount, status: paymentStatus, method, transactionReference: reference }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  res.status(201).json(response)
}))

async function completeSession(connection, req, session, paymentId, durationMinutes) {
  const [updated] = await connection.execute(
    "UPDATE parking_sessions SET session_status = 'COMPLETED', exit_time = COALESCE(exit_time, CURRENT_TIMESTAMP), duration_minutes = ? WHERE session_id = ? AND session_status = 'ACTIVE'",
    [durationMinutes, session.session_id]
  )
  if (!updated.affectedRows) throw fail(409, 'The parking session is no longer active.')
  const [slot] = await connection.execute(
    "UPDATE parking_slots SET slot_status = 'AVAILABLE' WHERE slot_id = ? AND slot_status = 'OCCUPIED'",
    [session.slot_id]
  )
  if (!slot.affectedRows) throw fail(409, 'The occupied slot could not be released; the transaction was cancelled.')
  await writeAudit(connection, req, 'SESSION_COMPLETED', 'parking_session', session.session_id, { paymentId })
}

app.post('/api/payments/:id/confirm', authenticate, allowRoles(roles.payments), asyncRoute(async (req, res) => {
  const paymentId = Number(req.params.id)
  const outcome = req.body?.success
  if (!Number.isInteger(paymentId) || paymentId < 1 || typeof outcome !== 'boolean') throw fail(400, 'Provide a valid payment ID and success result.')
  const connection = await pool.getConnection()
  let payment
  try {
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      `SELECT p.*, ps.session_id, ps.session_status, ps.slot_id, ps.ticket_number, ps.entry_time,
              ps.duration_minutes, s.slot_status
       FROM payments p JOIN parking_sessions ps ON ps.session_id = p.session_id
       JOIN parking_slots s ON s.slot_id = ps.slot_id WHERE p.payment_id = ? FOR UPDATE`,
      [paymentId]
    )
    payment = rows[0]
    if (!payment) throw fail(404, 'Payment not found.')
    if (payment.payment_status !== 'PENDING' || payment.session_status !== 'ACTIVE') throw fail(409, 'Only a pending payment for an active session can be confirmed.')
    const status = outcome ? 'SUCCESS' : 'FAILED'
    await connection.execute('UPDATE payments SET payment_status = ?, payment_date = CURRENT_TIMESTAMP WHERE payment_id = ?', [status, paymentId])
    if (outcome) {
      const minutes = Number(payment.duration_minutes || 0)
      await completeSession(connection, req, payment, paymentId, minutes)
    }
    await writeAudit(connection, req, 'MOBILE_PAYMENT_CONFIRMED', 'payment', paymentId, { status })
    await connection.commit()
    payment = { paymentId, status, amount: Number(payment.amount), ticket: payment.ticket_number }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  res.json(payment)
}))

app.get('/api/payments', authenticate, allowRoles(roles.payments), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT p.payment_id, p.session_id, ps.ticket_number, p.received_by, p.amount, p.payment_method,
            p.transaction_reference, p.payment_status, p.payment_date
     FROM payments p JOIN parking_sessions ps ON ps.session_id = p.session_id
     ORDER BY p.payment_date DESC LIMIT 500`
  )
  res.json(rows)
}))

app.get('/api/payments/:id/receipt', authenticate, allowRoles(roles.payments), asyncRoute(async (req, res) => {
  const paymentId = Number(req.params.id)
  if (!Number.isInteger(paymentId) || paymentId < 1) throw fail(400, 'Enter a valid payment ID.')
  const [rows] = await pool.execute(
    `SELECT p.payment_id, p.session_id, ps.ticket_number, p.received_by,
            u.full_name AS received_by_name, p.amount, p.payment_method,
            p.transaction_reference, p.payment_status, p.payment_date,
            ps.entry_time, ps.exit_time, ps.duration_minutes,
            v.plate_number, v.vehicle_type
     FROM payments p
     JOIN parking_sessions ps ON ps.session_id = p.session_id
     JOIN users u ON u.user_id = p.received_by
     JOIN vehicles v ON v.vehicle_id = ps.vehicle_id
     WHERE p.payment_id = ?`,
    [paymentId]
  )
  if (!rows[0]) throw fail(404, 'Payment receipt not found.')
  const payment = rows[0]
  res.json({
    receiptNumber: `RCPT-${String(payment.payment_id).padStart(8, '0')}`,
    paymentId: payment.payment_id,
    ticket: payment.ticket_number,
    plate: payment.plate_number,
    vehicleType: payment.vehicle_type,
    amount: Number(payment.amount),
    method: payment.payment_method,
    transactionReference: payment.transaction_reference,
    status: payment.payment_status,
    paymentDate: payment.payment_date,
    receivedBy: payment.received_by_name,
    entryTime: payment.entry_time,
    exitTime: payment.exit_time,
    durationMinutes: Number(payment.duration_minutes)
  })
}))

app.get('/api/users', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT u.user_id, u.role_id, r.role_name, u.full_name, u.email, u.phone, u.status, u.created_at
     FROM users u JOIN roles r ON r.role_id = u.role_id ORDER BY u.full_name`
  )
  res.json(rows)
}))

app.post('/api/users', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const name = trim(req.body?.fullName)
  const email = trim(req.body?.email).toLowerCase()
  const phone = trim(req.body?.phone) || null
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const roleId = Number(req.body?.roleId)
  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || !Number.isInteger(roleId) || roleId < 1) {
    throw fail(400, 'Provide a name, valid email, role, and password of at least 12 characters.')
  }
  const passwordHash = await bcrypt.hash(password, 12)
  const [result] = await pool.execute(
    `INSERT INTO users (role_id, full_name, email, phone, password, status)
     VALUES (?, ?, ?, ?, ?, 'ACTIVE')`,
    [roleId, name, email, phone, passwordHash]
  )
  res.status(201).json({ userId: result.insertId, fullName: name, email, roleId })
}))

app.patch('/api/users/:id/status', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const userId = Number(req.params.id)
  const status = trim(req.body?.status).toUpperCase()
  if (!Number.isInteger(userId) || userId < 1 || !['ACTIVE', 'INACTIVE'].includes(status)) throw fail(400, 'Provide a valid user ID and status.')
  if (userId === req.user.userId && status === 'INACTIVE') throw fail(409, 'You cannot deactivate your own account.')
  const [result] = await pool.execute('UPDATE users SET status = ? WHERE user_id = ?', [status, userId])
  if (!result.affectedRows) {
    const [existing] = await pool.execute('SELECT user_id FROM users WHERE user_id = ?', [userId])
    if (!existing.length) throw fail(404, 'User not found.')
  }
  res.json({ userId, status })
}))

app.get('/api/audit-logs', authenticate, allowRoles(roles.managers), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT l.log_id, l.user_id, u.full_name, l.action, l.entity_type, l.entity_id, l.details, l.ip_address, l.created_at
     FROM audit_logs l LEFT JOIN users u ON u.user_id = l.user_id ORDER BY l.created_at DESC LIMIT 500`
  )
  res.json(rows)
}))

if (config.production) {
  const clientDir = path.resolve('dist')
  app.use(express.static(clientDir))
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) return next()
    res.sendFile(path.join(clientDir, 'index.html'), (error) => {
      if (error) next(error)
    })
  })
}

app.use((req, res, next) => next(fail(404, 'API route not found.')))

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  const isUploadError = error instanceof multer.MulterError
  const status = error.status || (isUploadError ? 400 : error.code === 'ER_DUP_ENTRY' ? 409 : error.code === 'ER_NO_REFERENCED_ROW_2' ? 400 : 500)
  if (status >= 500) console.error(error)
  const message = error.code === 'ER_DUP_ENTRY'
    ? 'That value already exists.'
    : error.code === 'ER_NO_REFERENCED_ROW_2'
      ? 'The referenced database record does not exist.'
      : error.code === 'LIMIT_FILE_SIZE'
        ? 'Vehicle photos must be 3 MB or smaller.'
    : status === 500 ? 'An unexpected server error occurred.' : error.message
  res.status(status).json({ error: message })
})

export { app }
