import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { env } from './env'
import { verifyPassphrase } from './passphrase'

const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        passphrase: { type: 'password' },
      },
      authorize: async (credentials) => {
        const submitted = typeof credentials?.passphrase === 'string' ? credentials.passphrase : ''
        const isValid = await verifyPassphrase(submitted, env.OWNER_PASSPHRASE)
        return isValid ? { id: 'owner' } : null
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: THIRTY_DAYS_IN_SECONDS,
  },
  pages: {
    signIn: '/login',
  },
})
