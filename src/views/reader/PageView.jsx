import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { StickyNote } from 'lucide-react'
import ClaudeMD from '../../components/ClaudeMD'
import { textIndex, locate, offsetsToRange, register, unregister, supported } from '../../lib/highlights'

const same = (a, b) => a.length === b.length && a.every((x, i) => x.id === b[i].id && Math.abs(x.top - b[i].top) < 1)

/**
 * Una pagina del libro: renderizza il sorgente e "dipinge" le evidenziazioni
 * (senza modificare il DOM) aggiornandole quando il contenuto cambia.
 */
function PageView({ docId, page, highlights, focusHl, flash, onNoteClick }) {
  const ref = useRef(null)
  const [markers, setMarkers] = useState([])
  const didFocus = useRef(null)
  const regKey = `${docId}:${page.index}`

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    let raf
    const run = () => {
      const idx = textIndex(root)
      const base = root.getBoundingClientRect()
      const list = [], mk = []
      for (const h of highlights) {
        const loc = locate(idx, h)
        if (!loc) continue
        const range = offsetsToRange(idx, loc.start, loc.end)
        if (!range) continue
        list.push({ id: h.id, range, color: h.color, style: h.style })
        if (h.note) {
          const r = range.getClientRects()[0]
          if (r) mk.push({ id: h.id, top: r.top - base.top + r.height / 2 - 14 })
        }
        if (focusHl === h.id && didFocus.current !== h.id) {
          didFocus.current = h.id
          const r = range.getBoundingClientRect()
          window.scrollTo({ top: window.scrollY + r.top - window.innerHeight / 3, behavior: 'smooth' })
        }
      }
      register(regKey, list)
      setMarkers((m) => (same(m, mk) ? m : mk))
    }
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run) }
    schedule()
    const mo = new MutationObserver(schedule)
    mo.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-open', 'data-flip', 'hidden'] })
    const ro = new ResizeObserver(schedule)
    ro.observe(root)
    return () => { mo.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); unregister(regKey) }
  }, [regKey, highlights, focusHl, page.source])

  // evidenzia temporaneamente un termine cercato
  useEffect(() => {
    if (!flash || !supported) return
    const t = setTimeout(() => {
      const root = ref.current; if (!root) return
      const idx = textIndex(root)
      const low = idx.text.toLowerCase(), term = flash.toLowerCase()
      const ranges = []
      let i = low.indexOf(term)
      while (i >= 0 && ranges.length < 50) { const r = offsetsToRange(idx, i, i + term.length); r && ranges.push(r); i = low.indexOf(term, i + term.length) }
      if (!ranges.length) return
      CSS.highlights.set('hl-search', new Highlight(...ranges))
      const r = ranges[0].getBoundingClientRect()
      window.scrollTo({ top: window.scrollY + r.top - window.innerHeight / 3, behavior: 'smooth' })
    }, 120)
    const clear = setTimeout(() => CSS.highlights.delete('hl-search'), 4000)
    return () => { clearTimeout(t); clearTimeout(clear); CSS.highlights.delete('hl-search') }
  }, [flash, page.index])

  return (
    <div className="relative">
      <div ref={ref} data-page-root={page.index} data-doc={docId}>
        <ClaudeMD source={page.source} />
      </div>
      {markers.map((m) => (
        <button key={m.id} className="note-marker no-print" style={{ top: m.top }} onClick={() => onNoteClick?.(m.id)} title="Apri nota">
          <StickyNote size={14} />
        </button>
      ))}
    </div>
  )
}

export default memo(PageView)
