// Shared by capture.mjs and compare.mjs, so the source and the builds are measured the same way.
export const SIZES = { desktop: [1280, 800], tablet: [768, 1024], mobile: [390, 844] }
/** Motion frames, in ms after the screen opens. */
export const FRAMES = [0, 250, 600, 1000, 1600, 2400, 3400, 4600, 6000]
/** Motion is replayed this many times slower while frames are taken, so screenshot latency barely shifts them. */
export const SLOW = 4

/** Every visible element worth matching: its text, box and the styles a viewer sees. */
export function describePage(page) {
  return page.evaluate(() => {
    const out = []
    const keep = ['color', 'backgroundColor', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'borderRadius', 'borderTopWidth', 'borderTopColor', 'boxShadow', 'opacity', 'textAlign', 'fontFeatureSettings']
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect()
      if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue
      if (el.closest('.sr-only, [aria-hidden="true"] .sr-only')) continue
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').replace(/\s+/g, ' ').trim()
      const control = /^(INPUT|BUTTON|TEXTAREA|SELECT|IMG|SVG|A|H1|H2|H3|LABEL)$/i.test(el.tagName)
      const painted = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.borderTopWidth !== '0px' || cs.boxShadow !== 'none'
      if (!own && !control && !painted) continue
      const style = {}
      for (const k of keep) style[k] = cs[k]
      out.push({
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute('role') ?? undefined,
        name: el.getAttribute('aria-label') ?? el.getAttribute('placeholder') ?? undefined,
        text: own.slice(0, 120) || undefined,
        box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        style
      })
    }
    const texts = [...new Set(out.filter((e) => e.text).map((e) => e.text))]
    return { scrollHeight: document.documentElement.scrollHeight, elements: out, texts }
  })
}
