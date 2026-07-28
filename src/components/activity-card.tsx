import { ExternalLinkIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { Activity } from '@/features/activities/types'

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
  actions?: React.ReactNode
}

export function ActivityCard({ activity, actions }: ActivityCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={cn('size-2 shrink-0 rounded-full', CATEGORY_DOT_CLASS[activity.category])} />
            <CardTitle className="text-base">{activity.name}</CardTitle>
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
    </Card>
  )
}
