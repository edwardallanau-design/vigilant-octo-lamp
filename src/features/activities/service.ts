import { conflict, notFound } from '@/lib/errors'
import { log } from '@/lib/log'
import { activityRepo } from './repo'
import type { ActivityRepo } from './repo'
import type { Activity, ActivityTransition } from './types'
import { TRANSITION_TABLE } from './types'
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

    async listArchived(): Promise<Activity[]> {
      return repo.list({ archived: true })
    },

    async transition(id: string, trigger: ActivityTransition): Promise<Activity> {
      const existing = await repo.findById(id)
      if (!existing) {
        throw notFound('Activity', id)
      }
      if (existing.archivedAt) {
        log.warn('activity.transition_rejected', { id, trigger, reason: 'archived' })
        throw conflict('Cannot change an archived activity')
      }

      const rule = TRANSITION_TABLE[trigger]
      if (!rule.from.includes(existing.status)) {
        log.warn('activity.transition_rejected', { id, trigger, reason: 'illegal', status: existing.status })
        throw conflict(`Cannot ${trigger} a ${existing.status} activity`)
      }

      const updated = await repo.setStatus(id, rule.to, new Date())
      if (!updated) {
        throw notFound('Activity', id)
      }

      log.info('activity.transitioned', { id, trigger, status: updated.status })
      return updated
    },

    async archive(id: string): Promise<Activity> {
      const existing = await repo.findById(id)
      if (!existing) {
        throw notFound('Activity', id)
      }
      if (existing.archivedAt) {
        log.warn('activity.archive_rejected', { id, reason: 'already_archived' })
        throw conflict('Activity is already archived')
      }

      const updated = await repo.setArchivedAt(id, new Date())
      if (!updated) {
        throw notFound('Activity', id)
      }

      log.info('activity.archived', { id })
      return updated
    },

    async unarchive(id: string): Promise<Activity> {
      const existing = await repo.findById(id)
      if (!existing) {
        throw notFound('Activity', id)
      }
      if (!existing.archivedAt) {
        log.warn('activity.unarchive_rejected', { id, reason: 'not_archived' })
        throw conflict('Activity is not archived')
      }

      const updated = await repo.setArchivedAt(id, null)
      if (!updated) {
        throw notFound('Activity', id)
      }

      log.info('activity.unarchived', { id })
      return updated
    },

    async delete(id: string): Promise<void> {
      const existing = await repo.findById(id)
      if (!existing) {
        throw notFound('Activity', id)
      }
      if (!existing.archivedAt) {
        log.warn('activity.delete_rejected', { id, reason: 'not_archived' })
        throw conflict('Cannot delete an activity that is not archived')
      }

      await repo.delete(id)
      log.info('activity.deleted', { id })
    },
  }
}

export const activityService = makeActivityService(activityRepo)
