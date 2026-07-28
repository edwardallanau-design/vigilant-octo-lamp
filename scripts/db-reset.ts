import { Client } from 'pg'
import { env } from '../src/lib/env'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

function assertLocalDatabase(databaseUrl: string) {
  const host = new URL(databaseUrl).hostname
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `db:reset refuses to run against non-local host "${host}". This script drops the schema — it must never touch a preview or production database.`
    )
  }
}

async function main() {
  assertLocalDatabase(env.DATABASE_URL)

  const client = new Client({ connectionString: env.DATABASE_URL })
  await client.connect()
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  await client.end()
  console.log('db:reset — schema dropped and recreated')

  await import('./db-migrate')
}

main().catch((error) => {
  console.error('db:reset failed:', error)
  process.exit(1)
})
