'use client'

import { useTransition } from 'react'
import { Loader2Icon, MoreVerticalIcon, Trash2Icon, Undo2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { DeleteActivityDialog } from '@/components/activities/delete-activity-dialog'
import { handleActionResult } from '@/components/activities/action-result'
import { unarchiveActivity } from '@/features/activities/actions'
import type { Activity } from '@/features/activities/types'

type ArchivedActivityDropdownMenuProps = {
  activity: Activity
}

// Archived activities are frozen (INV-7): no Edit, no transitions — only
// Unarchive and Delete are legal, so those are the only items offered.
export function ArchivedActivityDropdownMenu({ activity }: ArchivedActivityDropdownMenuProps) {
  const [isPending, startTransition] = useTransition()

  function onUnarchive() {
    startTransition(async () => {
      const result = await unarchiveActivity({ id: activity.id })
      handleActionResult(result, () => toast.success('Activity restored'))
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
        <DropdownMenuItem onSelect={onUnarchive} disabled={isPending}>
          <Undo2Icon />
          Unarchive
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DeleteActivityDialog
          activity={activity}
          trigger={
            <DropdownMenuItem variant="destructive" onSelect={(event) => event.preventDefault()}>
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
