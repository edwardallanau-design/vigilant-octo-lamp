'use client'

import { useTransition } from 'react'
import { Loader2Icon, Trash2Icon } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { handleActionResult } from '@/components/activities/action-result'
import { deleteCheckpoint } from '@/features/activities/actions'
import { formatRelativeTime } from '@/lib/relative-time'
import type { Checkpoint } from '@/features/activities/types'

type DeleteCheckpointDialogProps = {
  checkpoint: Checkpoint
}

function excerpt(note: string, max = 120): string {
  return note.length > max ? `${note.slice(0, max).trimEnd()}…` : note
}

// Plain confirm, no typed name (D3) — a checkpoint's only identifying string
// is free text, and typing it back to confirm deletion is self-parody. No
// undo action either: undo would need insert() to accept id/createdAt, which
// hands back exactly the backdating capability the repo was built to refuse.
export function DeleteCheckpointDialog({ checkpoint }: DeleteCheckpointDialogProps) {
  const [isPending, startTransition] = useTransition()

  function onConfirm() {
    startTransition(async () => {
      const result = await deleteCheckpoint({ id: checkpoint.id })
      handleActionResult(result, () => toast.success('Checkpoint deleted'), {
        notFoundMessage: 'That checkpoint no longer exists.',
      })
    })
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" disabled={isPending}>
          {isPending ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
          <span className="sr-only">Delete checkpoint</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this checkpoint?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{excerpt(checkpoint.note)}&rdquo; — {formatRelativeTime(checkpoint.createdAt, new Date())}. This
            cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={isPending} onClick={onConfirm}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
