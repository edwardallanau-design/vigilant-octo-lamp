'use server'

import { AuthError } from 'next-auth'
import { signIn } from '@/lib/auth'

export type LoginState = { error?: string }

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await signIn('credentials', {
      passphrase: formData.get('passphrase'),
      redirectTo: '/',
    })
    return {}
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: 'Incorrect passphrase.' }
    }
    throw error
  }
}
