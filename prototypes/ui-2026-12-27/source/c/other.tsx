/** PROTOTYPE variant C: shared routes. Sign-up and setup sit on the Door; help, notifications and account are in the frame. */
import type { ProtoVariant } from '../types'
import { AccountPage } from './other-account'
import { Login } from './core/login'
import { HelpPage } from './other-help'
import { NotificationsPage } from './other-notifications'
import { SignupPage, WelcomePage } from './other-auth'

export const pages: ProtoVariant['pages'] = {
  '/login': Login,
  '/signup': SignupPage,
  '/welcome': WelcomePage,
  '/help': HelpPage,
  '/notifications': NotificationsPage,
  '/account': AccountPage
}
