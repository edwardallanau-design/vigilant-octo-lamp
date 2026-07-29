'use server'

import { revalidatePath } from 'next/cache'
import { withAction } from '@/lib/action'
import { activityService } from './service'
import { checkpointService } from './checkpoint-service'
import { ACTIVITY_TRANSITIONS, createActivitySchema, createCheckpointSchema, updateActivitySchema } from './types'
import { z } from 'zod'

export const createActivity = withAction(createActivitySchema, async (input) => {
  const created = await activityService.create(input)
  revalidatePath('/activities')
  revalidatePath('/')
  return created
})

const updateActivityInputSchema = updateActivitySchema.extend({ id: z.string() })

export const updateActivity = withAction(updateActivityInputSchema, async ({ id, ...input }) => {
  const updated = await activityService.update(id, input)
  revalidatePath('/activities')
  revalidatePath(`/activities/${id}`)
  revalidatePath('/')
  return updated
})

const transitionActivityInputSchema = z.object({
  id: z.string(),
  trigger: z.enum(ACTIVITY_TRANSITIONS),
})

export const transitionActivity = withAction(transitionActivityInputSchema, async ({ id, trigger }) => {
  try {
    return await activityService.transition(id, trigger)
  } finally {
    revalidatePath('/activities')
    revalidatePath(`/activities/${id}`)
    revalidatePath('/')
  }
})

const activityIdInputSchema = z.object({ id: z.string() })

export const archiveActivity = withAction(activityIdInputSchema, async ({ id }) => {
  try {
    return await activityService.archive(id)
  } finally {
    revalidatePath('/activities')
    revalidatePath('/archive')
    revalidatePath(`/activities/${id}`)
    revalidatePath('/')
  }
})

export const unarchiveActivity = withAction(activityIdInputSchema, async ({ id }) => {
  try {
    return await activityService.unarchive(id)
  } finally {
    revalidatePath('/activities')
    revalidatePath('/archive')
    revalidatePath(`/activities/${id}`)
    revalidatePath('/')
  }
})

export const deleteActivity = withAction(activityIdInputSchema, async ({ id }) => {
  try {
    await activityService.delete(id)
    return null
  } finally {
    revalidatePath('/archive')
  }
})

const addCheckpointInputSchema = createCheckpointSchema.extend({ activityId: z.string() })

export const addCheckpoint = withAction(addCheckpointInputSchema, async ({ activityId, ...input }) => {
  try {
    return await checkpointService.add(activityId, input)
  } finally {
    revalidatePath('/activities')
    revalidatePath(`/activities/${activityId}`)
    revalidatePath('/')
  }
})

const deleteCheckpointInputSchema = z.object({ id: z.string() })

export const deleteCheckpoint = withAction(deleteCheckpointInputSchema, async ({ id }) => {
  const { activityId } = await checkpointService.remove(id)
  revalidatePath('/activities')
  revalidatePath(`/activities/${activityId}`)
  revalidatePath('/')
  return null
})
