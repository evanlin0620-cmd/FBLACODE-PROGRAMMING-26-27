// PROTOTYPE variant G. The rules are in LANGUAGE.md.
import '@fontsource/allo/800.css'
import './theme.css'
import type { ProtoVariant } from '../types'
import { pages as admin } from './admin'
import { pages as other } from './other'
import { Shell } from './shell'
import { pages as volunteer } from './volunteer'

const variant: ProtoVariant = {
  key: 'g',
  name: 'In the hand',
  Shell,
  pages: { ...volunteer, ...admin, ...other }
}
export default variant
