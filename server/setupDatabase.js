import { readFile } from 'node:fs/promises'
import mysql from 'mysql2/promise'
import { config } from './config.js'

const connection = await mysql.createConnection({
  ...config.database,
  database: undefined,
  multipleStatements: true
})

try {
  const schema = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8')
  const seed = await readFile(new URL('../database/production-seed.sql', import.meta.url), 'utf8')
  await connection.query(schema)
  await connection.query(seed)
  console.log('ParkFlow production schema and base records are ready.')
} finally {
  await connection.end()
}
