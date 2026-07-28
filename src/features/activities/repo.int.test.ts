import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { db } from '@/lib/db'
import { activities } from '../../../drizzle/schema'
import { activityRepo } from './repo'

beforeAll(async () => {
  await db.delete(activities)
})

afterAll(async () => {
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
})
