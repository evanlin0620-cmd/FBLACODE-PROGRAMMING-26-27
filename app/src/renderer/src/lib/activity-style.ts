import { BookOpen, Dog, HandHeart, HeartPulse, Leaf, PartyPopper, PiggyBank, Utensils, type LucideIcon } from 'lucide-react'
import type { ActivityType } from '@shared/types'

/**
 * Each activity type has one colour and one mark, so a shift is recognisable from the corner of a card.
 * Earthy, poster-like tints that sit on the Community Hall paper. Every tint keeps white text at 4.5:1 or better;
 * the bands look the same in light and dark.
 */
export const TYPE_STYLE: Record<ActivityType, { tint: string; Icon: LucideIcon }> = {
  'Food Bank': { tint: '#984726', Icon: Utensils },
  Tutoring: { tint: '#434f94', Icon: BookOpen },
  Environmental: { tint: '#366847', Icon: Leaf },
  'Animal Care': { tint: '#79571f', Icon: Dog },
  'Senior Care': { tint: '#73477d', Icon: HandHeart },
  Fundraising: { tint: '#953c53', Icon: PiggyBank },
  'Event Support': { tint: '#385f78', Icon: PartyPopper },
  Health: { tint: '#196973', Icon: HeartPulse }
}

/** The tint as a bar or a dot: same hue, lifted to --tint-min on dark surfaces, where the raw tint would sink in. */
export const typeInk = (type: ActivityType): string =>
  `oklch(from ${TYPE_STYLE[type].tint} max(l, var(--tint-min)) c h)`

/** The band's background: the tint, darkening toward the bottom corner. */
export const typeGradient = (type: ActivityType): string => {
  const { tint } = TYPE_STYLE[type]
  return `linear-gradient(160deg, ${tint}, color-mix(in srgb, ${tint} 65%, black))`
}
