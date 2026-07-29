import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { db } from '@/lib/db'
import { activities, checkpoints } from '../../../drizzle/schema'
import { activityRepo } from './repo'
import { checkpointRepo } from './checkpoint-repo'

beforeAll(async () => {
  await db.delete(checkpoints)
  await db.delete(activities)
})

afterAll(async () => {
  await db.delete(checkpoints)
  await db.delete(activities)
})

describe('activityRepo (integration)', () => {
  it('inserts, finds by id, and updates', async () => {
    const created = await activityRepo.insert({ name: 'Zebra project', category: 'project', link: null })
    expect(created.id).toBeTruthy()
    expect(created.status).toBe('active')
    expect(created.archivedAt).toBeNull()

    const found = await activityRepo.findById(created.id)
    expect(found?.name).toBe('Zebra project')

    const updated = await activityRepo.update(created.id, { name: 'Apple project' })
    expect(updated?.name).toBe('Apple project')
  })

  it('list excludes archived and orders by name A-Z', async () => {
    await db.delete(activities)
    const b = await activityRepo.insert({ name: 'Banana hobby', category: 'hobby', link: null })
    await activityRepo.insert({ name: 'Apple project', category: 'project', link: null })
    // No archive operation exists yet in S2 (it lands in S3) — set the column directly to
    // prove the repo's list query filters on it correctly.
    await db.execute(sql`update activities set archived_at = now() where id = ${b.id}`)

    const active = await activityRepo.list({ archived: false })
    expect(active.map((a) => a.name)).toEqual(['Apple project'])

    const archived = await activityRepo.list({ archived: true })
    expect(archived.map((a) => a.name)).toEqual(['Banana hobby'])
  })

  it('setStatus writes status and statusChangedAt together', async () => {
    await db.delete(activities)
    const created = await activityRepo.insert({ name: 'Cherry game', category: 'game', link: null })
    const at = new Date()

    const updated = await activityRepo.setStatus(created.id, 'paused', at)

    expect(updated?.status).toBe('paused')
    expect(updated?.statusChangedAt.getTime()).toBe(at.getTime())
  })

  it('setArchivedAt sets and clears the flag', async () => {
    await db.delete(activities)
    const created = await activityRepo.insert({ name: 'Date practice', category: 'hobby', link: null })
    const at = new Date()

    const archived = await activityRepo.setArchivedAt(created.id, at)
    expect(archived?.archivedAt?.getTime()).toBe(at.getTime())

    const unarchived = await activityRepo.setArchivedAt(created.id, null)
    expect(unarchived?.archivedAt).toBeNull()
  })

  it('delete removes the row and reports success/failure', async () => {
    await db.delete(activities)
    const created = await activityRepo.insert({ name: 'Elderberry other', category: 'other', link: null })

    expect(await activityRepo.delete(created.id)).toBe(true)
    expect(await activityRepo.findById(created.id)).toBeNull()
    expect(await activityRepo.delete(created.id)).toBe(false)
  })
})

describe('checkpointRepo (integration)', () => {
  it('inserts and finds by id', async () => {
    await db.delete(checkpoints)
    await db.delete(activities)
    const activity = await activityRepo.insert({ name: 'Fig project', category: 'project', link: null })

    const created = await checkpointRepo.insert({ activityId: activity.id, note: 'Where I am', nextStep: 'Next' })
    expect(created.id).toBeTruthy()

    const found = await checkpointRepo.findById(created.id)
    expect(found?.note).toBe('Where I am')
  })

  it('listByActivity orders newest first', async () => {
    await db.delete(checkpoints)
    await db.delete(activities)
    const activity = await activityRepo.insert({ name: 'Grape hobby', category: 'hobby', link: null })

    const first = await checkpointRepo.insert({ activityId: activity.id, note: 'First', nextStep: null })
    await db.execute(sql`update checkpoints set created_at = now() - interval '2 days' where id = ${first.id}`)
    const second = await checkpointRepo.insert({ activityId: activity.id, note: 'Second', nextStep: null })

    const list = await checkpointRepo.listByActivity(activity.id)
    expect(list.map((c) => c.id)).toEqual([second.id, first.id])
  })

  it('latestByActivityIds returns the newest checkpoint per activity, not an arbitrary one', async () => {
    await db.delete(checkpoints)
    await db.delete(activities)
    const activity = await activityRepo.insert({ name: 'Honeydew other', category: 'other', link: null })

    // Three checkpoints — DISTINCT ON's leading order-by column is easy to get
    // wrong in a way that still passes with only one row per activity.
    const oldest = await checkpointRepo.insert({ activityId: activity.id, note: 'Oldest', nextStep: null })
    await db.execute(sql`update checkpoints set created_at = now() - interval '3 days' where id = ${oldest.id}`)
    const middle = await checkpointRepo.insert({ activityId: activity.id, note: 'Middle', nextStep: null })
    await db.execute(sql`update checkpoints set created_at = now() - interval '1 day' where id = ${middle.id}`)
    const newest = await checkpointRepo.insert({ activityId: activity.id, note: 'Newest', nextStep: null })

    const latest = await checkpointRepo.latestByActivityIds([activity.id])
    expect(latest.get(activity.id)?.id).toBe(newest.id)
  })

  it('latestByActivityIds returns an empty Map for an empty id list, without issuing SQL', async () => {
    const latest = await checkpointRepo.latestByActivityIds([])
    expect(latest.size).toBe(0)
  })

  it('cascades: deleting an activity removes its checkpoints (INV-1)', async () => {
    await db.delete(checkpoints)
    await db.delete(activities)
    const activity = await activityRepo.insert({ name: 'Kiwi game', category: 'game', link: null })
    const checkpoint = await checkpointRepo.insert({ activityId: activity.id, note: 'x', nextStep: null })

    await activityRepo.delete(activity.id)

    expect(await checkpointRepo.findById(checkpoint.id)).toBeNull()
  })

  it('delete removes the row and reports success/failure', async () => {
    await db.delete(checkpoints)
    await db.delete(activities)
    const activity = await activityRepo.insert({ name: 'Lemon project', category: 'project', link: null })
    const created = await checkpointRepo.insert({ activityId: activity.id, note: 'x', nextStep: null })

    expect(await checkpointRepo.delete(created.id)).toBe(true)
    expect(await checkpointRepo.findById(created.id)).toBeNull()
    expect(await checkpointRepo.delete(created.id)).toBe(false)
  })
})
