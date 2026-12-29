// PROTOTYPE: node shoot.cjs <a|b|c|d> [regex of screen names]
// Builds one variant, walks every screen on throwaway data, writes shots/<v>/*.png and prints faults.
const { join, resolve } = require('path'), { mkdtempSync, mkdirSync } = require('fs'), { tmpdir } = require('os'), { execSync } = require('child_process')
const APP = resolve(__dirname, '../../app')
const { _electron } = require(join(APP, 'node_modules/@playwright/test'))
const v = process.argv[2] || 'a', only = new RegExp(process.argv[3] || '.'), out = 'out-proto-' + v + (process.env.TAG || ''), DIR = join(__dirname, 'shots', v)
mkdirSync(DIR, { recursive: true })
execSync('npx electron-vite build --mode prototype --outDir ' + out, { cwd: APP, stdio: 'pipe', env: { ...process.env, PROTO_ONLY: v } })
;(async () => {
  const d = mkdtempSync(join(tmpdir(), 'servehub-qa-'))
  const app = await _electron.launch({ args: [join(APP, out, 'main/index.js')], env: { ...process.env, SERVEHUB_DATA_DIR: d, NODE_ENV: 'production' } })
  const page = await app.firstWindow(); page.setDefaultTimeout(30000)
  let errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  const api = (n, i) => page.evaluate(([n, i]) => window.api.call(n, i), [n, i])
  const reload = async () => { await page.reload(); await page.waitForTimeout(1200) }
  await page.waitForTimeout(1200)
  if (v !== 'a') { await page.evaluate((v) => { const u = new URL(location.href); u.searchParams.set('variant', v); location.assign(u) }, v); await page.waitForTimeout(1500) }
  async function shoot(name, route) {
    if (!only.test(name)) return
    for (const [size, w, h, theme] of [['1280', 1280, 800, 'light'], ['960', 960, 640, 'light'], ['dark', 1280, 800, 'dark']]) {
      errors = []
      await page.setViewportSize({ width: w, height: h })
      await page.evaluate(([t, r]) => { localStorage.setItem('servehub-theme-v3', t); location.hash = r }, [theme, route]); await reload(); await page.waitForTimeout(900)
      await page.screenshot({ path: join(DIR, name + '-' + size + '.png') })
      const faults = await page.evaluate(() => {
        const out = []
        for (const e of [document.documentElement, ...document.querySelectorAll('main, main *')]) {
          const s = getComputedStyle(e)
          if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 1 && /visible|auto|scroll/.test(s.overflowX) && s.display !== 'inline') out.push(e.tagName + '.' + String(e.className).slice(0, 60))
        }
        return out.slice(0, 4)
      })
      if (faults.length) console.log(name, size, 'sideways overflow:', faults.join(' | '))
      if (errors.length) console.log(name, size, 'errors:', errors.slice(0, 3).join(' | '))
    }
  }
  await shoot('welcome', '/welcome')
  await api('setup.example'); await reload()
  await shoot('login', '/login'); await shoot('signup', '/signup')
  const login = async (email, password) => { await api('auth.logout'); const r = await api('auth.login', { email, password }); if (!r.ok) throw new Error('login ' + email); await reload() }
  await login('maria@servehub.test', 'Volunteer2026')
  const act = (await api('activities.list', {})).data[0].id
  for (const [n, r] of [['v-home', '/dashboard'], ['v-browse', '/activities'], ['v-activity', '/activities/' + act], ['v-shifts', '/shifts'], ['v-hours', '/hours'], ['v-certificate', '/certificate'], ['v-profile', '/profile'], ['v-notifications', '/notifications'], ['v-help', '/help'], ['v-account', '/account']]) await shoot(n, r)
  await login('admin@servehub.test', 'ServeHub2026')
  const aact = (await api('activities.list', {})).data[0].id
  const vol = (await api('volunteers.search', {})).data[0].userId
  for (const [n, r] of [['a-home', '/admin'], ['a-activities', '/admin/activities'], ['a-new', '/admin/activities/new'], ['a-activity', '/admin/activities/' + aact], ['a-approvals', '/admin/approvals'], ['a-volunteers', '/admin/volunteers'], ['a-volunteer', '/admin/volunteers/' + vol], ['a-reports', '/admin/reports'], ['a-outbox', '/admin/outbox'], ['a-audit', '/admin/audit'], ['a-settings', '/admin/settings']]) await shoot(n, r)
  await app.close(); console.log('shots in ' + DIR)
})().catch((e) => { console.log(e); process.exit(1) })
