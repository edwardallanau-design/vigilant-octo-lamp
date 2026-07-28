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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createActivity, updateActivity } from '@/features/activities/actions'
import { ACTIVITY_CATEGORIES, createActivitySchema } from '@/features/activities/types'
import type { Activity, CreateActivityInput } from '@/features/activities/types'

const CATEGORY_LABEL: Record<Activity['category'], string> = {
  project: 'Project',
  game: 'Game',
  hobby: 'Hobby',
  other: 'Other',
}

type FormValues = CreateActivityInput

type ActivityFormDialogProps = {
  activity?: Activity
  trigger: React.ReactNode
}

export function ActivityFormDialog({ activity, trigger }: ActivityFormDialogProps) {
  const [open, setOpen] = useState(false)
  const isEdit = Boolean(activity)

  const form = useForm<FormValues>({
    resolver: zodResolver(createActivitySchema),
    defaultValues: {
      name: activity?.name ?? '',
      category: activity?.category ?? 'project',
      link: activity?.link ?? null,
    },
  })

  async function onSubmit(values: FormValues) {
    const result = activity ? await updateActivity({ id: activity.id, ...values }) : await createActivity(values)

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

    toast.success(isEdit ? 'Activity updated' : 'Activity created')
    setOpen(false)
    form.reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) form.reset({ name: activity?.name ?? '', category: activity?.category ?? 'project', link: activity?.link ?? null })
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit activity' : 'New activity'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} autoFocus />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ACTIVITY_CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {CATEGORY_LABEL[category]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="link"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Link</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ''}
                      placeholder="URL, file path, or app link"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create activity'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
