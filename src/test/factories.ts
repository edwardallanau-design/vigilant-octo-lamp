import { v7 as uuidv7 } from 'uuid'
import type { Activity, Checkpoint } from '@/features/activities/types'

export function makeActivity(overrides?: Partial<Activity>): Activity {
  const now = new Date()
  return {
    id: uuidv7(),
    name: 'Test activity',
    category: 'project',
    status: 'active',
    link: null,
    createdAt: now,
    statusChangedAt: now,
    archivedAt: null,
    ...overrides,
  }
}

export function makeCheckpoint(overrides?: Partial<Checkpoint>): Checkpoint {
  return {
    id: uuidv7(),
    activityId: 'a-1',
    note: 'Test checkpoint',
    nextStep: null,
    createdAt: new Date(),
    ...overrides,
  }
}
