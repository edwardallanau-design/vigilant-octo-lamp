import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '../src/lib/env'
import { activities } from '../drizzle/schema'

const SEED_ACTIVITIES = [
  {
    id: '01900000-0000-7000-8000-000000000001',
    name: 'Rebuild the personal dashboard',
    category: 'project' as const,
    status: 'active' as const,
    link: 'https://github.com/edwardallanau-design/vigilant-octo-lamp',
  },
  {
    id: '01900000-0000-7000-8000-000000000002',
    name: 'Elden Ring',
    category: 'game' as const,
    status: 'active' as const,
    link: 'D:\\Games\\Elden Ring\\saves',
  },
  {
    id: '01900000-0000-7000-8000-000000000003',
    name: 'Watercolour practice',
    category: 'hobby' as const,
    status: 'paused' as const,
    link: null,
  },
  {
    id: '01900000-0000-7000-8000-000000000004',
    name: 'Learn conversational Japanese',
    category: 'other' as const,
    status: 'active' as const,
    link: null,
  },
  {
    id: '01900000-0000-7000-8000-000000000005',
    name: 'Migrate blog to a static site generator',
    category: 'project' as const,
    status: 'done' as const,
    link: 'https://github.com/edwardallanau-design/blog',
  },
  {
    id: '01900000-0000-7000-8000-000000000006',
    name: 'Chess opening study',
    category: 'hobby' as const,
    status: 'done' as const,
    link: null,
    archivedAt: new Date('2026-01-15T00:00:00Z'),
  },
]

export async function main() {
  const pool = new Pool({ connectionString: env.DATABASE_URL })
  const db = drizzle(pool)

  await db.insert(activities).values(SEED_ACTIVITIES).onConflictDoNothing()
  await pool.end()

  console.log(`db:seed — ${SEED_ACTIVITIES.length} activities ensured`)
}

const isEntryPoint = process.argv[1]?.endsWith('db-seed.ts')

if (isEntryPoint) {
  main().catch((error) => {
    console.error('db:seed failed:', error)
    process.exit(1)
  })
}
