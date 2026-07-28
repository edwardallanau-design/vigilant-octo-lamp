import { PlusIcon } from 'lucide-react'
import { ActivityCard } from '@/components/activity-card'
import { ActivityDropdownMenu } from '@/components/activities/activity-dropdown-menu'
import { ActivityFormDialog } from '@/components/activities/activity-form-dialog'
import { Button } from '@/components/ui/button'
import { activityService } from '@/features/activities/service'

// Reads live, per-request data behind auth — must never be prerendered at build time.
export const dynamic = 'force-dynamic'

export default async function ActivitiesPage() {
  const activities = await activityService.list()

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
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              actions={<ActivityDropdownMenu activity={activity} />}
            />
          ))}
        </div>
      )}
    </div>
  )
}
