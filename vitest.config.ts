import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['**/*.int.test.ts', '**/node_modules/**'],
    env: {
      DATABASE_URL: 'postgres://postgres:postgres@localhost:5432/activitydashboard_test',
      AUTH_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      OWNER_PASSPHRASE: 'test-owner-passphrase',
    },
  },
})
