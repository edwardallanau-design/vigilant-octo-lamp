import { conflict, notFound } from '@/lib/errors'
import { log } from '@/lib/log'
import { activityRepo } from './repo'
import type { ActivityRepo } from './repo'
import type { Activity } from './types'
import type { CreateActivityInput, UpdateActivityInput } from './types'

export function makeActivityService(repo: ActivityRepo) {
  return {
    async list(): Promise<Activity[]> {
      return repo.list({ archived: false })
    },

    async create(input: CreateActivityInput): Promise<Activity> {
      const created = await repo.insert({
        name: input.name,
        category: input.category,
        link: input.link ?? null,
      })
      log.info('activity.created', { id: created.id })
      return created
    },

    async update(id: string, input: UpdateActivityInput): Promise<Activity> {
      const existing = await repo.findById(id)
      if (!existing) {
        throw notFound('Activity', id)
      }
      if (existing.archivedAt) {
        log.warn('activity.update_rejected', { id, reason: 'archived' })
        throw conflict('Cannot edit an archived activity')
      }

      const updated = await repo.update(id, {
        name: input.name,
        category: input.category,
        link: input.link ?? null,
      })
      if (!updated) {
        throw notFound('Activity', id)
      }

      log.info('activity.updated', { id })
      return updated
    },
  }
}

export const activityService = makeActivityService(activityRepo)
