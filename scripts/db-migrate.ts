import { existsSync } from 'node:fs'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'
import { env } from '../src/lib/env'

const MIGRATIONS_FOLDER = './drizzle/migrations'

export async function main() {
  if (!existsSync(`${MIGRATIONS_FOLDER}/meta/_journal.json`)) {
    console.log('db:migrate — no migrations yet, nothing to apply')
    return
  }

  const pool = new Pool({ connectionString: env.DATABASE_URL })
  const db = drizzle(pool)

  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER })
  await pool.end()

  console.log('db:migrate — migrations applied')
}

const isEntryPoint = process.argv[1]?.endsWith('db-migrate.ts')

if (isEntryPoint) {
  main().catch((error) => {
    console.error('db:migrate failed:', error)
    process.exit(1)
  })
}
