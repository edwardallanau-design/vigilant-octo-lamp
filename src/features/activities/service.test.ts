import { describe, expect, it } from 'vitest'
import { makeActivityService } from './service'
import { fakeActivityRepo } from '@/test/fakes'
import { makeActivity } from '@/test/factories'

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
