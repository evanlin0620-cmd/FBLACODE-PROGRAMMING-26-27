import { useEffect, useRef, useState } from 'react'
import { motionMs } from '@/lib/motion'

const decimals = (n: number): number => Math.min(2, (String(n).split('.')[1] ?? '').length)

/**
 * A figure that never just jumps. On the once-per-login entrance (`intro`) it counts up from zero, ease-out, so it
 * slows into the real number. After that, a change rolls only the digits that changed, like an odometer (see
 * `Odometer`). Screen readers get only the final value; with reduced motion it lands at once.
 */
export function CountUp({
  value,
  format,
  intro = false,
  delay = 0
}: {
  value: number
  format: (n: number) => string
  intro?: boolean
  delay?: number
}): React.JSX.Element {
  const [shown, setShown] = useState<number | null>(intro ? 0 : null)
  const target = useRef(value)
  useEffect(() => {
    target.current = value
  })

  useEffect(() => {
    if (!intro) return
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : motionMs('count-up')
    const t0 = performance.now() + delay
    let raf = 0
    const step = (now: number): void => {
      const p = duration ? Math.min(1, Math.max(0, (now - t0) / duration)) : 1
      const end = target.current
      if (p >= 1) return setShown(null) // counting done: hand over to the odometer
      setShown(Number((end * (1 - (1 - p) ** 4)).toFixed(decimals(end))))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // Once per mount: later changes roll instead of counting again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      {shown === null ? (
        <Odometer value={value} text={format(value)} />
      ) : (
        <span aria-hidden>{format(shown)}</span>
      )}
      <span className="sr-only">{format(value)}</span>
    </>
  )
}

/**
 * Digits that roll when the number changes: each changed digit slides out and the new one slides in, up when the
 * number grew and down when it shrank. Digits are matched from the right, so 9 → 10 rolls the units and adds a tens.
 * At rest only the current text is in the DOM. Hidden from screen readers: pair it with the plain value.
 */
export function Odometer({ value, text }: { value: number; text: string }): React.JSX.Element {
  const [last, setLast] = useState({ value, up: true })
  if (value !== last.value) setLast({ value, up: value > last.value })
  const chars = [...text]
  return (
    <span aria-hidden className="inline-flex tabular-nums">
      {chars.map((c, i) => (
        <RollChar key={chars.length - i} char={c} up={last.up} />
      ))}
    </span>
  )
}

function RollChar({ char, up }: { char: string; up: boolean }): React.JSX.Element {
  const [cur, setCur] = useState(char)
  const [old, setOld] = useState<string | null>(null)
  if (char !== cur) {
    // Reduced motion turns animations off, so the roll-out would never end and its digit would stay on top.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setOld(cur)
    setCur(char)
  }
  return (
    // Clipped only while a digit rolls: at rest it cut the tail off a comma.
    <span className={old === null ? 'relative inline-block' : 'relative inline-block overflow-y-clip'}>
      {old !== null && (
        <span
          key={`out-${old}`}
          className="absolute inset-x-0 top-0 animate-roll-out"
          style={{ '--roll': up ? '-100%' : '100%' } as React.CSSProperties}
          onAnimationEnd={() => setOld(null)}
        >
          {old}
        </span>
      )}
      <span
        key={cur}
        className={old !== null ? 'inline-block animate-roll-in' : 'inline-block'}
        style={{ '--roll': up ? '100%' : '-100%' } as React.CSSProperties}
      >
        {cur}
      </span>
    </span>
  )
}
