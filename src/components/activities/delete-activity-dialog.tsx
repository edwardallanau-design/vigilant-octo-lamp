'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { handleActionResult } from '@/components/activities/action-result'
import { deleteActivity } from '@/features/activities/actions'
import type { Activity } from '@/features/activities/types'

type DeleteActivityDialogProps = {
  activity: Activity
  trigger: React.ReactNode
}

export function DeleteActivityDialog({ activity, trigger }: DeleteActivityDialogProps) {
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [isPending, startTransition] = useTransition()

  const matches = confirmText.trim().toLowerCase() === activity.name.trim().toLowerCase()

  function onConfirm(event: React.MouseEvent) {
    event.preventDefault()
    if (!matches) return

    startTransition(async () => {
      const result = await deleteActivity({ id: activity.id })
      handleActionResult(result, () => {
        toast.success('Activity deleted')
        setOpen(false)
      })
    })
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setConfirmText('')
      }}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &ldquo;{activity.name}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the activity and all of its checkpoints. This cannot be undone. Type
            the activity name to confirm.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          value={confirmText}
          onChange={(event) => setConfirmText(event.target.value)}
          placeholder={activity.name}
          autoFocus
        />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={!matches || isPending}
            onClick={onConfirm}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
