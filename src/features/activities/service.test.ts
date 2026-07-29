import { describe, expect, it } from 'vitest'
import { makeActivityService } from './service'
import { fakeActivityRepo } from '@/test/fakes'
import { makeActivity } from '@/test/factories'
import type { ActivityStatus, ActivityTransition } from './types'

describe('create', () => {
  it('creates an active activity', async () => {
    const repo = fakeActivityRepo([])
    const svc = makeActivityService(repo)
    const result = await svc.create({ name: 'New thing', category: 'project', link: null })
    expect(result.status).toBe('active')
    expect(result.name).toBe('New thing')
  })
})

describe('update', () => {
  it('changes fields on an existing activity', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', name: 'Old name' })])
    const svc = makeActivityService(repo)
    const result = await svc.update('a-1', { name: 'New name', category: 'game', link: null })
    expect(result.name).toBe('New name')
    expect(result.category).toBe('game')
  })

  it('rejects updating a missing activity (NOT_FOUND)', async () => {
    const repo = fakeActivityRepo([])
    const svc = makeActivityService(repo)
    await expect(
      svc.update('missing', { name: 'X', category: 'project', link: null })
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('rejects updating an archived activity (INV-7, CONFLICT)', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', archivedAt: new Date() })])
    const svc = makeActivityService(repo)
    await expect(
      svc.update('a-1', { name: 'X', category: 'project', link: null })
    ).rejects.toMatchObject({ code: 'CONFLICT' })
  })
})

describe('list', () => {
  it('excludes archived activities', async () => {
    const repo = fakeActivityRepo([
      makeActivity({ id: 'a-1', name: 'Live one' }),
      makeActivity({ id: 'a-2', name: 'Filed one', archivedAt: new Date() }),
    ])
    const svc = makeActivityService(repo)
    const result = await svc.list()
    expect(result).toHaveLength(1)
    expect(result[0].name).toBe('Live one')
  })

  it('orders by name A-Z', async () => {
    const repo = fakeActivityRepo([
      makeActivity({ id: 'a-1', name: 'Zebra' }),
      makeActivity({ id: 'a-2', name: 'Apple' }),
    ])
    const svc = makeActivityService(repo)
    const result = await svc.list()
    expect(result.map((a) => a.name)).toEqual(['Apple', 'Zebra'])
  })
})

describe('transition', () => {
  // The 12-cell (status x trigger) matrix, transcribed by hand from 02's state-machine
  // table. Deliberately NOT derived from TRANSITION_TABLE — that would be a tautology
  // that passes for any table, including a wrong one.
  const LEGAL: Array<{ status: ActivityStatus; trigger: ActivityTransition; to: ActivityStatus }> = [
    { status: 'active', trigger: 'pause', to: 'paused' },
    { status: 'paused', trigger: 'resume', to: 'active' },
    { status: 'active', trigger: 'complete', to: 'done' },
    { status: 'paused', trigger: 'complete', to: 'done' },
    { status: 'done', trigger: 'reopen', to: 'active' },
  ]

  const ILLEGAL: Array<{ status: ActivityStatus; trigger: ActivityTransition }> = [
    { status: 'active', trigger: 'resume' },
    { status: 'active', trigger: 'reopen' },
    { status: 'paused', trigger: 'pause' },
    { status: 'paused', trigger: 'reopen' },
    { status: 'done', trigger: 'pause' },
    { status: 'done', trigger: 'resume' },
    { status: 'done', trigger: 'complete' },
  ]

  it.each(LEGAL)('$trigger on $status -> $to (legal)', async ({ status, trigger, to }) => {
    const before = new Date('2020-01-01T00:00:00Z')
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', status, statusChangedAt: before })])
    const svc = makeActivityService(repo)

    const result = await svc.transition('a-1', trigger)

    expect(result.status).toBe(to)
    expect(result.statusChangedAt.getTime()).toBeGreaterThan(before.getTime())
  })

  it.each(ILLEGAL)('$trigger on $status is rejected (CONFLICT)', async ({ status, trigger }) => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', status })])
    const svc = makeActivityService(repo)

    await expect(svc.transition('a-1', trigger)).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it.each(['pause', 'resume', 'complete', 'reopen'] satisfies ActivityTransition[])(
    'rejects %s on an archived activity regardless of status (INV-7)',
    async (trigger) => {
      const repo = fakeActivityRepo([
        makeActivity({ id: 'a-1', status: 'active', archivedAt: new Date() }),
      ])
      const svc = makeActivityService(repo)

      await expect(svc.transition('a-1', trigger)).rejects.toMatchObject({ code: 'CONFLICT' })
    }
  )

  it('rejects a transition on a missing activity (NOT_FOUND)', async () => {
    const repo = fakeActivityRepo([])
    const svc = makeActivityService(repo)
    await expect(svc.transition('missing', 'pause')).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })
})

describe('archive / unarchive', () => {
  it('archives a live activity without touching status', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', status: 'active' })])
    const svc = makeActivityService(repo)

    const result = await svc.archive('a-1')

    expect(result.archivedAt).not.toBeNull()
    expect(result.status).toBe('active')
  })

  it('rejects archiving an already-archived activity (CONFLICT)', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', archivedAt: new Date() })])
    const svc = makeActivityService(repo)
    await expect(svc.archive('a-1')).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('rejects unarchiving a live activity (CONFLICT)', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', archivedAt: null })])
    const svc = makeActivityService(repo)
    await expect(svc.unarchive('a-1')).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('rejects archive/unarchive on a missing activity (NOT_FOUND)', async () => {
    const repo = fakeActivityRepo([])
    const svc = makeActivityService(repo)
    await expect(svc.archive('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await expect(svc.unarchive('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('AC-2: a done activity archived then unarchived is still done, statusChangedAt untouched (INV-4)', async () => {
    const statusChangedAt = new Date('2020-01-01T00:00:00Z')
    const repo = fakeActivityRepo([
      makeActivity({ id: 'a-1', status: 'done', statusChangedAt, archivedAt: null }),
    ])
    const svc = makeActivityService(repo)

    const archived = await svc.archive('a-1')
    expect(archived.status).toBe('done')
    expect(archived.statusChangedAt).toEqual(statusChangedAt)

    const unarchived = await svc.unarchive('a-1')
    expect(unarchived.status).toBe('done')
    expect(unarchived.statusChangedAt).toEqual(statusChangedAt)
    expect(unarchived.archivedAt).toBeNull()
  })
})

describe('delete', () => {
  it('rejects deleting a non-archived activity (INV-8, CONFLICT)', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', archivedAt: null })])
    const svc = makeActivityService(repo)
    await expect(svc.delete('a-1')).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('deletes an archived activity (INV-8)', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', archivedAt: new Date() })])
    const svc = makeActivityService(repo)
    await svc.delete('a-1')
    expect(await repo.findById('a-1')).toBeNull()
  })

  it('rejects deleting a missing activity (NOT_FOUND)', async () => {
    const repo = fakeActivityRepo([])
    const svc = makeActivityService(repo)
    await expect(svc.delete('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })
})

describe('listArchived', () => {
  it('returns only archived activities', async () => {
    const repo = fakeActivityRepo([
      makeActivity({ id: 'a-1', name: 'Live one', archivedAt: null }),
      makeActivity({ id: 'a-2', name: 'Filed one', archivedAt: new Date() }),
    ])
    const svc = makeActivityService(repo)
    const result = await svc.listArchived()
    expect(result.map((a) => a.name)).toEqual(['Filed one'])
  })
})
