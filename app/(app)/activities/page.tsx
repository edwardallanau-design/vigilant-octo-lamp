import { CalendarPlusIcon, PlusIcon } from 'lucide-react'
import { ActivityCard } from '@/components/activity-card'
import { ActivityDropdownMenu } from '@/components/activities/activity-dropdown-menu'
import { ActivityFormDialog } from '@/components/activities/activity-form-dialog'
import { CheckpointFormDialog } from '@/components/activities/checkpoint-form-dialog'
import { Button } from '@/components/ui/button'
import { activityQueries } from '@/features/activities/queries'
import { ACTIVITY_STATUSES } from '@/features/activities/types'
import type { ActivityStatus, ActivityWithResumeContext } from '@/features/activities/types'

// Reads live, per-request data behind auth — must never be prerendered at build time.
export const dynamic = 'force-dynamic'

const SECTION_LABEL: Record<ActivityStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  done: 'Done',
}

function ActivityGrid({ activities }: { activities: ActivityWithResumeContext[] }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {activities.map((activity) => (
        <ActivityCard
          key={activity.id}
          activity={activity}
          href={`/activities/${activity.id}`}
          latestCheckpoint={activity.latestCheckpoint}
          actions={<ActivityDropdownMenu activity={activity} />}
          quickAction={
            <CheckpointFormDialog
              activityId={activity.id}
              previousNextStep={activity.latestCheckpoint?.nextStep}
              trigger={
                <Button variant="outline" size="sm" className="w-full">
                  <CalendarPlusIcon />
                  Checkpoint
                </Button>
              }
            />
          }
        />
      ))}
    </div>
  )
}

export default async function ActivitiesPage() {
  const activities = await activityQueries.listWithResumeContext()

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Activities</h1>
        <ActivityFormDialog
          trigger={
            <Button>
              <PlusIcon />
              New activity
            </Button>
          }
        />
      </div>

      {activities.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-4 rounded-lg border border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">
            Nothing here yet. Add the first thing you&apos;re juggling.
          </p>
          <ActivityFormDialog
            trigger={
              <Button>
                <PlusIcon />
                Add your first activity
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-8">
          {ACTIVITY_STATUSES.map((status) => {
            const sectionActivities = activities.filter((activity) => activity.status === status)
            if (sectionActivities.length === 0) return null

            return (
              <section key={status}>
                <h2 className="text-lg font-medium">{SECTION_LABEL[status]}</h2>
                <ActivityGrid activities={sectionActivities} />
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
