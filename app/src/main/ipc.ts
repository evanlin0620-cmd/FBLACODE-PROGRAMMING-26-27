/**
 * The IPC router: the only door between the UI and the backend.
 *
 * The UI sends ('api', name, input). This file looks up the handler for that
 * name, runs it with the logged-in session, and always answers with a Result:
 * { ok: true, data } or { ok: false, error }. Expected problems (AppError) become
 * friendly messages; anything unexpected is logged and the UI gets a generic one.
 * Role checks happen inside each service, so this file can't forget one.
 */
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ApiMap, ApiName } from '@shared/api'
import { AppError } from '@shared/errors'
import type { BackupSummary, Result, SessionUser } from '@shared/types'
import { toStamp } from '@shared/time'
import type { Db } from './db'
import { seedDemo } from './db/seed'
import { logError } from './error-log'
import type { Ctx } from './services/context'
import { requireAdmin } from './services/context'
import * as account from './services/account'
import * as activities from './services/activities'
import * as auth from './services/auth'
import * as backup from './services/backup'
import * as hours from './services/hours'
import * as log from './services/log'
import * as profiles from './services/profiles'
import * as reports from './services/reports'
import * as settings from './services/settings'
import * as signups from './services/signups'

type Handlers = { [K in ApiName]: (ctx: Ctx, input: ApiMap[K]['in']) => ApiMap[K]['out'] | Promise<ApiMap[K]['out']> }

/** The one logged-in user for this window. Kept in the main process, where the UI can't edit it. */
let session: SessionUser | null = null

/** The backup file picked last, waiting for a yes. Kept here so the UI can't name a file to open. */
let picked: { path: string; summary: BackupSummary } | null = null
/** Where a restore keeps what it replaced. */
const copiesDir = (): string => join(app.getPath('userData'), 'backups')

async function saveFile(defaultName: string, filters: Electron.FileFilter[], write: (path: string) => void | Promise<void>): Promise<{ saved: boolean; path?: string }> {
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showSaveDialog(win, { defaultPath: defaultName, filters })
    : await dialog.showSaveDialog({ defaultPath: defaultName, filters })
  if (result.canceled || !result.filePath) return { saved: false }
  await write(result.filePath)
  return { saved: true, path: result.filePath }
}

const handlers: Handlers = {
  'auth.me': () => session,
  'auth.login': (ctx, input) => {
    session = auth.login(ctx, input)
    if (session.role === 'volunteer') {
      try {
        signups.remindUpcoming({ ...ctx, user: session })
      } catch (err) {
        logError('remindUpcoming failed', err) // a reminder must never block sign-in
      }
    }
    return session
  },
  'auth.signup': (ctx, input) => (session = auth.signup(ctx, input)),
  'auth.logout': () => {
    session = null
    return null
  },
  'auth.createAdmin': (ctx, input) => auth.createAdmin(ctx, input),

  'account.update': (ctx, input) => (session = account.updateAccount(ctx, input)),
  'account.password': (ctx, input) => {
    account.changePassword(ctx, input)
    return null
  },

  'setup.status': (ctx) => settings.setupStatus(ctx),
  'setup.create': (ctx, input) => (session = settings.createOrganization(ctx, input)),
  'setup.example': (ctx) => settings.loadExample(ctx),

  'activities.preview': (ctx) => activities.previewActivities(ctx),
  'activities.list': (ctx, f) => activities.listActivities(ctx, f),
  'activities.get': (ctx, id) => activities.getActivity(ctx, id),
  'activities.create': (ctx, data) => activities.createActivity(ctx, data),
  'activities.update': (ctx, { id, data }) => activities.updateActivity(ctx, id, data),
  'activities.cancel': (ctx, id) => activities.cancelActivity(ctx, id),
  'activities.delete': (ctx, id) => {
    activities.deleteActivity(ctx, id)
    return null
  },
  'activities.roster': (ctx, id) => activities.roster(ctx, id),

  'signups.join': (ctx, { activityId, plan }) => signups.signUp(ctx, activityId, plan),
  'signups.cancel': (ctx, id) => {
    signups.cancelSignup(ctx, id)
    return null
  },
  'signups.mine': (ctx) => signups.mySignups(ctx),
  'signups.calendar': (ctx, id) => {
    const file = signups.calendarFile(ctx, id) // ownership check before the dialog opens
    return saveFile(file.name, [{ name: 'Calendar event', extensions: ['ics'] }], (path) => writeFileSync(path, file.text, 'utf8'))
  },

  'hours.log': (ctx, input) => hours.logHours(ctx, input),
  'hours.change': (ctx, input) => {
    hours.changeHours(ctx, input)
    return null
  },
  'hours.withdraw': (ctx, id) => {
    hours.withdrawHours(ctx, id)
    return null
  },
  'hours.mine': (ctx) => hours.myHours(ctx),
  'hours.loggable': (ctx) => hours.loggableShifts(ctx),
  'hours.forReview': (ctx, status) => hours.hoursForReview(ctx, status),
  'hours.review': (ctx, input) => hours.reviewHours(ctx, input),
  'hours.undoApproval': (ctx, input) => {
    hours.undoApproval(ctx, input)
    return null
  },
  'hours.reopen': (ctx, input) => {
    hours.reopenHours(ctx, input)
    return null
  },

  'skills.list': (ctx) => profiles.listSkills(ctx),
  'profile.get': (ctx) => profiles.getMyProfile(ctx),
  'profile.update': (ctx, input) => {
    const profile = profiles.updateMyProfile(ctx, input)
    if (session) session = { ...session, fullName: profile.fullName } // so the sidebar, greeting and menu show the new name
    return profile
  },
  'volunteers.search': (ctx, input) => profiles.searchVolunteers(ctx, input),
  'volunteers.suggest': (ctx, id) => profiles.suggestVolunteers(ctx, id),
  'volunteers.invite': (ctx, input) => {
    profiles.inviteVolunteer(ctx, input)
    return null
  },
  'volunteers.add': (ctx, input) => auth.addVolunteer(ctx, input),
  'volunteers.resetPassword': (ctx, input) => {
    account.resetVolunteerPassword(ctx, input)
    return null
  },
  'volunteers.get': (ctx, id) => profiles.getVolunteer(ctx, id),

  'dashboard.volunteer': (ctx) => reports.volunteerDashboard(ctx),
  'dashboard.impact': (ctx) => reports.impactStats(ctx),
  'reports.hours': (ctx, f) => reports.hoursReport(ctx, f),
  'reports.exportCsv': (ctx, f) => {
    const report = reports.hoursReport(ctx, f) // runs the admin check before any dialog opens
    return saveFile(`hours-report-${ctx.now().slice(0, 10)}.csv`, [{ name: 'CSV', extensions: ['csv'] }], (path) =>
      writeFileSync(path, '﻿' + reports.reportToCsv(report), 'utf8')
    )
  },
  'reports.savePdf': (ctx, { suggestedName }) => {
    if (!ctx.user) throw new AppError('UNAUTHORIZED', 'Please log in to continue.')
    const safeName = suggestedName.replace(/[^\w.-]+/g, '-').slice(0, 80) || 'document'
    // Prints whatever the window is showing (a report or a certificate) to a PDF file.
    return saveFile(`${safeName}.pdf`, [{ name: 'PDF', extensions: ['pdf'] }], async (path) => {
      const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
      const background = win.getBackgroundColor()
      // Paper is white: print in the light theme even when the app is dark, then restore it.
      const unDark = "document.documentElement.classList.contains('dark') && (document.documentElement.classList.remove('dark'), true)"
      const wasDark = (await win.webContents.executeJavaScript(unDark)) === true
      try {
        // Chromium paints the window background outside the document margins.
        win.setBackgroundColor('#ffffff')
        writeFileSync(path, await win.webContents.printToPDF({ printBackground: true, pageSize: 'Letter' }))
      } finally {
        win.setBackgroundColor(background)
        if (wasDark) await win.webContents.executeJavaScript("document.documentElement.classList.add('dark')")
      }
    })
  },
  'certificates.issue': (ctx, volunteerId) => reports.issueCertificate(ctx, volunteerId),
  'certificates.verify': (ctx, code) => reports.verifyCertificate(ctx, code),

  'notifications.mine': (ctx) => log.myNotifications(ctx),
  'notifications.markRead': (ctx, ids) => {
    log.markRead(ctx, ids)
    return null
  },
  'notifications.outbox': (ctx, q) => log.outbox(ctx, q),
  'audit.list': (ctx) => log.listAudit(ctx),

  'org.get': (ctx) => settings.orgName(ctx),
  'org.update': (ctx, input) => settings.setOrgName(ctx, input),
  'org.contact': (ctx) => settings.getContact(ctx),
  'org.setContact': (ctx, input) => settings.setContact(ctx, input),

  'backup.save': (ctx) => {
    const name = backup.backupName(ctx) // runs the admin check before the dialog opens
    return saveFile(name, [backup.BACKUP_FILTER], (path) => backup.saveBackup(ctx, path))
  },
  'backup.pick': async (ctx) => {
    backup.requireRestore(ctx) // before the dialog opens
    picked = null
    const options: Electron.OpenDialogOptions = { properties: ['openFile'], filters: [backup.BACKUP_FILTER, { name: 'All files', extensions: ['*'] }] }
    const win = BrowserWindow.getFocusedWindow()
    const { canceled, filePaths } = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
    const path = filePaths[0]
    if (canceled || !path) return null
    const summary = backup.readBackup(ctx, path)
    picked = { path, summary }
    return { ...summary, copiesDir: settings.setupStatus(ctx).needed ? null : copiesDir() }
  },
  'backup.restore': (ctx) => {
    if (!picked) throw new AppError('CONFLICT', 'Pick a backup file first.')
    const { orgName } = backup.restoreBackup(ctx, picked.path, picked.summary, copiesDir())
    picked = null
    session = null // the accounts are the backup's now
    return { orgName }
  },

  'demo.reset': (ctx) => {
    requireAdmin(ctx)
    if (!settings.setupStatus(ctx).example) throw new AppError('FORBIDDEN', 'Demo data can only be reset in the example organization.')
    seedDemo(ctx.db)
    session = null // everyone's ids changed, so log out
    return null
  }
}

export function registerIpc(db: Db, isTrustedSender: (url: string) => boolean): void {
  ipcMain.handle('api', async (event, name: string, input: unknown): Promise<Result<unknown>> => {
    // Only answer the app's own window, never some other page that got loaded.
    if (!event.senderFrame || !isTrustedSender(event.senderFrame.url)) {
      return { ok: false, error: { code: 'FORBIDDEN', message: 'Request blocked.' } }
    }
    const handler = (handlers as Record<string, (ctx: Ctx, input: unknown) => unknown>)[name]
    if (!handler) return { ok: false, error: { code: 'NOT_FOUND', message: `Unknown action: ${name}` } }

    const ctx: Ctx = { db, user: session, now: () => toStamp(new Date()) }
    try {
      return { ok: true, data: await handler(ctx, input) }
    } catch (err) {
      if (err instanceof AppError) {
        return { ok: false, error: { code: err.code, message: err.message, fields: err.fields } }
      }
      logError(`[api] ${name} failed:`, err)
      return { ok: false, error: { code: 'INTERNAL', message: 'Something went wrong on our side. Your data is safe. Please try again.' } }
    }
  })
}
