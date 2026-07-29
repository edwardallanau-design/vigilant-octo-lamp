import { index, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { v7 as uuidv7 } from 'uuid'
import { ACTIVITY_CATEGORIES, ACTIVITY_STATUSES } from '../src/features/activities/types'

export const activityCategoryEnum = pgEnum('activity_category', ACTIVITY_CATEGORIES)
export const activityStatusEnum = pgEnum('activity_status', ACTIVITY_STATUSES)

export const activities = pgTable('activities', {
  id: uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  name: text('name').notNull(),
  category: activityCategoryEnum('category').notNull(),
  status: activityStatusEnum('status').notNull().default('active'),
  link: text('link'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  statusChangedAt: timestamp('status_changed_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true, mode: 'date' }),
})

export const checkpoints = pgTable(
  'checkpoints',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    activityId: uuid('activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    note: text('note').notNull(),
    nextStep: text('next_step'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('checkpoints_activity_id_created_at_idx').on(table.activityId, table.createdAt.desc())]
)
