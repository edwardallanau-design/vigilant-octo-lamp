import { describe, expect, it } from 'vitest'
import { formatRelativeTime } from './relative-time'

const now = new Date('2026-07-29T12:00:00Z')
const minutesAgo = (n: number) => new Date(now.getTime() - n * 60_000)
const hoursAgo = (n: number) => minutesAgo(n * 60)
const daysAgo = (n: number) => hoursAgo(n * 24)

describe('formatRelativeTime', () => {
  it('under a minute reads "just now"', () => {
    expect(formatRelativeTime(minutesAgo(0), now)).toBe('just now')
    expect(formatRelativeTime(new Date(now.getTime() - 30_000), now)).toBe('just now')
  })

  it('minutes', () => {
    expect(formatRelativeTime(minutesAgo(1), now)).toBe('1 minute ago')
    expect(formatRelativeTime(minutesAgo(45), now)).toBe('45 minutes ago')
  })

  it('hours', () => {
    expect(formatRelativeTime(hoursAgo(1), now)).toBe('1 hour ago')
    expect(formatRelativeTime(hoursAgo(20), now)).toBe('20 hours ago')
  })

  it('days', () => {
    expect(formatRelativeTime(daysAgo(1), now)).toBe('yesterday')
    expect(formatRelativeTime(daysAgo(6), now)).toBe('6 days ago')
  })

  it('weeks', () => {
    expect(formatRelativeTime(daysAgo(7), now)).toBe('last week')
    expect(formatRelativeTime(daysAgo(20), now)).toBe('3 weeks ago')
  })

  it('handles future instants the same way, in the other direction', () => {
    expect(formatRelativeTime(minutesAgo(-5), now)).toBe('in 5 minutes')
  })
})
