import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { verifyPassphrase } from './passphrase'

describe('verifyPassphrase', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('accepts the correct passphrase', async () => {
    const result = verifyPassphrase('correct-horse-battery', 'correct-horse-battery')
    await vi.advanceTimersByTimeAsync(1500)
    await expect(result).resolves.toBe(true)
  })

  it('rejects an incorrect passphrase', async () => {
    const result = verifyPassphrase('wrong-guess', 'correct-horse-battery')
    await vi.advanceTimersByTimeAsync(1500)
    await expect(result).resolves.toBe(false)
  })

  it('rejects without throwing when lengths differ', async () => {
    const result = verifyPassphrase('short', 'a-much-longer-correct-passphrase')
    await vi.advanceTimersByTimeAsync(1500)
    await expect(result).resolves.toBe(false)
  })

  it('rejects an empty submission', async () => {
    const result = verifyPassphrase('', 'correct-horse-battery')
    await vi.advanceTimersByTimeAsync(1500)
    await expect(result).resolves.toBe(false)
  })
})

describe('verifyPassphrase timing behavior', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('applies a fixed delay before resolving, regardless of correctness', async () => {
    const correctPromise = verifyPassphrase('correct-horse-battery', 'correct-horse-battery')
    const wrongPromise = verifyPassphrase('nope', 'correct-horse-battery')

    let correctResolved = false
    let wrongResolved = false
    correctPromise.then(() => {
      correctResolved = true
    })
    wrongPromise.then(() => {
      wrongResolved = true
    })

    await vi.advanceTimersByTimeAsync(1000)
    expect(correctResolved).toBe(false)
    expect(wrongResolved).toBe(false)

    await vi.advanceTimersByTimeAsync(1000)
    expect(correctResolved).toBe(true)
    expect(wrongResolved).toBe(true)
  })
})
