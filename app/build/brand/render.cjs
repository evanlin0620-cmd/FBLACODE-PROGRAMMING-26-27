/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/explicit-function-return-type -- an Electron main script run on its own */
// Renders build/brand/turnout-icon.svg (turnout-icon-small.svg at 16 px) to the app icons with Electron's own Chromium (no other rasterizer needed):
// build/icon.png and resources/icon.png (512), build/icon.ico (16-256, PNG entries), build/icon.icns (128-1024).
// Run from app/: `npx electron build/brand/render.cjs` (after `node build/brand/make.mjs`).
const { app, BrowserWindow } = require('electron')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const root = join(__dirname, '../..')
const read = (name) => readFileSync(join(__dirname, name), 'utf8')
const icon = read('turnout-icon.svg')
const small = read('turnout-icon-small.svg')

// Draws the SVG onto a canvas at the exact size inside the page and returns the PNG bytes (keeps transparency).
async function render(win, size) {
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(size === 16 ? small : icon)
  const url = await win.webContents.executeJavaScript(`new Promise((ok, fail) => {
    const img = new Image(); img.onerror = fail
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = ${size}
      c.getContext('2d').drawImage(img, 0, 0, ${size}, ${size}); ok(c.toDataURL('image/png')) }
    img.src = ${JSON.stringify(src)} })`)
  return Buffer.from(url.split(',')[1], 'base64')
}

// ICO with PNG-compressed entries (Windows Vista and later read these).
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(pngs.length, 4)
  let offset = head.length
  pngs.forEach(([size, png], i) => {
    const e = 6 + 16 * i
    head.writeUInt8(size >= 256 ? 0 : size, e)
    head.writeUInt8(size >= 256 ? 0 : size, e + 1)
    head.writeUInt16LE(1, e + 4)
    head.writeUInt16LE(32, e + 6)
    head.writeUInt32LE(png.length, e + 8)
    head.writeUInt32LE(offset, e + 12)
    offset += png.length
  })
  return Buffer.concat([head, ...pngs.map(([, png]) => png)])
}

// ICNS with PNG entries: ic07 128, ic08 256, ic09 512, ic10 1024.
function icns(entries) {
  const chunks = entries.map(([type, png]) => {
    const h = Buffer.alloc(8)
    h.write(type, 0, 'ascii')
    h.writeUInt32BE(png.length + 8, 4)
    return Buffer.concat([h, png])
  })
  const body = Buffer.concat(chunks)
  const h = Buffer.alloc(8)
  h.write('icns', 0, 'ascii')
  h.writeUInt32BE(body.length + 8, 4)
  return Buffer.concat([h, body])
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false })
  await win.loadURL('about:blank')
  const png = {}
  for (const s of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) png[s] = await render(win, s)
  writeFileSync(join(root, 'build/icon.png'), png[512])
  writeFileSync(join(root, 'resources/icon.png'), png[512])
  writeFileSync(
    join(root, 'build/icon.ico'),
    ico([16, 24, 32, 48, 64, 128, 256].map((s) => [s, png[s]]))
  )
  writeFileSync(
    join(root, 'build/icon.icns'),
    icns([
      ['ic07', png[128]],
      ['ic08', png[256]],
      ['ic09', png[512]],
      ['ic10', png[1024]]
    ])
  )
  console.log('wrote build/icon.png, build/icon.ico, build/icon.icns, resources/icon.png')
  app.quit()
})
