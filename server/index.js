import bcrypt from 'bcryptjs'
import { app } from './app.js'
import { config } from './config.js'
import { pool } from './db.js'

const initialOwnerValues = [
  process.env.INITIAL_OWNER_NAME,
  process.env.INITIAL_OWNER_EMAIL,
  process.env.INITIAL_OWNER_PASSWORD
]
const configuredOwnerValues = initialOwnerValues.filter(Boolean).length

if (configuredOwnerValues > 0) {
  if (configuredOwnerValues !== initialOwnerValues.length) {
    throw new Error('Set all INITIAL_OWNER_NAME, INITIAL_OWNER_EMAIL, and INITIAL_OWNER_PASSWORD variables together.')
  }

  const [name, rawEmail, password] = initialOwnerValues
  const email = rawEmail.trim().toLowerCase()
  if (!name.trim() || name.trim().length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
    throw new Error('The initial owner needs a name, valid email, and password of at least 12 characters.')
  }

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const [existingUsers] = await connection.execute('SELECT user_id FROM users LIMIT 1 FOR UPDATE')
    if (!existingUsers.length) {
      const [roles] = await connection.execute(
        "SELECT role_id FROM roles WHERE LOWER(role_name) IN ('parking owner', 'owner', 'admin') ORDER BY role_id LIMIT 1"
      )
      if (!roles.length) throw new Error('The production owner role is missing; initialize the database first.')
      const passwordHash = await bcrypt.hash(password, 12)
      await connection.execute(
        "INSERT INTO users (role_id, full_name, email, password, status) VALUES (?, ?, ?, ?, 'ACTIVE')",
        [roles[0].role_id, name.trim(), email, passwordHash]
      )
      console.log('The initial owner account was created. Remove the INITIAL_OWNER_* variables from Railway.')
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

const server = app.listen(config.port, () => {
  console.log(`ParkFlow API listening on http://localhost:${config.port}`)
})

const shutdown = async () => {
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
