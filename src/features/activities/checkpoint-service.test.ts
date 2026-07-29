import { describe, expect, it } from 'vitest'
import { makeCheckpointService } from './checkpoint-service'
import { makeActivityQueries } from './queries'
import { fakeActivityRepo, fakeCheckpointRepo } from '@/test/fakes'
import { makeActivity, makeCheckpoint } from '@/test/factories'

function setup(activitySeed: Parameters<typeof fakeActivityRepo>[0] = [], checkpointSeed: Parameters<typeof fakeCheckpointRepo>[0] = []) {
  const activities = fakeActivityRepo(activitySeed)
  const checkpoints = fakeCheckpointRepo(checkpointSeed)
  const service = makeCheckpointService({ checkpoints, activities })
  const queries = makeActivityQueries({ activities, checkpoints })
  return { activities, checkpoints, service, queries }
}

describe('add', () => {
  it('creates a checkpoint on an active activity', async () => {
    const { service } = setup([makeActivity({ id: 'a-1' })])
    const result = await service.add('a-1', { note: 'Where I am', nextStep: 'What next' })
    expect(result.note).toBe('Where I am')
    expect(result.nextStep).toBe('What next')
    expect(result.activityId).toBe('a-1')
  })

  it('rejects adding to a missing activity (NOT_FOUND)', async () => {
    const { service } = setup([])
    await expect(service.add('missing', { note: 'x', nextStep: null })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })

  it('rejects adding to an archived activity, whatever its status (INV-7, AC-4)', async () => {
    const { service } = setup([makeActivity({ id: 'a-1', archivedAt: new Date() })])
    await expect(service.add('a-1', { note: 'x', nextStep: null })).rejects.toMatchObject({
      code: 'CONFLICT',
    })
  })

  it('a second checkpoint becomes the resume context (INV-2)', async () => {
    const { service, queries } = setup([makeActivity({ id: 'a-1' })])
    await service.add('a-1', { note: 'First', nextStep: null })
    await service.add('a-1', { note: 'Second', nextStep: null })

    const [withContext] = await queries.listWithResumeContext()
    expect(withContext.latestCheckpoint?.note).toBe('Second')
  })
})

describe('remove', () => {
  it('deletes the latest checkpoint and promotes the previous one (AC-2, D7 — proves derived, not stored)', async () => {
    const older = makeCheckpoint({ id: 'c-1', activityId: 'a-1', note: 'Older', createdAt: new Date('2020-01-01') })
    const newer = makeCheckpoint({ id: 'c-2', activityId: 'a-1', note: 'Newer', createdAt: new Date('2020-01-02') })
    const { service, queries } = setup([makeActivity({ id: 'a-1' })], [older, newer])

    await service.remove('c-2')

    const [withContext] = await queries.listWithResumeContext()
    expect(withContext.latestCheckpoint?.note).toBe('Older')
  })

  it('rejects deleting a missing checkpoint (NOT_FOUND)', async () => {
    const { service } = setup([makeActivity({ id: 'a-1' })])
    await expect(service.remove('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('rejects deleting a checkpoint on an archived activity (INV-7 as amended)', async () => {
    const checkpoint = makeCheckpoint({ id: 'c-1', activityId: 'a-1' })
    const { service } = setup([makeActivity({ id: 'a-1', archivedAt: new Date() })], [checkpoint])
    await expect(service.remove('c-1')).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('returns the owning activityId on success', async () => {
    const checkpoint = makeCheckpoint({ id: 'c-1', activityId: 'a-1' })
    const { service } = setup([makeActivity({ id: 'a-1' })], [checkpoint])
    const result = await service.remove('c-1')
    expect(result).toEqual({ activityId: 'a-1' })
  })
})

describe('ordering', () => {
  it('breaks a tie on createdAt with id descending (D16)', async () => {
    const sameInstant = new Date('2020-01-01T00:00:00Z')
    const first = makeCheckpoint({ id: 'aaaa', activityId: 'a-1', note: 'First', createdAt: sameInstant })
    const second = makeCheckpoint({ id: 'zzzz', activityId: 'a-1', note: 'Second', createdAt: sameInstant })
    const { queries } = setup([makeActivity({ id: 'a-1' })], [first, second])

    const [withContext] = await queries.listWithResumeContext()
    expect(withContext.latestCheckpoint?.note).toBe('Second')
  })
})

describe('read model', () => {
  it('an activity with no checkpoints has latestCheckpoint: null, not omitted', async () => {
    const { queries } = setup([makeActivity({ id: 'a-1' })])
    const result = await queries.listWithResumeContext()
    expect(result).toHaveLength(1)
    expect(result[0].latestCheckpoint).toBeNull()
  })

  it('listArchivedWithResumeContext returns archived activities with resume context', async () => {
    const checkpoint = makeCheckpoint({ id: 'c-1', activityId: 'a-1' })
    const { queries } = setup([makeActivity({ id: 'a-1', archivedAt: new Date() })], [checkpoint])
    const result = await queries.listArchivedWithResumeContext()
    expect(result).toHaveLength(1)
    expect(result[0].latestCheckpoint?.id).toBe('c-1')
  })

  it('getDetail returns the activity and its full history newest-first', async () => {
    const older = makeCheckpoint({ id: 'c-1', activityId: 'a-1', createdAt: new Date('2020-01-01') })
    const newer = makeCheckpoint({ id: 'c-2', activityId: 'a-1', createdAt: new Date('2020-01-02') })
    const { queries } = setup([makeActivity({ id: 'a-1' })], [older, newer])

    const detail = await queries.getDetail('a-1')
    expect(detail?.activity.id).toBe('a-1')
    expect(detail?.checkpoints.map((c) => c.id)).toEqual(['c-2', 'c-1'])
  })

  it('getDetail on an unknown id returns null, not a throw', async () => {
    const { queries } = setup([])
    await expect(queries.getDetail('missing')).resolves.toBeNull()
  })
})
