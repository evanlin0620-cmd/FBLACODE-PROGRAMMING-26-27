// PROTOTYPE: `npm run prototype`. Runs the app with the redesigns, on throwaway data, never %APPDATA%.
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

spawn('npx electron-vite dev --mode prototype', {
  shell: true,
  stdio: 'inherit',
  env: { ...process.env, SERVEHUB_DATA_DIR: join(tmpdir(), 'turnout-prototype') }
})
