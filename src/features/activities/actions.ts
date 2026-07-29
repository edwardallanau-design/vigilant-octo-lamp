'use server'

import { revalidatePath } from 'next/cache'
import { withAction } from '@/lib/action'
import { activityService } from './service'
import { ACTIVITY_TRANSITIONS, createActivitySchema, updateActivitySchema } from './types'
import { z } from 'zod'

export const createActivity = withAction(createActivitySchema, async (input) => {
  const created = await activityService.create(input)
  revalidatePath('/activities')
  return created
})

const updateActivityInputSchema = updateActivitySchema.extend({ id: z.string() })

export const updateActivity = withAction(updateActivityInputSchema, async ({ id, ...input }) => {
  const updated = await activityService.update(id, input)
  revalidatePath('/activities')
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
  }
})
