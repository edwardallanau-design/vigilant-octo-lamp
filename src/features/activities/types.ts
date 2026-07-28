import { z } from 'zod'
import type { activities } from '../../../drizzle/schema'

export const ACTIVITY_CATEGORIES = ['project', 'game', 'hobby', 'other'] as const
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]

export const ACTIVITY_STATUSES = ['active', 'paused', 'done'] as const
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number]

export type Activity = typeof activities.$inferSelect

const nonEmptyTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value.length === 0 ? null : value))

export const createActivitySchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.enum(ACTIVITY_CATEGORIES),
  link: nonEmptyTrimmed(2048).nullable().optional(),
})

export type CreateActivityInput = z.input<typeof createActivitySchema>

export const updateActivitySchema = createActivitySchema

export type UpdateActivityInput = z.input<typeof updateActivitySchema>
