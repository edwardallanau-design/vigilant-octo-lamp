import { describe, expect, it } from 'vitest'
import { fakeActivityRepo, fakeCheckpointRepo } from '@/test/fakes'
import { makeActivity, makeCheckpoint } from '@/test/factories'
import { makeActivityQueries } from './queries'

// listForHome() computes `new Date()` internally (D8) — tests use the real
// clock too, at day-granularity deltas, so a few milliseconds of drift never matters.
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000)

describe('listForHome', () => {
  it('excludes done and archived activities', async () => {
    const active = makeActivity({ id: 'a-1', name: 'Active one', status: 'active' })
    const paused = makeActivity({ id: 'a-2', name: 'Paused one', status: 'paused' })
    const done = makeActivity({ id: 'a-3', name: 'Done one', status: 'done' })
    const archived = makeActivity({ id: 'a-4', name: 'Archived one', status: 'active', archivedAt: new Date() })

    const queries = makeActivityQueries({
      activities: fakeActivityRepo([active, paused, done, archived]),
      checkpoints: fakeCheckpointRepo([]),
    })

    const { active: activeResult, paused: pausedResult } = await queries.listForHome()

    expect(activeResult.map((row) => row.id)).toEqual(['a-1'])
    expect(pausedResult.map((row) => row.id)).toEqual(['a-2'])
  })

  it('sorts active by most-recently-touched first, falling back to createdAt with no checkpoint', async () => {
    const stalest = makeActivity({ id: 'a-1', name: 'Stalest', status: 'active', createdAt: daysAgo(30) })
    const noCheckpoint = makeActivity({ id: 'a-2', name: 'No checkpoint', status: 'active', createdAt: daysAgo(2) })
    const recentlyTouched = makeActivity({ id: 'a-3', name: 'Recently touched', status: 'active', createdAt: daysAgo(30) })

    const queries = makeActivityQueries({
      activities: fakeActivityRepo([stalest, noCheckpoint, recentlyTouched]),
      checkpoints: fakeCheckpointRepo([
        makeCheckpoint({ activityId: 'a-1', createdAt: daysAgo(10) }),
        makeCheckpoint({ activityId: 'a-3', createdAt: daysAgo(1) }),
      ]),
    })

    const { active } = await queries.listForHome()

    expect(active.map((row) => row.id)).toEqual(['a-3', 'a-2', 'a-1'])
  })

  it('flags active activities stale at 7+ days and leaves recent ones unflagged', async () => {
    const stale = makeActivity({ id: 'a-1', name: 'Stale', status: 'active', createdAt: daysAgo(30) })
    const fresh = makeActivity({ id: 'a-2', name: 'Fresh', status: 'active', createdAt: daysAgo(1) })

    const queries = makeActivityQueries({
      activities: fakeActivityRepo([stale, fresh]),
      checkpoints: fakeCheckpointRepo([makeCheckpoint({ activityId: 'a-1', createdAt: daysAgo(10) })]),
    })

    const { active } = await queries.listForHome()

    expect(active.find((row) => row.id === 'a-1')?.stale).toBe(true)
    expect(active.find((row) => row.id === 'a-2')?.stale).toBe(false)
  })

  it('sorts paused activities name A-Z and never attaches stale', async () => {
    const zebra = makeActivity({ id: 'a-1', name: 'Zebra', status: 'paused', createdAt: daysAgo(30) })
    const apple = makeActivity({ id: 'a-2', name: 'Apple', status: 'paused', createdAt: daysAgo(30) })

    const queries = makeActivityQueries({
      activities: fakeActivityRepo([zebra, apple]),
      checkpoints: fakeCheckpointRepo([]),
    })

    const { paused } = await queries.listForHome()

    expect(paused.map((row) => row.name)).toEqual(['Apple', 'Zebra'])
    expect(paused.every((row) => !('stale' in row))).toBe(true)
  })
})
