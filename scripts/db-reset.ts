import { Client } from 'pg'
import { env } from '../src/lib/env'
import { main as migrate } from './db-migrate'
import { main as seed } from './db-seed'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

function assertLocalDatabase(databaseUrl: string) {
  const host = new URL(databaseUrl).hostname
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `db:reset refuses to run against non-local host "${host}". This script drops the schema — it must never touch a preview or production database.`
    )
  }
}

export async function main() {
  assertLocalDatabase(env.DATABASE_URL)

  const client = new Client({ connectionString: env.DATABASE_URL })
  await client.connect()
  // Drizzle's migration journal lives in its own `drizzle` schema, separate from
  // `public` — drop both, or a re-migrate sees old journal rows and skips DDL
  // against the freshly emptied `public` schema.
  await client.query('DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;')
  await client.end()
  console.log('db:reset — schema dropped and recreated')

  await migrate()
  await seed()
}

const isEntryPoint = process.argv[1]?.endsWith('db-reset.ts')

if (isEntryPoint) {
  main().catch((error) => {
    console.error('db:reset failed:', error)
    process.exit(1)
  })
}
