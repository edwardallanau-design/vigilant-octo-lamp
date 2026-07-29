import { toast } from 'sonner'
import type { ActionResult } from '@/lib/action'

// CONFLICT is echoed verbatim (human-authored, specific to the domain state).
// NOT_FOUND and INTERNAL are not — their server messages carry diagnostic detail
// (raw ids, stack context) meant for logs, not toasts.
export function handleActionResult<T>(result: ActionResult<T>, onSuccess: (data: T) => void) {
  if (!result.ok) {
    if (result.error.code === 'NOT_FOUND') {
      toast.error('That activity no longer exists.')
    } else {
      toast.error(result.error.message)
    }
    return
  }
  onSuccess(result.data)
}
