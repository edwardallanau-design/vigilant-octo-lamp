'use client'

import { MoreVerticalIcon, PencilIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ActivityFormDialog } from '@/components/activities/activity-form-dialog'
import type { Activity } from '@/features/activities/types'

type ActivityDropdownMenuProps = {
  activity: Activity
}

export function ActivityDropdownMenu({ activity }: ActivityDropdownMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm">
          <MoreVerticalIcon />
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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
