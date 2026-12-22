import { defineConfig } from '@playwright/test'

const command = process.env.npm_lifecycle_event

// Production-scale QA sweep (npm run test:qa): the built app on ~2,000 synthetic volunteers in a throwaway folder.
export default defineConfig({
  testDir: 'tests/qa',
  globalSetup: './tests/clean-temp.ts',
  timeout: 300_000,
  workers: 1,
  reporter: 'list',
  // The UI exit gate and the break sweep run only from their own commands: one is long, the other needs a stress build.
  grepInvert: command === 'test:gate' || command === 'test:breaks' ? undefined : /@gate|@breaks/
})
