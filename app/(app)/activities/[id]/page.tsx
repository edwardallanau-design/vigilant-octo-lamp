import { notFound } from 'next/navigation'
import { ExternalLinkIcon, PlusIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ActivityDropdownMenu } from '@/components/activities/activity-dropdown-menu'
import { CheckpointFormDialog } from '@/components/activities/checkpoint-form-dialog'
import { DeleteCheckpointDialog } from '@/components/activities/delete-checkpoint-dialog'
import { cn } from '@/lib/utils'
import { formatRelativeTime } from '@/lib/relative-time'
import { activityQueries } from '@/features/activities/queries'
import type { Activity, Checkpoint } from '@/features/activities/types'

// Reads live, per-request data behind auth — must never be prerendered at build time.
export const dynamic = 'force-dynamic'

const CATEGORY_LABEL: Record<Activity['category'], string> = {
  project: 'Project',
  game: 'Game',
  hobby: 'Hobby',
  other: 'Other',
}

const CATEGORY_DOT_CLASS: Record<Activity['category'], string> = {
  project: 'bg-category-project',
  game: 'bg-category-game',
  hobby: 'bg-category-hobby',
  other: 'bg-category-other',
}

const STATUS_LABEL: Record<Activity['status'], string> = {
  active: 'Active',
  paused: 'Paused',
  done: 'Done',
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function CheckpointRow({ checkpoint, canDelete }: { checkpoint: Checkpoint; canDelete: boolean }) {
  return (
    <li className="flex items-start justify-between gap-3 rounded-lg border p-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm whitespace-pre-wrap">{checkpoint.note}</p>
        {checkpoint.nextStep && (
          <p className="text-sm text-muted-foreground">Next: {checkpoint.nextStep}</p>
        )}
        <time dateTime={checkpoint.createdAt.toISOString()} className="text-xs text-muted-foreground">
          {formatRelativeTime(checkpoint.createdAt, new Date())}
        </time>
      </div>
      {canDelete && <DeleteCheckpointDialog checkpoint={checkpoint} />}
    </li>
  )
}

export default async function ActivityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const detail = await activityQueries.getDetail(id)
  if (!detail) notFound()

  const { activity, checkpoints } = detail
  const [latest, ...history] = checkpoints
  const isArchived = Boolean(activity.archivedAt)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className={cn('size-2 shrink-0 rounded-full', CATEGORY_DOT_CLASS[activity.category])} />
            <h1 className="text-2xl font-semibold">{activity.name}</h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">{CATEGORY_LABEL[activity.category]}</Badge>
            <span>{STATUS_LABEL[activity.status]}</span>
            {isArchived && <Badge variant="secondary">Archived</Badge>}
          </div>
          {activity.link &&
            (isHttpUrl(activity.link) ? (
              <a
                href={activity.link}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex w-fit items-center gap-1 text-sm text-primary hover:underline"
              >
                <ExternalLinkIcon className="size-3.5" />
                {activity.link}
              </a>
            ) : (
              <span className="text-sm text-muted-foreground">{activity.link}</span>
            ))}
        </div>
        {/* Archived activities are frozen (INV-7): no menu, no capture — only
            reachable for reading history. Unarchive/delete stay on the Archive page. */}
        {!isArchived && <ActivityDropdownMenu activity={activity} />}
      </div>

      {!isArchived && (
        <CheckpointFormDialog
          activityId={activity.id}
          previousNextStep={latest?.nextStep}
          trigger={
            <Button>
              <PlusIcon />
              Add checkpoint
            </Button>
          }
        />
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Checkpoints</h2>
        {checkpoints.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-12 text-center">
            <p className="text-sm text-muted-foreground">No checkpoints yet.</p>
            {!isArchived && (
              <CheckpointFormDialog
                activityId={activity.id}
                trigger={
                  <Button>
                    <PlusIcon />
                    Add the first checkpoint
                  </Button>
                }
              />
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {latest && <CheckpointRow checkpoint={latest} canDelete={!isArchived} />}
            {history.map((checkpoint) => (
              <CheckpointRow key={checkpoint.id} checkpoint={checkpoint} canDelete={!isArchived} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
