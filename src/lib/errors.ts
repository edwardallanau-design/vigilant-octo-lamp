export type AppErrorCode = 'NOT_FOUND' | 'VALIDATION' | 'CONFLICT' | 'FORBIDDEN' | 'INTERNAL'

export class AppError extends Error {
  readonly code: AppErrorCode
  readonly fieldErrors?: Record<string, string[]>

  constructor(code: AppErrorCode, message: string, fieldErrors?: Record<string, string[]>) {
    super(message)
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export function notFound(entity: string, id: string): AppError {
  return new AppError('NOT_FOUND', `${entity} "${id}" not found`)
}

export function validation(fieldErrors: Record<string, string[]>): AppError {
  return new AppError('VALIDATION', 'Validation failed', fieldErrors)
}

export function conflict(message: string): AppError {
  return new AppError('CONFLICT', message)
}

export function forbidden(): AppError {
  return new AppError('FORBIDDEN', 'Forbidden')
}
