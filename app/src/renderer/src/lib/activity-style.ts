import { BookOpen, Dog, HandHeart, HeartPulse, Leaf, PartyPopper, PiggyBank, Utensils, type LucideIcon } from 'lucide-react'
import type { ActivityType } from '@shared/types'

/** Each activity type has one mark. Its colour is set by `data-activity` in main.css ("Flyer colours"). */
export const TYPE_STYLE: Record<ActivityType, { Icon: LucideIcon }> = {
  'Food Bank': { Icon: Utensils },
  Tutoring: { Icon: BookOpen },
  Environmental: { Icon: Leaf },
  'Animal Care': { Icon: Dog },
  'Senior Care': { Icon: HandHeart },
  Fundraising: { Icon: PiggyBank },
  'Event Support': { Icon: PartyPopper },
  Health: { Icon: HeartPulse }
}
