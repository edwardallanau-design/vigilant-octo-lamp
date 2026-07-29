'use client'

import { useTransition } from 'react'
import { ArchiveIcon, Loader2Icon, MoreVerticalIcon, PencilIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ActivityFormDialog } from '@/components/activities/activity-form-dialog'
import { handleActionResult } from '@/components/activities/action-result'
import { archiveActivity, transitionActivity, unarchiveActivity } from '@/features/activities/actions'
import { legalTransitions } from '@/features/activities/types'
import type { Activity, ActivityTransition } from '@/features/activities/types'

const TRANSITION_LABEL: Record<ActivityTransition, string> = {
  pause: 'Pause',
  resume: 'Resume',
  complete: 'Complete',
  reopen: 'Reopen',
}

type ActivityDropdownMenuProps = {
  activity: Activity
}

export function ActivityDropdownMenu({ activity }: ActivityDropdownMenuProps) {
  const [isPending, startTransition] = useTransition()

  function onTransition(trigger: ActivityTransition) {
    startTransition(async () => {
      const result = await transitionActivity({ id: activity.id, trigger })
      handleActionResult(result, () => toast.success(`${TRANSITION_LABEL[trigger]}d`))
    })
  }

  function onArchive() {
    startTransition(async () => {
      const result = await archiveActivity({ id: activity.id })
      handleActionResult(result, () => {
        toast.success('Activity archived', {
          action: {
            label: 'Undo',
            onClick: () => {
              void unarchiveActivity({ id: activity.id })
            },
          },
        })
      })
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" disabled={isPending}>
          {isPending ? <Loader2Icon className="animate-spin" /> : <MoreVerticalIcon />}
          <span className="sr-only">Activity actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <ActivityFormDialog
          activity={activity}
          trigger={
            <DropdownMenuItem onSelect={(event) => event.preventDefault()}>
              <PencilIcon />
              Edit
            </DropdownMenuItem>
          }
        />
        {legalTransitions(activity.status).map((trigger) => (
          <DropdownMenuItem key={trigger} onSelect={() => onTransition(trigger)} disabled={isPending}>
            {TRANSITION_LABEL[trigger]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onArchive} disabled={isPending}>
          <ArchiveIcon />
          Archive
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
