// PROTOTYPE (throwaway): picks the variant and draws the switcher.
/* eslint-disable react-refresh/only-export-components */
import { useEffect } from 'react'
import c from '@proto/c'
import e from '@proto/e'
import f from '@proto/f'
import g from '@proto/g'
import type { ProtoVariant } from './types'

const variants = [c, e, f, g].filter((v): v is ProtoVariant => v !== null)
const wanted = new URLSearchParams(location.search).get('variant')
export const proto: ProtoVariant | null = variants.find((v) => v.key === wanted) ?? null
// Set before first paint; dialogs portal to <body>, so the scope has to sit this high.
if (proto) document.documentElement.dataset.proto = proto.key

export function Switcher(): React.JSX.Element {
  const keys = ['', ...variants.map((v) => v.key)]
  const go = (step: number): void => {
    const url = new URL(location.href)
    const next = keys[(keys.indexOf(proto?.key ?? '') + step + keys.length) % keys.length]
    if (next) url.searchParams.set('variant', next)
    else url.searchParams.delete('variant')
    location.assign(url)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault()
        go(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <div role="group" aria-label="Prototype switcher" data-print-hide data-proto-switcher className="fixed bottom-3 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-fuchsia-700 px-2 py-1 font-[system-ui] text-xs text-white shadow-lg">
      <button type="button" aria-label="Previous design (Alt+Left)" className="px-2 py-1" onClick={() => go(-1)}>←</button>
      <span className="whitespace-nowrap">{proto ? `${proto.key.toUpperCase()} · ${proto.name}` : 'A · Current'}</span>
      <button type="button" aria-label="Next design (Alt+Right)" className="px-2 py-1" onClick={() => go(1)}>→</button>
    </div>
  )
}
