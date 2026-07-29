import { conflict, notFound } from '@/lib/errors'
import { log } from '@/lib/log'
import { activityRepo } from './repo'
import type { ActivityRepo } from './repo'
import { checkpointRepo } from './checkpoint-repo'
import type { CheckpointRepo } from './checkpoint-repo'
import type { Checkpoint, CreateCheckpointInput } from './types'

type Deps = {
  checkpoints: CheckpointRepo
  activities: ActivityRepo
}

export function makeCheckpointService({ checkpoints, activities }: Deps) {
  return {
    async add(activityId: string, input: CreateCheckpointInput): Promise<Checkpoint> {
      const activity = await activities.findById(activityId)
      if (!activity) {
        throw notFound('Activity', activityId)
      }
      if (activity.archivedAt) {
        log.warn('checkpoint.add_rejected', { activityId, reason: 'archived' })
        throw conflict('Cannot add a checkpoint to an archived activity')
      }

      const created = await checkpoints.insert({
        activityId,
        note: input.note,
        nextStep: input.nextStep ?? null,
      })
      log.info('checkpoint.created', { id: created.id, activityId })
      return created
    },

    async listFor(activityId: string): Promise<Checkpoint[]> {
      return checkpoints.listByActivity(activityId)
    },

    async remove(id: string): Promise<{ activityId: string }> {
      const existing = await checkpoints.findById(id)
      if (!existing) {
        throw notFound('Checkpoint', id)
      }

      const activity = await activities.findById(existing.activityId)
      if (activity?.archivedAt) {
        log.warn('checkpoint.delete_rejected', { id, activityId: existing.activityId, reason: 'archived' })
        throw conflict('Cannot delete a checkpoint on an archived activity')
      }

      await checkpoints.delete(id)
      log.info('checkpoint.deleted', { id, activityId: existing.activityId })
      return { activityId: existing.activityId }
    },
  }
}

export const checkpointService = makeCheckpointService({ checkpoints: checkpointRepo, activities: activityRepo })
