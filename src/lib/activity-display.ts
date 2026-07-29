import type { Activity } from '@/features/activities/types'

export const CATEGORY_LABEL: Record<Activity['category'], string> = {
  project: 'Project',
  game: 'Game',
  hobby: 'Hobby',
  other: 'Other',
}

export const CATEGORY_DOT_CLASS: Record<Activity['category'], string> = {
  project: 'bg-category-project',
  game: 'bg-category-game',
  hobby: 'bg-category-hobby',
  other: 'bg-category-other',
}

export const STATUS_LABEL: Record<Activity['status'], string> = {
  active: 'Active',
  paused: 'Paused',
  done: 'Done',
}

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}
