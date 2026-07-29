import { ActivityCard } from '@/components/activity-card'
import { ArchivedActivityDropdownMenu } from '@/components/activities/archived-activity-dropdown-menu'
import { activityQueries } from '@/features/activities/queries'

// Reads live, per-request data behind auth — must never be prerendered at build time.
export const dynamic = 'force-dynamic'

export default async function ArchivePage() {
  const activities = await activityQueries.listArchivedWithResumeContext()

  return (
    <div>
      <h1 className="text-2xl font-semibold">Archive</h1>

      {activities.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-4 rounded-lg border border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">Nothing filed away.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              href={`/activities/${activity.id}`}
              latestCheckpoint={activity.latestCheckpoint}
              actions={<ArchivedActivityDropdownMenu activity={activity} />}
            />
          ))}
        </div>
      )}
    </div>
  )
}
