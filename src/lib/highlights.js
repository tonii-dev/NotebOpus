// Evidenziazioni senza toccare il DOM, tramite la CSS Custom Highlight API.
// Ogni evidenziazione è ancorata al testo (citazione + prefisso + suffisso),
// quindi sopravvive anche se modifichi il file sorgente.

const SKIP = '.katex-mathml, [data-nohl], button, .cmd-face-hint, .cmd-face-label, .cmd-code-bar, .cmd-explanation-label, .note-marker, .cmd-option-mark'

export const supported = typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined'

export function textIndex(root) {
  const entries = []
  let text = ''
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  })
  let n
  while ((n = walker.nextNode())) {
    const v = n.nodeValue
    if (!v) continue
    entries.push({ node: n, start: text.length, end: text.length + v.length })
    text += v
  }
  return { entries, text }
}

function pointToOffset(idx, container, offset) {
  if (container.nodeType === Node.TEXT_NODE) {
    const e = idx.entries.find((x) => x.node === container)
    if (e) return e.start + Math.min(offset, e.end - e.start)
  }
  const r = document.createRange()
  try { r.setStart(container, offset) } catch { return null }
  for (const e of idx.entries) {
    if (r.comparePoint(e.node, 0) >= 0 || r.comparePoint(e.node, e.node.length) >= 0) {
      if (r.comparePoint(e.node, 0) >= 0) return e.start
      // il punto cade dentro il nodo (caso raro per nodi non testuali)
      return e.start
    }
  }
  return idx.text.length
}

export function rangeToOffsets(idx, range) {
  const start = pointToOffset(idx, range.startContainer, range.startOffset)
  const end = pointToOffset(idx, range.endContainer, range.endOffset)
  if (start == null || end == null || end <= start) return null
  return { start, end }
}

export function offsetsToRange(idx, start, end) {
  const a = idx.entries.find((e) => start >= e.start && start < e.end)
  const b = idx.entries.find((e) => end > e.start && end <= e.end)
  if (!a || !b) return null
  const r = document.createRange()
  r.setStart(a.node, start - a.start)
  r.setEnd(b.node, end - b.start)
  return r
}

export function anchorFrom(idx, start, end) {
  return {
    text: idx.text.slice(start, end),
    prefix: idx.text.slice(Math.max(0, start - 48), start),
    suffix: idx.text.slice(end, end + 48),
  }
}

function commonSuffix(a, b) { let i = 0; while (i < a.length && i < b.length && a[a.length - 1 - i] === b[b.length - 1 - i]) i++; return i }
function commonPrefix(a, b) { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i }

/** Trova la posizione migliore della citazione nel testo corrente. */
export function locate(idx, h) {
  if (!h.text) return null
  let best = null, bestScore = -1, from = 0
  for (;;) {
    const i = idx.text.indexOf(h.text, from)
    if (i < 0) break
    const s = commonSuffix(idx.text.slice(Math.max(0, i - 48), i), h.prefix || '') +
      commonPrefix(idx.text.slice(i + h.text.length, i + h.text.length + 48), h.suffix || '')
    if (s > bestScore) { bestScore = s; best = { start: i, end: i + h.text.length } }
    from = i + 1
  }
  return best
}

/* ───── registro globale (più pagine possono essere montate) ───── */
const registry = new Map() // key -> [{ id, range, color, style }]
let focusId = null

export function register(key, list) { registry.set(key, list); flush() }
export function unregister(key) { registry.delete(key); flush() }
export function setFocus(id) { focusId = id; flush() }

function flush() {
  if (!supported) return
  const groups = {}
  for (const list of registry.values()) {
    for (const h of list) {
      const name = h.id === focusId ? 'hl-focus' : `hl-${h.style === 'underline' ? 'u-' : ''}${h.color}`
      ;(groups[name] ??= []).push(h.range)
    }
  }
  ;[...CSS.highlights.keys()].forEach((k) => k.startsWith('hl-') && !groups[k] && CSS.highlights.delete(k))
  Object.entries(groups).forEach(([k, ranges]) => CSS.highlights.set(k, new Highlight(...ranges)))
}

function caretAt(x, y) {
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y)
    return p && { node: p.offsetNode, offset: p.offset }
  }
  if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y)
    return r && { node: r.startContainer, offset: r.startOffset }
  }
  return null
}

/** Restituisce l'id dell'evidenziazione sotto il punto (x, y), se c'è. */
export function hitTest(x, y) {
  const c = caretAt(x, y)
  if (!c) return null
  for (const list of registry.values()) {
    for (const h of list) {
      try {
        if (h.range.isPointInRange(c.node, c.offset)) {
          // verifica che il punto sia davvero sopra il rettangolo del testo
          const rects = [...h.range.getClientRects()]
          if (rects.some((r) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2)) return h.id
        }
      } catch { /* range non valido */ }
    }
  }
  return null
}
