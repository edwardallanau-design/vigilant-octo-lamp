const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

// Pure — `now` is a parameter, not an injected clock (S3 D3 stands). A
// checkpoint timestamp is an instant, so this needs no timezone handling at
// all; the no-UTC-round-trip rule in 05 governs day-plan calendar dates only.
export function formatRelativeTime(at: Date, now: Date): string {
  const diffMs = at.getTime() - now.getTime()
  const absMs = Math.abs(diffMs)

  if (absMs < MINUTE) return 'just now'
  if (absMs < HOUR) return rtf.format(Math.round(diffMs / MINUTE), 'minute')
  if (absMs < DAY) return rtf.format(Math.round(diffMs / HOUR), 'hour')
  if (absMs < WEEK) return rtf.format(Math.round(diffMs / DAY), 'day')
  return rtf.format(Math.round(diffMs / WEEK), 'week')
}
