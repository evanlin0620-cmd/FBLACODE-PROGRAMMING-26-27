/**
 * Motion timing compliance (app/DESIGN.md, "Motion timing"). Reads the renderer source and fails on:
 * - feedback: hover, press or focus feedback slower than 100ms
 * - page: a page transition (duration + delay) over 1000ms
 * - async: a mutation whose pending state never reaches the screen, or a query nothing waits on
 * - hardcoded: a motion duration, delay or curve written inline instead of a token from assets/main.css
 */
import { readdirSync, readFileSync, statSync } from 'fs'
import { join, relative } from 'path'
import { describe, expect, it } from 'vitest'

const SRC = join(__dirname, '../../src/renderer/src')
const CSS = readFileSync(join(SRC, 'assets/main.css'), 'utf8')

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []
  })
const code = files(SRC).map((p) => ({
  file: relative(SRC, p).replace(/\\/g, '/'),
  text: readFileSync(p, 'utf8')
}))

const ms = (v: string): number => (v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000)
/** `--name: 100ms` and `--name: var(--other)` declarations in main.css, resolved to milliseconds. */
const token = (name: string): number | undefined => {
  const m = CSS.match(new RegExp(`--${name}:\\s*([^;]+);`))
  if (!m) return undefined
  const v = m[1].trim()
  const ref = v.match(/^var\(--([\w-]+)\)$/)
  return ref ? token(ref[1]) : /^[\d.]+m?s$/.test(v) ? ms(v) : undefined
}
const durationToken = (name: string): number | undefined =>
  /^\d+$/.test(name) ? Number(name) : token(`transition-duration-${name}`)
// Tailwind's own default when the theme doesn't set one.
const defaultDuration = (): number => token('default-transition-duration') ?? 150

const isComment = (line: string): boolean => /^\s*(\/\/|\*|\/\*)/.test(line)
const literals = (line: string): string[] => line.match(/'[^']*'|"[^"]*"|`[^`]*`/g) ?? []

type Finding = string
const where = (file: string, i: number, what: string): Finding => `${file}:${i + 1} ${what}`

function feedback(): Finding[] {
  const out: Finding[] = []
  if (defaultDuration() > 100)
    out.push(`main.css --default-transition-duration is ${defaultDuration()}ms`)
  const fb = token('transition-duration-feedback')
  if (fb === undefined || fb > 100) out.push(`main.css --transition-duration-feedback is ${fb}ms`)
  for (const { file, text } of code)
    text.split('\n').forEach((line, i) => {
      if (isComment(line)) return
      for (const lit of literals(line)) {
        if (!/\btransition\b|\btransition-(?!none)/.test(lit)) continue
        if (!/(^|[\s'"`])(hover|active|focus|focus-visible|not-focus-visible:active):/.test(lit))
          continue
        // The duration that runs while hovering or pressing: a hover:/active: override, else the base, else the default.
        const all = [...lit.matchAll(/(?:^|\s|["'`])((?:[\w-]+:)*)duration-(\[[^\]]+\]|[\w-]+)/g)]
        for (const [, variants, name] of all) {
          if (variants && !/(hover|active|focus)/.test(variants)) continue
          const v = name.startsWith('[') ? ms(name.slice(1, -1)) : durationToken(name)
          if (v !== undefined && v > 100)
            out.push(where(file, i, `feedback ${variants}duration-${name} = ${v}ms`))
        }
        if (all.length === 0 && defaultDuration() > 100)
          out.push(where(file, i, `feedback uses the default ${defaultDuration()}ms`))
      }
    })
  return out
}

function page(): Finding[] {
  const out: Finding[] = []
  const anim = CSS.match(/--animate-page:\s*page\s+(\S+)\s+\S+\s*(\S+)?/)
  const total = anim ? ms(anim[1]) + (anim[2] && /m?s$/.test(anim[2]) ? ms(anim[2]) : 0) : NaN
  if (!(total <= 1000)) out.push(`main.css --animate-page totals ${total}ms`)
  const vt = CSS.slice(CSS.indexOf('::view-transition'))
  for (const m of vt.matchAll(/animation(?:-duration)?:\s*([^;]+);/g)) {
    const times = [...m[1].matchAll(/var\(--([\w-]+)\)|([\d.]+m?s)\b/g)]
      .map(([, ref, lit]) => (ref ? token(ref) : ms(lit)))
      .filter((n): n is number => n !== undefined)
    const sum = times.reduce((a, b) => a + b, 0)
    if (sum > 1000) out.push(`main.css view transition "${m[1].trim()}" totals ${sum}ms`)
  }
  const cap = token('view-transition-cap')
  if (cap === undefined || cap > 1000) out.push(`main.css --view-transition-cap is ${cap}ms`)
  return out
}

/** A mutation's busy state shown some other way than `x.pending`. */
const SHOWN_ELSEWHERE: Record<string, string> = {
  'pages/admin/activity.tsx create':
    'saved through `m`, the create-or-update mutation, whose m.pending drives Save',
  'pages/admin/activity.tsx update':
    'saved through `m`, the create-or-update mutation, whose m.pending drives Save',
  'pages/admin/approvals.tsx reopen': 'runs through `m`, review or reopen, whose m.pending drives the button',
  'pages/welcome.tsx load': 'the role button reads "Opening…" while it runs (the `opening` state)',
  'pages/welcome.tsx login': 'the same button, straight after `load`',
  'pages/notifications.tsx mark': 'opening a row is instant; marking it read happens behind it'
}

function async_(): Finding[] {
  const out: Finding[] = []
  for (const { file, text } of code) {
    for (const [, name] of text.matchAll(/const (\w+) = useMutation\(/g))
      if (!new RegExp(`\\b${name}\\.pending\\b`).test(text) && !SHOWN_ELSEWHERE[`${file} ${name}`])
        out.push(`${file} async: ${name} (useMutation) never shows ${name}.pending`)
    for (const [, name] of text.matchAll(/const (\w+) = useQuery\(/g))
      if (!new RegExp(`query=\\{${name}\\}|\\b${name}\\.(loading|data)\\b`).test(text))
        out.push(`${file} async: ${name} (useQuery) has no loading state`)
  }
  return out
}

function hardcoded(): Finding[] {
  const out: Finding[] = []
  for (const { file, text } of code)
    text.split('\n').forEach((line, i) => {
      if (isComment(line)) return
      for (const lit of literals(line))
        for (const [cls] of lit.matchAll(
          /(?:[\w-]+:)*(?:duration|delay)-(?:\d+|\[[^\]]+\])|ease-(?:\[[^\]]+\]|in-out|in|out|linear)\b/g
        ))
          out.push(where(file, i, `hardcoded class ${cls}`))
      if (
        /(animation|transition)(Delay|Duration)\s*:[^,}]*\d\s*m?s?\b/.test(line) &&
        !/var\(--/.test(line)
      )
        out.push(where(file, i, 'hardcoded inline animation/transition timing'))
      if (
        /\b\w*(?:[dD]elay|[dD]uration)\s*[=:]\s*\{?[^;,}]*\b[1-9]\d*\b/.test(line) &&
        !/var\(--|step\(|motionMs\(/.test(line)
      )
        out.push(where(file, i, 'hardcoded motion delay/duration value'))
      if (/setTimeout\([^]*,\s*[^,)]*\b[1-9]\d*\s*\)/.test(line))
        out.push(where(file, i, 'hardcoded setTimeout wait'))
    })
  // CSS: every duration or delay outside a token declaration, ignoring the reduced-motion 0.01ms.
  CSS.split('\n').forEach((line, i) => {
    if (/^\s*--/.test(line) || isComment(line)) return
    for (const [v] of line.matchAll(/(?<![\w.-])\d*\.?\d+m?s\b/g))
      if (ms(v) >= 1) out.push(`main.css:${i + 1} hardcoded ${v}`)
  })
  return out
}

describe('motion timing', () => {
  it('feedback is 100ms or less', () => expect(feedback()).toEqual([]))
  it('page transitions finish within 1000ms', () => expect(page()).toEqual([]))
  it('every async action shows that it is working', () => expect(async_()).toEqual([]))
  it('no motion timing is hardcoded', () => expect(hardcoded()).toEqual([]))
})
