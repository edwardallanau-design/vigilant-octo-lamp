const VERIFY_DELAY_MS = 1500

async function sha256(input: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return new Uint8Array(digest)
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Verifies a submitted passphrase against the owner's passphrase.
 * Always takes a fixed ~1.5s regardless of outcome (D4: no timing
 * signal between a correct guess, a wrong guess, or a length mismatch).
 */
export async function verifyPassphrase(submitted: string, expected: string): Promise<boolean> {
  const [submittedDigest, expectedDigest] = await Promise.all([
    sha256(submitted),
    sha256(expected),
    delay(VERIFY_DELAY_MS),
  ])

  return constantTimeEqual(submittedDigest, expectedDigest)
}
