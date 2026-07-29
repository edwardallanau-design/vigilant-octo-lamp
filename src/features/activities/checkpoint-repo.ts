import { desc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { checkpoints } from '../../../drizzle/schema'
import type { Checkpoint } from './types'

export type NewCheckpoint = {
  activityId: string
  note: string
  nextStep: string | null
}

// No update() — a checkpoint is inserted and may be deleted, never rewritten
// or backdated (02). NewCheckpoint carries no id/createdAt for the same reason.
export type CheckpointRepo = {
  insert(row: NewCheckpoint): Promise<Checkpoint>
  findById(id: string): Promise<Checkpoint | null>
  listByActivity(activityId: string): Promise<Checkpoint[]>
  latestByActivityIds(ids: string[]): Promise<Map<string, Checkpoint>>
  delete(id: string): Promise<boolean>
}

export const checkpointRepo: CheckpointRepo = {
  async insert(row) {
    const [inserted] = await db.insert(checkpoints).values(row).returning()
    return inserted
  },

  async findById(id) {
    const row = await db.query.checkpoints.findFirst({ where: eq(checkpoints.id, id) })
    return row ?? null
  },

  async listByActivity(activityId) {
    return db.query.checkpoints.findMany({
      where: eq(checkpoints.activityId, activityId),
      orderBy: [desc(checkpoints.createdAt), desc(checkpoints.id)],
    })
  },

  async latestByActivityIds(ids) {
    if (ids.length === 0) return new Map()

    const rows = await db
      .selectDistinctOn([checkpoints.activityId])
      .from(checkpoints)
      .where(inArray(checkpoints.activityId, ids))
      .orderBy(desc(checkpoints.activityId), desc(checkpoints.createdAt), desc(checkpoints.id))

    return new Map(rows.map((row) => [row.activityId, row]))
  },

  async delete(id) {
    const deleted = await db.delete(checkpoints).where(eq(checkpoints.id, id)).returning({ id: checkpoints.id })
    return deleted.length > 0
  },
}
