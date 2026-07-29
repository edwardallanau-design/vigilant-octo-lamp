import type { ActivityWithResumeContext } from '@/features/activities/types'

const STALE_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000

// Pure — mirrors relative-time.ts: `now` is a parameter, not an injected
// clock, and this is an instant comparison (02: no timezone/calendar handling).
export function resumeInstant(activity: ActivityWithResumeContext): Date {
  return activity.latestCheckpoint?.createdAt ?? activity.createdAt
}

export function isStale(activity: ActivityWithResumeContext, now: Date): boolean {
  return now.getTime() - resumeInstant(activity).getTime() >= STALE_THRESHOLD_MS
}
