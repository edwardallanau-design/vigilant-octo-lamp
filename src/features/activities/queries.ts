import { activityRepo } from './repo'
import type { ActivityRepo } from './repo'
import { checkpointRepo } from './checkpoint-repo'
import type { CheckpointRepo } from './checkpoint-repo'
import { isStale, resumeInstant } from '@/lib/staleness'
import type { Activity, ActivityWithResumeContext, Checkpoint, HomeActivity } from './types'

type Deps = {
  activities: ActivityRepo
  checkpoints: CheckpointRepo
}

// CQRS-lite read side: these methods enforce no invariants, so they live
// beside the write-side services rather than on either of them (04).
export function makeActivityQueries({ activities, checkpoints }: Deps) {
  async function withResumeContext(rows: Activity[]): Promise<ActivityWithResumeContext[]> {
    const latest = await checkpoints.latestByActivityIds(rows.map((row) => row.id))
    return rows.map((row) => ({ ...row, latestCheckpoint: latest.get(row.id) ?? null }))
  }

  return {
    async listWithResumeContext(): Promise<ActivityWithResumeContext[]> {
      return withResumeContext(await activities.list({ archived: false }))
    },

    async listArchivedWithResumeContext(): Promise<ActivityWithResumeContext[]> {
      return withResumeContext(await activities.list({ archived: true }))
    },

    // Home briefing (S5): active sorted most-recently-touched-first with a
    // stale flag, paused sorted name A-Z. `done` is excluded — not in flight.
    async listForHome(): Promise<{ active: HomeActivity[]; paused: ActivityWithResumeContext[] }> {
      const rows = await withResumeContext(await activities.list({ archived: false }))
      const now = new Date()

      const active = rows
        .filter((row) => row.status === 'active')
        .map((row) => ({ ...row, stale: isStale(row, now) }))
        .sort((a, b) => resumeInstant(b).getTime() - resumeInstant(a).getTime())

      const paused = rows.filter((row) => row.status === 'paused').sort((a, b) => a.name.localeCompare(b.name))

      return { active, paused }
    },

    async getDetail(id: string): Promise<{ activity: Activity; checkpoints: Checkpoint[] } | null> {
      const activity = await activities.findById(id)
      if (!activity) return null
      return { activity, checkpoints: await checkpoints.listByActivity(id) }
    },
  }
}

export const activityQueries = makeActivityQueries({ activities: activityRepo, checkpoints: checkpointRepo })
