'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { addCheckpoint } from '@/features/activities/actions'
import { createCheckpointSchema } from '@/features/activities/types'
import type { CreateCheckpointInput } from '@/features/activities/types'

type FormValues = CreateCheckpointInput

type CheckpointFormDialogProps = {
  activityId: string
  /** The previous checkpoint's next step, shown as read-only context — never prefilled (D13). */
  previousNextStep?: string | null
  trigger: React.ReactNode
}

export function CheckpointFormDialog({ activityId, previousNextStep, trigger }: CheckpointFormDialogProps) {
  const [open, setOpen] = useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(createCheckpointSchema),
    defaultValues: { note: '', nextStep: null },
  })

  async function onSubmit(values: FormValues) {
    const result = await addCheckpoint({ activityId, ...values })

    if (!result.ok) {
      if (result.error.fieldErrors) {
        for (const [field, messages] of Object.entries(result.error.fieldErrors)) {
          form.setError(field as keyof FormValues, { message: messages[0] })
        }
      } else {
        toast.error(result.error.message)
      }
      return
    }

    toast.success('Checkpoint saved')
    setOpen(false)
    form.reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) form.reset({ note: '', nextStep: null })
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a checkpoint</DialogTitle>
        </DialogHeader>
        {previousNextStep && (
          <p className="text-sm text-muted-foreground">Last time: {previousNextStep}</p>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Where I am</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} autoFocus />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nextStep"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What&apos;s next</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ''} placeholder="Optional" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving…' : 'Save checkpoint'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
