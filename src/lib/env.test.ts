import { describe, expect, it } from 'vitest'
import { parseEnv } from './env'

const validEnv = {
  DATABASE_URL: 'postgres://user:pass@localhost:5432/activitydashboard',
  AUTH_SECRET: 'a'.repeat(32),
  OWNER_PASSPHRASE: 'a-strong-passphrase',
}

describe('parseEnv', () => {
  it('accepts a fully valid environment', () => {
    const result = parseEnv(validEnv)
    expect(result).toMatchObject(validEnv)
  })

  it('rejects a missing DATABASE_URL', () => {
    expect(() =>
      parseEnv({
        AUTH_SECRET: validEnv.AUTH_SECRET,
        OWNER_PASSPHRASE: validEnv.OWNER_PASSPHRASE,
      })
    ).toThrow()
  })

  it('rejects a non-URL DATABASE_URL', () => {
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: 'not-a-url' })).toThrow()
  })

  it('rejects an AUTH_SECRET shorter than 32 characters', () => {
    expect(() => parseEnv({ ...validEnv, AUTH_SECRET: 'too-short' })).toThrow()
  })

  it('rejects an OWNER_PASSPHRASE shorter than 12 characters', () => {
    expect(() => parseEnv({ ...validEnv, OWNER_PASSPHRASE: 'short' })).toThrow()
  })

  it('rejects a completely empty environment', () => {
    expect(() => parseEnv({})).toThrow()
  })
})
