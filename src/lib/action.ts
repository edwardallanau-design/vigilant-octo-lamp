import type { z } from 'zod'
import { AppError } from './errors'
import { log } from './log'

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fieldErrors?: Record<string, string[]> } }

// Actions must never call redirect() or notFound() — both are implemented by
// throwing in Next.js, and the catch-all below would swallow them as INTERNAL.
// Navigation belongs in components; actions only ever return an ActionResult.
export function withAction<Schema extends z.ZodType, T>(
  schema: Schema,
  handler: (input: z.output<Schema>) => Promise<T>
) {
  return async (raw: z.input<Schema>): Promise<ActionResult<T>> => {
    const parsed = schema.safeParse(raw)
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
        },
      }
    }

    try {
      const data = await handler(parsed.data)
      return { ok: true, data }
    } catch (error) {
      if (error instanceof AppError) {
        return {
          ok: false,
          error: { code: error.code, message: error.message, fieldErrors: error.fieldErrors },
        }
      }

      log.error('action.unhandled_error', {
        message: error instanceof Error ? error.message : String(error),
      })
      return { ok: false, error: { code: 'INTERNAL', message: 'Something went wrong' } }
    }
  }
}
