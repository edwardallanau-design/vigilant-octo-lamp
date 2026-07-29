import { v7 as uuidv7 } from 'uuid'
import type { ActivityPatch, ActivityRepo, NewActivity } from '@/features/activities/repo'
import type { CheckpointRepo, NewCheckpoint } from '@/features/activities/checkpoint-repo'
import type { Activity, Checkpoint } from '@/features/activities/types'

export function fakeActivityRepo(seed: Activity[] = []): ActivityRepo {
  const rows = [...seed]

  return {
    async list({ archived }) {
      return rows
        .filter((row) => (archived ? row.archivedAt !== null : row.archivedAt === null))
        .sort((a, b) => a.name.localeCompare(b.name))
    },

    async findById(id) {
      return rows.find((row) => row.id === id) ?? null
    },

    async insert(input: NewActivity) {
      const now = new Date()
      const created: Activity = {
        id: uuidv7(),
        name: input.name,
        category: input.category,
        status: 'active',
        link: input.link,
        createdAt: now,
        statusChangedAt: now,
        archivedAt: null,
      }
      rows.push(created)
      return created
    },

    async update(id, patch: ActivityPatch) {
      const index = rows.findIndex((row) => row.id === id)
      if (index === -1) return null
      rows[index] = { ...rows[index], ...patch }
      return rows[index]
    },

    async setStatus(id, status, at) {
      const index = rows.findIndex((row) => row.id === id)
      if (index === -1) return null
      rows[index] = { ...rows[index], status, statusChangedAt: at }
      return rows[index]
    },

    async setArchivedAt(id, at) {
      const index = rows.findIndex((row) => row.id === id)
      if (index === -1) return null
      rows[index] = { ...rows[index], archivedAt: at }
      return rows[index]
    },

    async delete(id) {
      const index = rows.findIndex((row) => row.id === id)
      if (index === -1) return false
      rows.splice(index, 1)
      return true
    },
  }
}

// Sort must match the SQL exactly (createdAt desc, id desc) — if it drifts,
// the unit tier passes against a lie the integration tier is the only thing to catch.
function byLatestFirst(a: Checkpoint, b: Checkpoint) {
  const byTime = b.createdAt.getTime() - a.createdAt.getTime()
  if (byTime !== 0) return byTime
  return b.id.localeCompare(a.id)
}

export function fakeCheckpointRepo(seed: Checkpoint[] = []): CheckpointRepo {
  const rows = [...seed]

  return {
    async insert(input: NewCheckpoint) {
      const created: Checkpoint = {
        id: uuidv7(),
        activityId: input.activityId,
        note: input.note,
        nextStep: input.nextStep,
        createdAt: new Date(),
      }
      rows.push(created)
      return created
    },

    async findById(id) {
      return rows.find((row) => row.id === id) ?? null
    },

    async listByActivity(activityId) {
      return rows.filter((row) => row.activityId === activityId).sort(byLatestFirst)
    },

    async latestByActivityIds(ids) {
      const idSet = new Set(ids)
      const latest = new Map<string, Checkpoint>()
      for (const row of [...rows].sort(byLatestFirst)) {
        if (!idSet.has(row.activityId) || latest.has(row.activityId)) continue
        latest.set(row.activityId, row)
      }
      return latest
    },

    async delete(id) {
      const index = rows.findIndex((row) => row.id === id)
      if (index === -1) return false
      rows.splice(index, 1)
      return true
    },
  }
}
