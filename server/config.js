import 'dotenv/config'

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'JWT_SECRET']
const missing = required.filter((name) => !process.env[name])

if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
}

if (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace-')) {
  throw new Error('JWT_SECRET must be replaced with a random value of at least 32 characters.')
}

export const config = {
  port: Number(process.env.PORT || 3001),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  database: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || ''
  },
  jwtSecret: process.env.JWT_SECRET,
  production: process.env.NODE_ENV === 'production'
}
