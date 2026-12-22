import { defineConfig } from '@playwright/test'

// Production-scale QA sweep (npm run test:qa): the built app on ~2,000 synthetic volunteers in a throwaway folder.
export default defineConfig({
  testDir: 'tests/qa',
  timeout: 300_000,
  workers: 1,
  reporter: 'list',
  // The UI exit gate (gate.spec.ts, ~10 min) runs only from `npm run test:gate`.
  grepInvert: process.env.npm_lifecycle_event === 'test:gate' ? undefined : /@gate/
})
