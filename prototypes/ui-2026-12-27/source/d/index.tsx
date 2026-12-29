// PROTOTYPE variant D, "One thing at a time".
import './theme.css'
import type { ProtoVariant } from '../types'
import { pages as admin } from './admin'
import { Approve, CoordinatorHome } from './coordinator'
import { Find, Shift } from './find'
import { VolunteerHome } from './home'
import { pages as other } from './other'
import { Shell } from './shell'
import { Signup } from './signup'
import { pages as volunteer } from './volunteer'

const variant: ProtoVariant = {
  key: 'd',
  name: 'One thing at a time',
  Shell,
  pages: {
    '/dashboard': VolunteerHome,
    '/activities': Find,
    '/activities/:id': Shift,
    '/admin': CoordinatorHome,
    '/admin/approvals': Approve,
    '/signup': Signup,
    ...volunteer,
    ...admin,
    ...other
  }
}
export default variant
