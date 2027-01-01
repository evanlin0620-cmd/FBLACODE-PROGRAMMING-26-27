/**
 * App entry point (the Electron main process).
 * Opens the database, loads demo data on first run, registers the API,
 * and creates a locked-down window for the UI.
 */
import { app, BrowserWindow, dialog, Menu, shell } from 'electron'
import { join } from 'path'
import { pathToFileURL } from 'url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { openDb } from './db'
import { backfillSkills, migrateLegacyInstall } from './services/settings'
import { registerIpc } from './ipc'
import { logError } from './error-log'
import { rememberWindowState, restoreWindowState } from './window-state'

// Tests point this at a temp folder so they never touch real data.
// The app was called ServeHub; keep its data folder so renaming never strands an install's database.
app.setPath('userData', process.env.SERVEHUB_DATA_DIR || join(app.getPath('appData'), 'ServeHub'))

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    // The sizes are the page's, not the outer window's: the layout is built for at least 960x640 of content.
    useContentSize: true,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f6f2ea', // the default (light) page colour, so nothing else flashes before the first paint
    title: 'Turnout',
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true, // the UI can't reach into the preload script
      nodeIntegration: false, // the UI can't use Node (files, processes)
      sandbox: true
    }
  })

  restoreWindowState(mainWindow)
  rememberWindowState(mainWindow)

  mainWindow.on('ready-to-show', () => mainWindow.show())

  // Ctrl (Command on a Mac) with +, - or 0 changes the text size, by key name so the number pad and Shift both work.
  mainWindow.webContents.on('before-input-event', (event, { type, control, meta, alt, key }) => {
    if (type !== 'keyDown' || !(control || meta) || alt || !'+=-_0'.includes(key)) return
    event.preventDefault()
    const { webContents } = mainWindow
    const level = webContents.getZoomLevel() + ('-_'.includes(key) ? -0.5 : 0.5)
    // Each level is 20%. In the smallest window the layout holds up to level 2 (144%).
    webContents.setZoomLevel(key === '0' ? 0 : Math.min(2, Math.max(-1, level)))
  })

  // Links to websites open in the real browser, never inside the app.
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (details.url.startsWith('https://')) shell.openExternal(details.url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) event.preventDefault()
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/** True for the app's own pages (the dev server in development, the bundled file in production). */
function isAppUrl(url: string): boolean {
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (is.dev && devUrl && url.startsWith(devUrl)) return true
  // Only the bundled page itself, not any file:// page: a stray local HTML file must not get the API.
  // Decoded and lower-cased so drive-letter case or percent-encoding (spaces, accents in the install path) can't lock the app out.
  // A malformed %-sequence makes decodeURI throw; treat that as "not ours" so will-navigate still blocks it.
  try {
    return norm(url.split(/[?#]/)[0]!) === APP_PAGE
  } catch {
    return false
  }
}
const norm = (u: string): string => decodeURI(u).toLowerCase()
const APP_PAGE = norm(pathToFileURL(join(__dirname, '../renderer/index.html')).href)

process.on('uncaughtException', (err) => {
  logError('Unexpected error:', err)
})

// One window per data folder: a second copy would keep its own sign-in, even for an account the first one deleted.
if (!app.requestSingleInstanceLock()) app.exit()
app.on('second-instance', () => {
  const [win] = BrowserWindow.getAllWindows()
  if (win?.isMinimized()) win.restore()
  win?.focus()
})

app.whenReady().then(() => {
  electronApp.setAppUserModelId('org.servehub.app')
  // A Mac always shows a menu bar. The default one has Reload, developer tools and a zoom without our limits.
  if (process.platform === 'darwin')
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'fileMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]))
  app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))

  try {
    const db = openDb(join(app.getPath('userData'), 'servehub.db'))
    // A fresh install starts empty and opens on first-run setup; older installs were demo-seeded.
    migrateLegacyInstall(db)
    backfillSkills(db)
    registerIpc(db, isAppUrl)
  } catch (err) {
    dialog.showErrorBox(
      'Turnout could not start',
      `The database could not be opened.\n\n${String(err)}`
    )
    app.quit()
    return
  }

  createWindow()
})

// On a Mac too: left running, the app would reopen still signed in as the last person.
app.on('window-all-closed', () => app.quit())
