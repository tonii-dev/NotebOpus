import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Check, Bookmark, ChevronRight, Copy, StickyNote, Trash2, Underline, X, Download, Highlighter, FileText, Minus, Plus, Rows3, BookOpenText } from 'lucide-react'
import { useStore, getBook, downloadText } from '../../store'
import { HL_COLORS } from '../../lib/format'

const COLORS = HL_COLORS.filter((c) => c !== 'red')

/* ───────── Indice ───────── */
export function Toc({ notebook, docId, current, onGo }) {
  const docs = useStore((s) => s.docs)
  const progress = useStore((s) => s.progress)
  const bookmarks = useStore((s) => s.bookmarks)
  const [openDocs, setOpenDocs] = useState({ [docId]: true })
  useEffect(() => setOpenDocs((o) => ({ ...o, [docId]: true })), [docId])
  const activeRef = useRef(null)
  useEffect(() => { activeRef.current?.scrollIntoView({ block: 'nearest' }) }, [current, docId])

  return (
    <nav className="text-sm">
      {notebook.docIds.map((id, di) => {
        const book = getBook(docs[id]); if (!book) return null
        const isCur = id === docId
        const max = progress[id]?.maxPage ?? -1
        const bm = bookmarks[id] || []
        const open = openDocs[id]
        const multi = notebook.docIds.length > 1
        return (
          <div key={id} className="mb-2">
            {multi && (
              <button onClick={() => setOpenDocs((o) => ({ ...o, [id]: !o[id] }))}
                className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left font-semibold ${isCur ? 'text-ink' : 'text-ink-2'} hover:bg-surface-2`}>
                <ChevronRight size={14} className="transition-transform shrink-0" style={{ transform: open ? 'rotate(90deg)' : 'none' }} />
                <span className="text-base leading-none">{book.meta.icon || '📄'}</span>
                <span className="truncate flex-1">{book.meta.title}</span>
                <span className="text-[10px] text-muted tabular-nums">{Math.round(((max + 1) / book.pages.length) * 100)}%</span>
              </button>
            )}
            {(open || !multi) && (
              <div className={multi ? 'ml-3 pl-2 border-l border-line' : ''}>
                {book.chapters.map((ch, ci) => (
                  <div key={ci} className="mt-1">
                    {ch.title !== '—' && ch.pages.length > 1 && (
                      <div className="px-2 pt-3 pb-1 text-[10px] font-bold uppercase tracking-[.14em] text-muted">{ch.title}</div>
                    )}
                    {ch.pages.map((pi) => {
                      const p = book.pages[pi]
                      const active = isCur && pi === current
                      return (
                        <button key={pi} ref={active ? activeRef : null} onClick={() => onGo(id, pi)}
                          className={`group w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition ${active ? 'bg-accent-soft text-accent font-semibold' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}>
                          <span className={`size-4 shrink-0 rounded-full grid place-items-center text-[9px] ${pi <= max ? 'bg-accent/15 text-accent' : 'border border-line'}`}>
                            {pi <= max && <Check size={10} strokeWidth={3} />}
                          </span>
                          <span className={`truncate flex-1 ${p.level === 1 ? 'font-medium' : ''} ${p.level >= 2 && ch.pages.length > 1 ? 'pl-1' : ''}`}>{p.title}</span>
                          {bm.includes(pi) && <Bookmark size={12} className="text-accent shrink-0" fill="currentColor" />}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
            {multi && di < notebook.docIds.length - 1 && !open && <div className="h-px" />}
          </div>
        )
      })}
    </nav>
  )
}

/* ───────── Pannello evidenziazioni ───────── */
export function HighlightsPanel({ docId, book, onGo, onClose }) {
  const all = useStore((s) => s.highlights)
  const { removeHighlight } = useStore.getState()
  const [filter, setFilter] = useState(null)
  const list = useMemo(() => Object.values(all).filter((h) => h.docId === docId && (!filter || (filter === 'note' ? h.note : h.color === filter)))
    .sort((a, b) => a.page - b.page || a.createdAt - b.createdAt), [all, docId, filter])

  const exportMd = () => {
    const lines = [`# Evidenziazioni — ${book.meta.title}`, '']
    let lastPage = -1
    list.forEach((h) => {
      if (h.page !== lastPage) { lines.push(`## ${book.pages[h.page]?.title ?? 'Pagina ' + (h.page + 1)}`, ''); lastPage = h.page }
      lines.push(`> ${h.text.replace(/\n/g, ' ')}`, '')
      if (h.note) lines.push(`**Nota:** ${h.note}`, '')
    })
    downloadText(`Evidenziazioni - ${book.meta.title}.md`, lines.join('\n'))
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-4 h-14 border-b border-line shrink-0">
        <div className="font-semibold flex items-center gap-2"><Highlighter size={16} className="text-accent" /> Evidenziazioni</div>
        <div className="flex">
          <button className="icon-btn" onClick={exportMd} title="Esporta in Markdown" disabled={!list.length}><Download size={16} /></button>
          <button className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>
      </div>
      <div className="flex gap-1.5 px-4 py-3 flex-wrap shrink-0">
        <button className={`chip ${!filter ? '!bg-accent !text-white' : ''}`} onClick={() => setFilter(null)}>Tutte</button>
        <button className={`chip ${filter === 'note' ? '!bg-accent !text-white' : ''}`} onClick={() => setFilter('note')}><StickyNote size={11} /> Note</button>
        {COLORS.map((c) => <button key={c} className={`size-6 rounded-full swatch transition ${filter === c ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''}`} data-c={c} onClick={() => setFilter(filter === c ? null : c)} />)}
      </div>
      <div className="flex-1 overflow-auto px-3 pb-6 space-y-2">
        {!list.length && (
          <div className="text-center text-sm text-muted py-12 px-6">
            <Highlighter className="mx-auto mb-3 opacity-40" size={28} />
            Seleziona del testo nella pagina per evidenziarlo o aggiungere una nota.
          </div>
        )}
        {list.map((h) => (
          <div key={h.id} className="group rounded-xl p-3 bg-surface-2 border border-line hover:border-accent/40 transition cursor-pointer" onClick={() => onGo(h)}>
            <div className="flex gap-2.5">
              <span className="w-1 rounded-full shrink-0 swatch" data-c={h.color} />
              <div className="min-w-0 flex-1">
                <div className={`text-[13px] font-read leading-relaxed line-clamp-4 ${h.style === 'underline' ? 'underline decoration-2 underline-offset-4' : ''}`}>{h.text}</div>
                {h.note && <div className="mt-2 text-xs text-ink-2 bg-surface rounded-lg p-2 border border-line whitespace-pre-wrap">{h.note}</div>}
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[11px] text-muted truncate">p. {h.page + 1} · {book.pages[h.page]?.title}</span>
                  <button className="opacity-0 group-hover:opacity-100 text-muted hover:text-rose-500 transition" onClick={(e) => { e.stopPropagation(); removeHighlight(h.id) }}><Trash2 size={13} /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ───────── Impostazioni di lettura ───────── */
export function DisplaySettings() {
  const s = useStore((st) => st.settings)
  const set = useStore((st) => st.setSettings)
  const Seg = ({ value, options, onChange }) => (
    <div className="flex p-1 rounded-xl bg-surface-2 border border-line">
      {options.map(([v, label, Icon]) => (
        <button key={v} onClick={() => onChange(v)} className={`flex-1 h-8 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition ${value === v ? 'bg-surface shadow text-ink' : 'text-muted hover:text-ink'}`}>
          {Icon && <Icon size={14} />}{label}
        </button>
      ))}
    </div>
  )
  return (
    <div className="w-72 p-3 space-y-4">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">Tema</div>
        <div className="grid grid-cols-3 gap-2">
          {[['light', 'Chiaro', '#fffdf8', '#1d1a2b'], ['sepia', 'Seppia', '#f8efdc', '#3b2c1a'], ['dark', 'Scuro', '#15131f', '#ebe8f7']].map(([v, l, bg, fg]) => (
            <button key={v} onClick={() => set({ theme: v })} className={`h-14 rounded-xl border-2 text-xs font-semibold transition ${s.theme === v ? 'border-accent' : 'border-line'}`} style={{ background: bg, color: fg }}>
              <span className="font-display text-lg block leading-none mb-0.5">Aa</span>{l}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="flex justify-between text-[11px] font-semibold uppercase tracking-wider text-muted mb-2"><span>Dimensione testo</span><span className="tabular-nums">{s.fontSize}px</span></div>
        <div className="flex items-center gap-2">
          <button className="icon-btn size-8" onClick={() => set({ fontSize: Math.max(14, s.fontSize - 1) })}><Minus size={14} /></button>
          <input type="range" min={14} max={26} value={s.fontSize} onChange={(e) => set({ fontSize: +e.target.value })} className="flex-1 accent-[var(--accent)]" />
          <button className="icon-btn size-8" onClick={() => set({ fontSize: Math.min(26, s.fontSize + 1) })}><Plus size={14} /></button>
        </div>
      </div>
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">Carattere</div>
        <Seg value={s.font} onChange={(v) => set({ font: v })} options={[['serif', 'Serif'], ['sans', 'Sans'], ['mono', 'Mono']]} />
      </div>
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">Larghezza</div>
        <Seg value={s.width} onChange={(v) => set({ width: v })} options={[['narrow', 'Stretta'], ['normal', 'Normale'], ['wide', 'Larga']]} />
      </div>
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">Modalità</div>
        <Seg value={s.readMode} onChange={(v) => set({ readMode: v })} options={[['page', 'Pagine', BookOpenText], ['scroll', 'Scorrimento', Rows3]]} />
      </div>
    </div>
  )
}

/* ───────── Barra di selezione ───────── */
export function SelectionToolbar({ sel, onColor, onNote, onCopy, onClose }) {
  const [underline, setUnderline] = useState(false)
  const ref = useRef(null)
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    if (!sel) return setPos(null)
    const w = ref.current?.offsetWidth || 320
    const touch = matchMedia('(pointer: coarse)').matches
    const above = !touch && sel.rect.top > 70
    setPos({
      left: Math.max(8, Math.min(window.innerWidth - w - 8, sel.rect.left + sel.rect.width / 2 - w / 2)),
      top: above ? sel.rect.top - 56 : sel.rect.bottom + (touch ? 28 : 10),
    })
  }, [sel])
  return createPortal(
    <AnimatePresence>
      {sel && (
        <motion.div ref={ref} key="tb" initial={{ opacity: 0, y: 6, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.14 }}
          className="fixed z-[70] flex items-center gap-1 p-1.5 rounded-2xl bg-ink text-bg shadow-2xl no-print"
          style={{ left: pos?.left ?? -999, top: pos?.top ?? -999 }}
          onMouseDown={(e) => e.preventDefault()}>
          {COLORS.map((c) => (
            <button key={c} onClick={() => onColor(c, underline ? 'underline' : 'fill')} title={c}
              className="size-8 rounded-xl grid place-items-center hover:bg-white/10 transition">
              <span className={`swatch block ${underline ? 'w-5 h-1 rounded-full mt-3' : 'size-5 rounded-full'} ring-2 ring-white/20`} data-c={c} />
            </button>
          ))}
          <span className="w-px h-6 bg-white/15 mx-1" />
          <button onClick={() => setUnderline((u) => !u)} className={`size-8 rounded-xl grid place-items-center transition ${underline ? 'bg-white/20' : 'hover:bg-white/10'}`} title="Sottolinea"><Underline size={16} /></button>
          <button onClick={onNote} className="size-8 rounded-xl grid place-items-center hover:bg-white/10" title="Aggiungi nota"><StickyNote size={16} /></button>
          <button onClick={onCopy} className="size-8 rounded-xl grid place-items-center hover:bg-white/10" title="Copia"><Copy size={16} /></button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/* ───────── Popover di un'evidenziazione ───────── */
export function HighlightPopover({ pop, onClose, startEditing }) {
  const h = useStore((s) => (pop ? s.highlights[pop.id] : null))
  const { updateHighlight, removeHighlight, toast } = useStore.getState()
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState(false)
  const ref = useRef(null)
  useEffect(() => { if (h) { setNote(h.note || ''); setEditing(!!startEditing || false) } }, [pop?.id]) // eslint-disable-line
  useEffect(() => {
    if (!pop) return
    const f = (e) => !ref.current?.contains(e.target) && onClose()
    const k = (e) => e.key === 'Escape' && onClose()
    setTimeout(() => document.addEventListener('pointerdown', f), 0)
    window.addEventListener('keydown', k)
    return () => { document.removeEventListener('pointerdown', f); window.removeEventListener('keydown', k) }
  }, [pop, onClose])
  if (!pop || !h) return null
  const W = 320
  const left = Math.max(8, Math.min(window.innerWidth - W - 8, pop.x - W / 2))
  const top = Math.min(window.innerHeight - 280, pop.y + 14)
  const saveNote = () => { updateHighlight(h.id, { note: note.trim() }); setEditing(false); toast(note.trim() ? 'Nota salvata' : 'Nota rimossa') }
  return createPortal(
    <motion.div ref={ref} initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      className="fixed z-[75] card p-3 no-print" style={{ left, top, width: W }}>
      <div className="flex items-center gap-1">
        {COLORS.map((c) => (
          <button key={c} onClick={() => updateHighlight(h.id, { color: c })} className={`size-7 rounded-full swatch transition ${h.color === c ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface scale-110' : 'hover:scale-110'}`} data-c={c} />
        ))}
        <span className="w-px h-5 bg-line mx-1" />
        <button className="icon-btn size-8" data-active={h.style === 'underline'} onClick={() => updateHighlight(h.id, { style: h.style === 'underline' ? 'fill' : 'underline' })} title="Sottolineato"><Underline size={15} /></button>
        <button className="icon-btn size-8 ml-auto hover:!text-rose-500" onClick={() => { removeHighlight(h.id); onClose() }} title="Elimina"><Trash2 size={15} /></button>
      </div>
      {editing ? (
        <div className="mt-3">
          <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Scrivi una nota…"
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveNote() }}
            className="input !h-24 py-2 resize-none font-read" />
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] text-muted">Ctrl + Invio per salvare</span>
            <div className="flex gap-1"><button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Annulla</button><button className="btn btn-primary btn-sm" onClick={saveNote}>Salva</button></div>
          </div>
        </div>
      ) : h.note ? (
        <button onClick={() => setEditing(true)} className="mt-3 w-full text-left text-sm font-read rounded-xl p-2.5 bg-surface-2 border border-line hover:border-accent/40 whitespace-pre-wrap">{h.note}</button>
      ) : (
        <button onClick={() => setEditing(true)} className="mt-3 w-full btn btn-outline btn-sm"><StickyNote size={14} /> Aggiungi una nota</button>
      )}
    </motion.div>,
    document.body,
  )
}
