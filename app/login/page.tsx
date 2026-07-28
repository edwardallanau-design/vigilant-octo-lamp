'use client'

import { useActionState } from 'react'
import { login } from './actions'

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, {})

  return (
    <main>
      <h1>Login</h1>
      <form action={formAction}>
        <label htmlFor="passphrase">Passphrase</label>
        <input id="passphrase" name="passphrase" type="password" required />
        <button type="submit" disabled={isPending}>
          {isPending ? 'Checking…' : 'Log in'}
        </button>
      </form>
      {state.error ? <p role="alert">{state.error}</p> : null}
    </main>
  )
}
