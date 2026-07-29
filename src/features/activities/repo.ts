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
  setStatus(id: string, status: Activity['status'], at: Date): Promise<Activity | null>
  setArchivedAt(id: string, at: Date | null): Promise<Activity | null>
  delete(id: string): Promise<boolean>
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

  async setStatus(id, status, at) {
    const [updated] = await db
      .update(activities)
      .set({ status, statusChangedAt: at })
      .where(eq(activities.id, id))
      .returning()
    return updated ?? null
  },

  async setArchivedAt(id, at) {
    const [updated] = await db
      .update(activities)
      .set({ archivedAt: at })
      .where(eq(activities.id, id))
      .returning()
    return updated ?? null
  },

  async delete(id) {
    const deleted = await db.delete(activities).where(eq(activities.id, id)).returning({ id: activities.id })
    return deleted.length > 0
  },
}
