import { activityRepo } from './repo'
import type { ActivityRepo } from './repo'
import { checkpointRepo } from './checkpoint-repo'
import type { CheckpointRepo } from './checkpoint-repo'
import type { Activity, ActivityWithResumeContext, Checkpoint } from './types'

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

    async getDetail(id: string): Promise<{ activity: Activity; checkpoints: Checkpoint[] } | null> {
      const activity = await activities.findById(id)
      if (!activity) return null
      return { activity, checkpoints: await checkpoints.listByActivity(id) }
    },
  }
}

export const activityQueries = makeActivityQueries({ activities: activityRepo, checkpoints: checkpointRepo })
