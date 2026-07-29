import { describe, expect, it } from 'vitest'
import { makeActivity, makeCheckpoint } from '@/test/factories'
import { isStale, resumeInstant } from './staleness'

const now = new Date('2026-07-29T12:00:00Z')
const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000)

describe('resumeInstant', () => {
  it('uses the latest checkpoint when one exists', () => {
    const checkpointAt = daysAgo(1)
    const activity = { ...makeActivity({ createdAt: daysAgo(30) }), latestCheckpoint: makeCheckpoint({ createdAt: checkpointAt }) }
    expect(resumeInstant(activity)).toEqual(checkpointAt)
  })

  it('falls back to createdAt when there is no checkpoint', () => {
    const createdAt = daysAgo(3)
    const activity = { ...makeActivity({ createdAt }), latestCheckpoint: null }
    expect(resumeInstant(activity)).toEqual(createdAt)
  })
})

describe('isStale', () => {
  it('is not stale one millisecond under 7 days', () => {
    const activity = { ...makeActivity(), latestCheckpoint: makeCheckpoint({ createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000 + 1) }) }
    expect(isStale(activity, now)).toBe(false)
  })

  it('is stale at exactly 7 days', () => {
    const activity = { ...makeActivity(), latestCheckpoint: makeCheckpoint({ createdAt: daysAgo(7) }) }
    expect(isStale(activity, now)).toBe(true)
  })

  it('is stale well past the threshold', () => {
    const activity = { ...makeActivity(), latestCheckpoint: makeCheckpoint({ createdAt: daysAgo(10) }) }
    expect(isStale(activity, now)).toBe(true)
  })

  it('falls back to createdAt when there is no checkpoint', () => {
    const stale = { ...makeActivity({ createdAt: daysAgo(10) }), latestCheckpoint: null }
    const fresh = { ...makeActivity({ createdAt: daysAgo(1) }), latestCheckpoint: null }
    expect(isStale(stale, now)).toBe(true)
    expect(isStale(fresh, now)).toBe(false)
  })
})
