'use client'

import { useTransition } from 'react'
import { Loader2Icon, MoreVerticalIcon, PencilIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ActivityFormDialog } from '@/components/activities/activity-form-dialog'
import { transitionActivity } from '@/features/activities/actions'
import { legalTransitions } from '@/features/activities/types'
import type { Activity, ActivityTransition } from '@/features/activities/types'
import type { ActionResult } from '@/lib/action'

const TRANSITION_LABEL: Record<ActivityTransition, string> = {
  pause: 'Pause',
  resume: 'Resume',
  complete: 'Complete',
  reopen: 'Reopen',
}

export function handleActionResult<T>(result: ActionResult<T>, successMessage: string) {
  if (!result.ok) {
    if (result.error.code === 'NOT_FOUND') {
      toast.error('That activity no longer exists.')
    } else {
      toast.error(result.error.message)
    }
    return
  }
  toast.success(successMessage)
}

type ActivityDropdownMenuProps = {
  activity: Activity
}

export function ActivityDropdownMenu({ activity }: ActivityDropdownMenuProps) {
  const [isPending, startTransition] = useTransition()

  function onTransition(trigger: ActivityTransition) {
    startTransition(async () => {
      const result = await transitionActivity({ id: activity.id, trigger })
      handleActionResult(result, `${TRANSITION_LABEL[trigger]}d`)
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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
