import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Search, FileText, Library, Moon, Sun, Upload, Plus, Highlighter, CornerDownLeft } from 'lucide-react'
import { useStore, getBook } from '../store'
import { plainText } from '../lib/parser'

export default function CommandPalette({ open, onClose, onImport, onNewNotebook }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const { notebooks, notebookOrder, docs, highlights, settings } = useStore()
  const { go, setSettings } = useStore.getState()

  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => inputRef.current?.focus(), 30) } }, [open])

  const index = useMemo(() => {
    if (!open) return []
    const out = []
    notebookOrder.forEach((nbId) => {
      const nb = notebooks[nbId]
      nb?.docIds.forEach((docId) => {
        const book = getBook(docs[docId])
        if (!book) return
        book.pages.forEach((p) => out.push({ nb, docId, book, page: p, text: plainText(p.source), lower: plainText(p.source).toLowerCase() }))
      })
    })
    return out
  }, [open, notebooks, notebookOrder, docs])

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    const commands = [
      { kind: 'cmd', icon: Library, label: 'Vai alla libreria', run: () => go({ view: 'library' }) },
      { kind: 'cmd', icon: Upload, label: 'Importa file .claudemd', run: onImport },
      { kind: 'cmd', icon: Plus, label: 'Nuovo notebook', run: onNewNotebook },
      { kind: 'cmd', icon: settings.theme === 'dark' ? Sun : Moon, label: settings.theme === 'dark' ? 'Tema chiaro' : 'Tema scuro', run: () => setSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }) },
    ].filter((c) => !term || c.label.toLowerCase().includes(term))
    if (!term) return commands
    const words = term.split(/\s+/).filter(Boolean)
    const pages = []
    for (const e of index) {
      const titleHit = e.page.title.toLowerCase().includes(term)
      if (!titleHit && !words.every((w) => e.lower.includes(w))) continue
      const i = e.lower.indexOf(words[0])
      const s = Math.max(0, i - 40)
      pages.push({
        kind: 'page', e, score: (titleHit ? 10 : 0) + (e.lower.split(words[0]).length - 1),
        snippet: (s > 0 ? '…' : '') + e.text.slice(s, s + 140) + '…',
        run: () => go({ view: 'reader', notebookId: e.nb.id, docId: e.docId, page: e.page.index, flash: q.trim() }),
      })
    }
    pages.sort((a, b) => b.score - a.score)
    const hls = Object.values(highlights)
      .filter((h) => h.text.toLowerCase().includes(term) || h.note?.toLowerCase().includes(term))
      .slice(0, 5)
      .map((h) => {
        const nbId = notebookOrder.find((id) => notebooks[id]?.docIds.includes(h.docId))
        return { kind: 'hl', h, run: () => nbId && go({ view: 'reader', notebookId: nbId, docId: h.docId, page: h.page, focusHl: h.id }) }
      })
    return [...pages.slice(0, 30), ...hls, ...commands]
  }, [q, index, highlights, settings.theme]) // eslint-disable-line

  useEffect(() => { setSel(0) }, [q])
  useEffect(() => { listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' }) }, [sel])

  const key = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
    if (e.key === 'Enter') { e.preventDefault(); const r = results[sel]; if (r) { onClose(); r.run?.() } }
    if (e.key === 'Escape') onClose()
  }

  const mark = (text) => {
    const words = q.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    if (!words.length) return text
    const parts = text.split(new RegExp(`(${words.join('|')})`, 'gi'))
    return parts.map((p, i) => (i % 2 ? <mark key={i} className="bg-accent-soft text-accent rounded-sm">{p}</mark> : p))
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div className="card relative w-full max-w-2xl overflow-hidden" initial={{ y: -12, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: -8, scale: 0.98 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
            <div className="flex items-center gap-3 px-4 border-b border-line">
              <Search size={18} className="text-muted" />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key}
                placeholder="Cerca negli appunti, nelle evidenziazioni o un comando…" className="flex-1 h-14 bg-transparent outline-none text-[15px] placeholder:text-muted" />
              <kbd className="text-[10px] font-mono text-muted border border-line rounded px-1.5 py-0.5">ESC</kbd>
            </div>
            <div ref={listRef} className="max-h-[55vh] overflow-auto p-2">
              {results.length === 0 && <div className="py-10 text-center text-sm text-muted">Nessun risultato per “{q}”</div>}
              {results.map((r, i) => (
                <button key={i} data-i={i} onMouseEnter={() => setSel(i)} onClick={() => { onClose(); r.run?.() }}
                  className={`w-full text-left flex gap-3 items-start rounded-xl px-3 py-2.5 transition ${sel === i ? 'bg-accent-soft' : ''}`}>
                  {r.kind === 'cmd' && <><span className="size-8 rounded-lg grid place-items-center bg-surface-2 border border-line shrink-0"><r.icon size={16} /></span><span className="self-center text-sm font-medium">{r.label}</span></>}
                  {r.kind === 'page' && (
                    <>
                      <span className="size-8 rounded-lg grid place-items-center bg-surface-2 border border-line shrink-0 text-base">{r.e.book.meta.icon || <FileText size={16} />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2"><span className="text-sm font-semibold truncate">{mark(r.e.page.title)}</span><span className="text-[11px] text-muted truncate">{r.e.book.meta.title} · p. {r.e.page.index + 1}</span></span>
                        <span className="block text-xs text-muted line-clamp-2 mt-0.5">{mark(r.snippet)}</span>
                      </span>
                    </>
                  )}
                  {r.kind === 'hl' && (
                    <>
                      <span className="size-8 rounded-lg grid place-items-center shrink-0 swatch" data-c={r.h.color}><Highlighter size={15} className="text-black/70" /></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm line-clamp-1">“{mark(r.h.text)}”</span>{r.h.note && <span className="block text-xs text-muted line-clamp-1">{mark(r.h.note)}</span>}</span>
                    </>
                  )}
                  {sel === i && <CornerDownLeft size={14} className="self-center text-muted shrink-0" />}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
