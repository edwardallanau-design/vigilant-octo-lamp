import Link from 'next/link'
import { CalendarPlusIcon, ChevronDownIcon, PlusIcon } from 'lucide-react'
import { ActivityCard } from '@/components/activity-card'
import { ActivityDropdownMenu } from '@/components/activities/activity-dropdown-menu'
import { ActivityFormDialog } from '@/components/activities/activity-form-dialog'
import { CheckpointFormDialog } from '@/components/activities/checkpoint-form-dialog'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { activityQueries } from '@/features/activities/queries'
import type { ActivityWithResumeContext, HomeActivity } from '@/features/activities/types'

// Reads live, per-request data behind auth — must never be prerendered at build time.
export const dynamic = 'force-dynamic'

function HomeActivityCard({ activity }: { activity: HomeActivity | ActivityWithResumeContext }) {
  return (
    <ActivityCard
      activity={activity}
      href={`/activities/${activity.id}`}
      latestCheckpoint={activity.latestCheckpoint}
      stale={'stale' in activity ? activity.stale : undefined}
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
  )
}

export default async function DashboardPage() {
  const { active, paused } = await activityQueries.listForHome()
  const noActivitiesAtAll = active.length === 0 && paused.length === 0

  if (noActivitiesAtAll) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="mt-12 flex flex-col items-center gap-4 rounded-lg border border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">
            Nothing to brief you on yet. Add your first activity to get started.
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
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      {active.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Nothing active right now.</p>
          <Button variant="outline" size="sm" asChild>
            <Link href="/activities">View activities</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((activity) => (
            <HomeActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      )}

      {paused.length > 0 && (
        <Collapsible className="mt-8">
          <CollapsibleTrigger className="group flex items-center gap-2 text-lg font-medium">
            <ChevronDownIcon className="size-4 transition-transform group-data-[state=open]:rotate-180" />
            Paused ({paused.length})
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paused.map((activity) => (
              <HomeActivityCard key={activity.id} activity={activity} />
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}
