// Scores the builds against the source capture. node prototypes/war-loops/compare.mjs [pencil|forge ...]
// Renders each build in installed Google Chrome at the capture's sizes, measured exactly as capture.mjs measured the
// source (shared.mjs), and writes renders/<build>/*, renders/<build>/*-diff.png and scores.json.
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { SIZES, FRAMES, SLOW, describePage } from './shared.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(join(HERE, '../../app/package.json'))('@playwright/test')
// motionRegion scores the frames only where the source moves, so a still screen can't carry a weak animation.
export const GATES = { visual: 0.95, layout: 0.9, content: 0.98, style: 0.9, motionTiming: 0.9, motionFrames: 0.9, motionRegion: 0.9 }
const spec = JSON.parse(readFileSync(join(HERE, 'spec.json'), 'utf8'))
const builds = process.argv.slice(2).length ? process.argv.slice(2) : ['pencil', 'forge']

const browser = await chromium.launch({ channel: 'chrome' })
const differ = await browser.newPage()
/**
 * Share of pixels that match at half size (which forgives a sub-pixel text shift), plus a diff picture. With `region`
 * ([x, y, w, h] in page px) only pixels inside it count.
 */
async function visual(a, b, diffPath, region = null) {
  const [score, png] = await differ.evaluate(async ([a, b, region]) => {
    const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + src })
    const [ia, ib] = await Promise.all([load(a), load(b)])
    const w = Math.ceil(ia.width / 2), h = Math.ceil(ia.height / 2)
    const px = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h) }
    const da = px(ia), db = px(ib)
    const out = new OffscreenCanvas(w, h), ox = out.getContext('2d'), od = ox.createImageData(w, h)
    let same = 0, counted = 0
    const [rx, ry, rw, rh] = region ? region.map((v) => v / 2) : [0, 0, w, h]
    for (let i = 0; i < da.data.length; i += 4) {
      const x = (i / 4) % w, y = Math.floor(i / 4 / w)
      if (x < rx || y < ry || x >= rx + rw || y >= ry + rh) continue
      counted++
      const d = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]))
      const ok = d <= 20
      if (ok) same++
      od.data[i] = ok ? da.data[i] * 0.3 + 178 : 230; od.data[i + 1] = ok ? da.data[i + 1] * 0.3 + 178 : 30; od.data[i + 2] = ok ? da.data[i + 2] * 0.3 + 178 : 40; od.data[i + 3] = 255
    }
    ox.putImageData(od, 0, 0)
    const blob = await out.convertToBlob()
    const buf = new Uint8Array(await blob.arrayBuffer())
    let s = ''; for (const c of buf) s += String.fromCharCode(c)
    return [same / counted, btoa(s)]
  }, [a.toString('base64'), b.toString('base64'), region])
  writeFileSync(diffPath, Buffer.from(png, 'base64'))
  return score
}

/** Where the source moves: the box ([x, y, w, h], page px) around every pixel that differs between its frames and its settled screen. */
async function movingBox(size) {
  const shots = [...FRAMES.map((t) => `${size}-t${t}.png`), `${size}.png`].map((f) => readFileSync(join(HERE, 'source', f)).toString('base64'))
  return differ.evaluate(async (shots) => {
    const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + src })
    const imgs = await Promise.all(shots.map(load))
    const w = Math.ceil(imgs[0].width / 2), h = Math.ceil(imgs[0].height / 2)
    const px = (img) => { const c = new OffscreenCanvas(w, h).getContext('2d'); c.drawImage(img, 0, 0, w, h); return c.getImageData(0, 0, w, h).data }
    const end = px(imgs.at(-1))
    let x0 = w, y0 = h, x1 = -1, y1 = -1
    for (const img of imgs.slice(0, -1)) {
      const d = px(img)
      for (let i = 0; i < d.length; i += 4)
        if (Math.max(Math.abs(d[i] - end[i]), Math.abs(d[i + 1] - end[i + 1]), Math.abs(d[i + 2] - end[i + 2])) > 20) {
          const x = (i / 4) % w, y = Math.floor(i / 4 / w)
          x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
        }
    }
    return x1 < 0 ? null : [x0 * 2, y0 * 2, (x1 - x0 + 1) * 2, (y1 - y0 + 1) * 2]
  }, shots)
}

const norm = (t) => t?.replace(/\s+/g, ' ').trim().toLowerCase()
/** rgb()/rgba() or oklab() as [r, g, b, alpha] in sRGB 0-255, so one colour written two ways compares equal. */
function rgb(c) {
  const n = (c.match(/-?[\d.]+(e-?\d+)?/g) ?? []).map(Number)
  if (!c.startsWith('oklab')) return n.length === 3 ? [...n, 1] : n
  const [L, A, B, alpha = 1] = n
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  const enc = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
  return [
    enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    alpha
  ]
}
const sameColor = (a, b) => { const x = rgb(a), y = rgb(b); return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) <= (i === 3 ? 0.05 : 6)) }
const STYLE_KEYS = ['color', 'backgroundColor', 'fontSize', 'fontWeight', 'fontFamily', 'borderRadius', 'fontFeatureSettings']
function sameStyle(k, ea, eb) {
  const a = ea.style[k], b = eb.style[k]
  // A radius of half the box or more draws a full round end, however it is written (50%, 9999px).
  const round = (v, e) => {
    const side = Math.min(e.box[2], e.box[3])
    return Math.min(v.endsWith('%') ? (parseFloat(v) / 100) * side : parseFloat(v), side / 2)
  }
  if (k === 'borderRadius') return Math.abs(round(a, ea) - round(b, eb)) <= 0.5
  if (k === 'color' || k === 'backgroundColor') return sameColor(a, b)
  if (k === 'fontSize') return Math.abs(parseFloat(a) - parseFloat(b)) <= 0.5
  if (k === 'fontFamily') return norm(a.split(',')[0]).replace(/["']/g, '') === norm(b.split(',')[0]).replace(/["']/g, '')
  return a === b
}
const key = (e) => (e.text ? 't:' + norm(e.text) : e.name ? 'n:' + norm(e.name) : null)
/** Pairs source and build elements by their text (or accessible name), in order. */
function pairs(src, out) {
  const pool = new Map()
  for (const e of out) { const k = key(e); if (k) pool.set(k, [...(pool.get(k) ?? []), e]) }
  return src.filter(key).map((e) => [e, pool.get(key(e))?.shift()])
}
const iou = (a, b) => {
  const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]))
  const y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]))
  return (x * y) / (a[2] * a[3] + b[2] * b[3] - x * y)
}
function motionTiming(src, out) {
  const want = src.filter((a) => !a.name.startsWith('transition:'))
  if (!want.length) return 1
  const pool = out.filter((a) => !a.name.startsWith('transition:'))
  const close = (x, y) => Math.abs(x - y) <= Math.max(40, 0.1 * x)
  const hit = want.filter((a) => {
    const i = pool.findIndex((b) => close(a.duration, b.duration) && close(a.delay, b.delay))
    return i >= 0 && pool.splice(i, 1)
  })
  return hit.length / want.length
}

const scores = existsSync(join(HERE, 'scores.json')) ? JSON.parse(readFileSync(join(HERE, 'scores.json'), 'utf8')) : {}
for (const build of builds) {
  const url = pathToFileURL(join(HERE, build, 'index.html')).href
  const dir = join(HERE, 'renders', build)
  mkdirSync(dir, { recursive: true })
  scores[build] = { at: new Date().toISOString(), sizes: {} }
  for (const [size, [w, h]] of Object.entries(SIZES)) {
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    const src = spec.sizes[size]
    const r = {}
    const anims = new Map()
    if (build === 'forge') {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Animation.enable')
      await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW })
      await page.goto(url)
      const t0 = Date.now()
      const frames = []
      for (const t of FRAMES) {
        const wait = t * SLOW - (Date.now() - t0)
        if (wait > 0) await page.waitForTimeout(wait)
        const shot = await page.screenshot({ path: join(dir, `${size}-t${t}.png`) })
        frames.push(await visual(readFileSync(join(HERE, 'source', `${size}-t${t}.png`)), shot, join(dir, `${size}-t${t}-diff.png`)))
        for (const a of await page.evaluate(() => document.getAnimations().map((a) => { const t = a.effect?.getTiming(); const el = a.effect?.target; return { key: (a.animationName ?? a.transitionProperty) + '|' + (el?.textContent?.trim().slice(0, 30) ?? ''), name: a.animationName ?? 'transition:' + a.transitionProperty, duration: t?.duration, delay: t?.delay } })))
          if (!anims.has(a.key)) anims.set(a.key, a)
      }
      await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
      r.motionFrames = frames.reduce((a, b) => a + b, 0) / frames.length
      const box = await movingBox(size)
      if (box) {
        const inBox = []
        for (const t of FRAMES)
          inBox.push(await visual(readFileSync(join(HERE, 'source', `${size}-t${t}.png`)), readFileSync(join(dir, `${size}-t${t}.png`)), join(dir, `${size}-t${t}-region-diff.png`), box))
        r.motionRegion = inBox.reduce((a, b) => a + b, 0) / inBox.length
        r.regionScores = inBox.map((f) => +f.toFixed(3))
        r.regionBox = box
      }
      r.frameScores = frames.map((f) => +f.toFixed(3))
      r.motionTiming = motionTiming(src.animations, [...anims.values()])
      await page.waitForTimeout(1500)
    } else {
      await page.goto(url)
      await page.waitForTimeout(300)
    }
    const shot = await page.screenshot({ path: join(dir, `${size}.png`) })
    r.visual = await visual(readFileSync(join(HERE, 'source', `${size}.png`)), shot, join(dir, `${size}-diff.png`))
    const got = await describePage(page)
    const ps = pairs(src.elements, got.elements)
    r.layout = ps.reduce((s, [a, b]) => s + (b ? iou(a.box, b.box) : 0), 0) / Math.max(1, ps.length)
    const have = new Set(got.texts.map(norm))
    r.content = src.texts.filter((t) => have.has(norm(t))).length / Math.max(1, src.texts.length)
    let same = 0, all = 0
    for (const [a, b] of ps) for (const k of STYLE_KEYS) { all++; if (b && sameStyle(k, a, b)) same++ }
    r.style = same / Math.max(1, all)
    r.missing = ps.filter(([, b]) => !b).map(([a]) => a.text ?? a.name)
    r.worstLayout = ps.filter(([, b]) => b).map(([a, b]) => [a.text ?? a.name, +iou(a.box, b.box).toFixed(2), a.box, b.box]).sort((x, y) => x[1] - y[1]).slice(0, 5)
    r.styleMisses = ps.filter(([, b]) => b).flatMap(([a, b]) => STYLE_KEYS.filter((k) => !sameStyle(k, a, b)).map((k) => `${(a.text ?? a.name).slice(0, 24)} ${k}: ${a.style[k]} → ${b.style[k]}`)).slice(0, 12)
    for (const k of ['visual', 'layout', 'content', 'style', 'motionTiming', 'motionFrames', 'motionRegion']) if (r[k] !== undefined) r[k] = +r[k].toFixed(3)
    r.pass = Object.entries(GATES).every(([k, g]) => r[k] === undefined || r[k] >= g)
    scores[build].sizes[size] = r
    await page.close()
  }
  scores[build].pass = Object.values(scores[build].sizes).every((s) => s.pass)
}
writeFileSync(join(HERE, 'scores.json'), JSON.stringify(scores, null, 1))
await browser.close()
for (const b of builds) {
  console.log(`\n${b}: ${scores[b].pass ? 'PASS' : 'FAIL'}`)
  for (const [size, s] of Object.entries(scores[b].sizes))
    console.log(`  ${size.padEnd(8)} ` + Object.keys(GATES).filter((k) => s[k] !== undefined).map((k) => `${k} ${s[k]}${s[k] < GATES[k] ? '✗' : ''}`).join('  '))
}
