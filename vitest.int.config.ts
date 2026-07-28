import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.int.test.ts'],
    env: {
      // CI provides its own DATABASE_URL (a service container on the default port);
      // these are local-dev fallbacks only, picked up when unset.
      DATABASE_URL: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5455/activitydashboard_test',
      AUTH_SECRET: process.env.AUTH_SECRET ?? 'test-secret-that-is-at-least-32-characters-long',
      OWNER_PASSPHRASE: process.env.OWNER_PASSPHRASE ?? 'test-owner-passphrase',
    },
  },
})
