import Link from 'next/link'
import { ExternalLinkIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { formatRelativeTime } from '@/lib/relative-time'
import type { Activity, Checkpoint } from '@/features/activities/types'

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

type ActivityCardProps = {
  activity: Activity
  /** Resume context — required so every caller decides deliberately, no silent omission (D12). */
  latestCheckpoint: Checkpoint | null
  /** When present, the title links to the activity's detail page (D10). */
  href?: string
  actions?: React.ReactNode
  /** A dedicated capture affordance, e.g. the checkpoint dialog trigger (D11). Absent = none offered. */
  quickAction?: React.ReactNode
}

export function ActivityCard({ activity, latestCheckpoint, href, actions, quickAction }: ActivityCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={cn('size-2 shrink-0 rounded-full', CATEGORY_DOT_CLASS[activity.category])} />
            {href ? (
              <CardTitle className="text-base">
                <Link href={href} className="hover:underline">
                  {activity.name}
                </Link>
              </CardTitle>
            ) : (
              <CardTitle className="text-base">{activity.name}</CardTitle>
            )}
          </div>
          {actions}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{CATEGORY_LABEL[activity.category]}</Badge>
          <span>{STATUS_LABEL[activity.status]}</span>
        </div>
      </CardHeader>
      {activity.link && (
        <CardContent>
          {isHttpUrl(activity.link) ? (
            <a
              href={activity.link}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              <ExternalLinkIcon className="size-3.5" />
              {activity.link}
            </a>
          ) : (
            <span className="text-sm text-muted-foreground">{activity.link}</span>
          )}
        </CardContent>
      )}
      <CardContent className="flex flex-col gap-1">
        {latestCheckpoint ? (
          <>
            <p className="line-clamp-2 text-sm">{latestCheckpoint.note}</p>
            {latestCheckpoint.nextStep && (
              <p className="line-clamp-1 text-sm text-muted-foreground">Next: {latestCheckpoint.nextStep}</p>
            )}
            <time dateTime={latestCheckpoint.createdAt.toISOString()} className="text-xs text-muted-foreground">
              {formatRelativeTime(latestCheckpoint.createdAt, new Date())}
            </time>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No checkpoint yet</p>
        )}
      </CardContent>
      {quickAction && <CardFooter>{quickAction}</CardFooter>}
    </Card>
  )
}
