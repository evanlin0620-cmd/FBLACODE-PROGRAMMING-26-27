import type { ProtoVariant } from '../types'
import { Shell } from './shell'
import { Activities } from './shifts'
import { Home, Impact } from './home'
import { Directory, Approvals } from './people'
import { pages as volunteer } from './volunteer'
import { pages as admin } from './admin'
import { pages as other } from './other'
import './theme.css'

const variant: ProtoVariant = {
  key: 'b', name: 'Workbench', Shell,
  pages: {
    '/dashboard': Home, '/activities': Activities,
    '/admin': Impact, '/admin/activities': Activities,
    '/admin/approvals': Approvals, '/admin/volunteers': Directory,
    ...volunteer, ...admin, ...other
  }
}
export default variant
