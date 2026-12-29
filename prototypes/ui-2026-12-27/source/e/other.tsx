/** PROTOTYPE variant E: shared routes. Sign-up has its own frame, sign-in and setup share the Door; the rest is in the shell. */
import type { ProtoVariant } from '../types'
import { AccountPage } from './other-account'
import { Login } from './core/login'
import { HelpPage } from './other-help'
import { NotificationsPage } from './other-notifications'
import { SignupPage } from './core/signup'
import { WelcomePage } from './other-auth'

export const pages: ProtoVariant['pages'] = {
  '/login': Login,
  '/signup': SignupPage,
  '/welcome': WelcomePage,
  '/help': HelpPage,
  '/notifications': NotificationsPage,
  '/account': AccountPage
}
