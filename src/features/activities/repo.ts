import { asc, eq, isNotNull, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { activities } from '../../../drizzle/schema'
import type { Activity } from './types'

export type NewActivity = {
  name: string
  category: Activity['category']
  link: string | null
}

export type ActivityPatch = Partial<{
  name: string
  category: Activity['category']
  link: string | null
}>

export type ActivityRepo = {
  list(opts: { archived: boolean }): Promise<Activity[]>
  findById(id: string): Promise<Activity | null>
  insert(row: NewActivity): Promise<Activity>
  update(id: string, patch: ActivityPatch): Promise<Activity | null>
}

export const activityRepo: ActivityRepo = {
  async list({ archived }) {
    return db.query.activities.findMany({
      where: archived ? isNotNull(activities.archivedAt) : isNull(activities.archivedAt),
      orderBy: asc(activities.name),
    })
  },

  async findById(id) {
    const row = await db.query.activities.findFirst({ where: eq(activities.id, id) })
    return row ?? null
  },

  async insert(row) {
    const [inserted] = await db.insert(activities).values(row).returning()
    return inserted
  },

  async update(id, patch) {
    const [updated] = await db.update(activities).set(patch).where(eq(activities.id, id)).returning()
    return updated ?? null
  },
}
