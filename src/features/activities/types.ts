import { z } from 'zod'
import type { activities, checkpoints } from '../../../drizzle/schema'

export const ACTIVITY_CATEGORIES = ['project', 'game', 'hobby', 'other'] as const
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]

export const ACTIVITY_STATUSES = ['active', 'paused', 'done'] as const
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number]

export const ACTIVITY_TRANSITIONS = ['pause', 'resume', 'complete', 'reopen'] as const
export type ActivityTransition = (typeof ACTIVITY_TRANSITIONS)[number]

export const TRANSITION_TABLE: Record<ActivityTransition, { from: readonly ActivityStatus[]; to: ActivityStatus }> = {
  pause: { from: ['active'], to: 'paused' },
  resume: { from: ['paused'], to: 'active' },
  complete: { from: ['active', 'paused'], to: 'done' },
  reopen: { from: ['done'], to: 'active' },
}

export function legalTransitions(status: ActivityStatus): ActivityTransition[] {
  return ACTIVITY_TRANSITIONS.filter((trigger) => TRANSITION_TABLE[trigger].from.includes(status))
}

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

export type Checkpoint = typeof checkpoints.$inferSelect

// Append-only (02): no update schema exists, and none should be added — a
// checkpoint is inserted and may be deleted, never rewritten or backdated.
export const createCheckpointSchema = z.object({
  note: z.string().trim().min(1).max(2000),
  nextStep: nonEmptyTrimmed(500).nullable().optional(),
})

export type CreateCheckpointInput = z.input<typeof createCheckpointSchema>

export type ActivityWithResumeContext = Activity & { latestCheckpoint: Checkpoint | null }

// stale is active-only (02's glossary defines it for active activities); the
// paused bucket in listForHome() never attaches it.
export type HomeActivity = ActivityWithResumeContext & { stale: boolean }
