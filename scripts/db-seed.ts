import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '../src/lib/env'
import { activities, checkpoints } from '../drizzle/schema'

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000)
const daysAgo = (n: number) => minutesAgo(n * 24 * 60)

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
    // Backdated (S5): zero checkpoints + an old createdAt exercises the
    // stale treatment (02: 7+ days) on a fresh db:reset. Every other
    // createdAt defaults to seed-run time, so without this nothing stale
    // would ever render.
    createdAt: daysAgo(10),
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

// createdAt is relative to seed run time, not a literal date — a fixed date
// would render "7 months ago" forever and never demonstrate "2 hours ago".
const SEED_CHECKPOINTS = [
  {
    id: '01900000-0001-7000-8000-000000000001',
    activityId: '01900000-0000-7000-8000-000000000001',
    note: 'Wired up the activities list and the create dialog.',
    nextStep: 'Add the edit dialog next.',
    createdAt: daysAgo(9),
  },
  {
    id: '01900000-0001-7000-8000-000000000002',
    activityId: '01900000-0000-7000-8000-000000000001',
    note: 'Edit dialog done, archive page still missing.',
    nextStep: null,
    createdAt: daysAgo(2),
  },
  {
    id: '01900000-0001-7000-8000-000000000003',
    activityId: '01900000-0000-7000-8000-000000000001',
    note: 'Archive page and delete confirmation are in.',
    nextStep: 'Start on checkpoints.',
    createdAt: minutesAgo(90),
  },
  {
    id: '01900000-0001-7000-8000-000000000004',
    activityId: '01900000-0000-7000-8000-000000000002',
    note: 'Beat Rennala, heading to Liurnia.',
    nextStep: 'Look for the Academy Glintstone Key.',
    createdAt: daysAgo(2),
  },
  {
    id: '01900000-0001-7000-8000-000000000005',
    activityId: '01900000-0000-7000-8000-000000000006',
    note: 'Reviewed the Italian Game main line.',
    nextStep: 'Look at the Two Knights Defense next.',
    createdAt: daysAgo(9),
  },
  {
    id: '01900000-0001-7000-8000-000000000006',
    activityId: '01900000-0000-7000-8000-000000000006',
    note: 'Two Knights Defense reviewed, filed this away for now.',
    nextStep: null,
    createdAt: daysAgo(9),
  },
]

export async function main() {
  const pool = new Pool({ connectionString: env.DATABASE_URL })
  const db = drizzle(pool)

  // Activities before checkpoints in the same run — a checkpoint whose parent
  // insert was skipped by onConflictDoNothing must not fail the script.
  await db.insert(activities).values(SEED_ACTIVITIES).onConflictDoNothing()
  await db.insert(checkpoints).values(SEED_CHECKPOINTS).onConflictDoNothing()
  await pool.end()

  console.log(`db:seed — ${SEED_ACTIVITIES.length} activities, ${SEED_CHECKPOINTS.length} checkpoints ensured`)
}

const isEntryPoint = process.argv[1]?.endsWith('db-seed.ts')

if (isEntryPoint) {
  main().catch((error) => {
    console.error('db:seed failed:', error)
    process.exit(1)
  })
}
