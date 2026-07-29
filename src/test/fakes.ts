import { v7 as uuidv7 } from 'uuid'
import type { ActivityPatch, ActivityRepo, NewActivity } from '@/features/activities/repo'
import type { Activity } from '@/features/activities/types'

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
