import pg from 'pg'
import { createNewsHandler } from '../server/newsApi.js'

let pool: pg.Pool | undefined

/** GET /api/noticias na Vercel: só as notícias com status "publicada". */
export default createNewsHandler(() => {
  const connectionString = process.env.SUPABASE_URL
  if (!connectionString) return undefined
  pool ??= new pg.Pool({
    connectionString,
    max: 1,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: { rejectUnauthorized: false },
  })
  return pool
})
