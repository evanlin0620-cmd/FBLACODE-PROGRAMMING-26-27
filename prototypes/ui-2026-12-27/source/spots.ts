import { spotsLabel as base } from '@/lib/format'

/** The app's own words for a shift's spots, with a comma where the app has a dot. */
export const spotsLabel = (...a: Parameters<typeof base>): string => base(...a).replace(' · ', ', ')
