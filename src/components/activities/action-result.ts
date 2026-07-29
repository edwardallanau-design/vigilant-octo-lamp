import { toast } from 'sonner'
import type { ActionResult } from '@/lib/action'

// CONFLICT is echoed verbatim (human-authored, specific to the domain state).
// NOT_FOUND and INTERNAL are not — their server messages carry diagnostic detail
// (raw ids, stack context) meant for logs, not toasts.
export function handleActionResult<T>(
  result: ActionResult<T>,
  onSuccess: (data: T) => void,
  options?: { notFoundMessage?: string }
) {
  if (!result.ok) {
    switch (result.error.code) {
      case 'CONFLICT':
        toast.error(result.error.message)
        break
      case 'NOT_FOUND':
        toast.error(options?.notFoundMessage ?? 'That activity no longer exists.')
        break
      default:
        toast.error('Something went wrong.')
    }
    return
  }
  onSuccess(result.data)
}
