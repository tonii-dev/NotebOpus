import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, BookOpen, Brain, FilePlus2, FileUp, Pencil, Download, ChevronUp, ChevronDown, Trash2, MoreHorizontal, Clock, Highlighter, StickyNote, Play, FileText, FileDown } from 'lucide-react'
import { useStore, getBook, downloadText } from '../store'
import { useApp } from '../App'
import { BookCover, Menu, MenuItem, Modal, timeAgo, coverGradient } from '../components/ui'
import { ThemeToggle } from './Library'
import { useNotebookStats } from './Library'

export const TEMPLATE = (title = 'Nuovo documento') => `---
claudemd: 1
title: ${title}
subtitle:
course:
tags: []
color: indigo
icon: 📘
---

# ${title}

Scrivi qui i tuoi appunti. Usa la barra in alto per inserire blocchi speciali.

:::tip
Puoi usare **Markdown**, formule come $E = mc^2$ e blocchi come questo.
:::
`

const EMPTY = { docIds: [] }

export default function Notebook() {
  const route = useStore((s) => s.route)
  const nb = useStore((s) => s.notebooks[route.notebookId])
  const docs = useStore((s) => s.docs)
  const progress = useStore((s) => s.progress)
  const highlights = useStore((s) => s.highlights)
  const { go, moveDoc, removeDoc, addDoc, toast } = useStore.getState()
  const app = useApp()
  const [del, setDel] = useState(null)
  const st = useNotebookStats(nb ?? EMPTY)
  useEffect(() => { if (!nb) go({ view: 'library' }) }, [nb]) // eslint-disable-line
  if (!nb) return null

  const items = nb.docIds.map((id) => ({ doc: docs[id], book: getBook(docs[id]) })).filter((x) => x.doc)
  const firstUnread = items.find(({ doc, book }) => (progress[doc.id]?.maxPage ?? -1) + 1 < book.pages.length) || items[0]
  const notes = Object.values(highlights).filter((h) => nb.docIds.includes(h.docId)).sort((a, b) => b.createdAt - a.createdAt)

  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-25" style={{ background: coverGradient(nb.color) }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent, var(--bg))' }} />
        <header className="relative max-w-5xl mx-auto px-5 h-16 flex items-center gap-2">
          <button className="btn btn-ghost -ml-3" onClick={() => go({ view: 'library' })}><ArrowLeft size={18} /> Libreria</button>
          <div className="ml-auto flex gap-1"><ThemeToggle /></div>
        </header>
        <div className="relative max-w-5xl mx-auto px-5 pt-6 pb-10 flex flex-col sm:flex-row gap-8 items-start sm:items-end">
          <motion.div initial={{ rotate: -8, y: 20, opacity: 0 }} animate={{ rotate: -3, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 16 }}>
            <BookCover size="lg" color={nb.color} emoji={nb.emoji} />
          </motion.div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold uppercase tracking-[.2em] text-muted">Notebook</div>
            <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight mt-1 leading-tight">{nb.name}</h1>
            {nb.description && <p className="text-ink-2 mt-2 max-w-xl">{nb.description}</p>}
            <div className="flex flex-wrap gap-2 mt-4 text-sm text-muted">
              <span>{items.length} documenti</span>·<span>{st.pages} pagine</span>·<span>{st.pct}% letto</span>{st.hls > 0 && <>·<span>{st.hls} evidenziazioni</span></>}
            </div>
            <div className="flex flex-wrap gap-2 mt-6">
              <button className="btn btn-primary h-11 px-5" disabled={!items.length}
                onClick={() => firstUnread && go({ view: 'reader', notebookId: nb.id, docId: firstUnread.doc.id, page: progress[firstUnread.doc.id]?.page ?? 0 })}>
                <Play size={16} fill="currentColor" /> {st.read ? 'Continua' : 'Inizia a leggere'}
              </button>
              <button className="btn btn-outline h-11" disabled={!items.length} onClick={() => go({ view: 'review', notebookId: nb.id })}><Brain size={16} /> Ripasso</button>
              <Menu align="left" trigger={<button className="btn btn-outline h-11"><FilePlus2 size={16} /> Aggiungi</button>}>
                <MenuItem icon={FileUp} onClick={() => app.openImport(nb.id)}>Importa file .claudemd</MenuItem>
                <MenuItem icon={Pencil} onClick={() => { const id = addDoc(nb.id, 'nuovo.claudemd', TEMPLATE()); go({ view: 'editor', notebookId: nb.id, docId: id }) }}>Scrivi un nuovo documento</MenuItem>
              </Menu>
              <button className="icon-btn size-11" onClick={() => app.editNotebook(nb)} title="Modifica notebook"><Pencil size={17} /></button>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-5 pb-20 grid lg:grid-cols-[1fr_300px] gap-8">
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Documenti</h2>
          {!items.length && (
            <button onClick={() => app.openImport(nb.id)} className="w-full rounded-3xl border-2 border-dashed border-line py-16 text-center text-muted hover:border-accent/50 hover:text-accent transition">
              <FileUp className="mx-auto mb-3" size={32} />
              <div className="font-medium">Importa il primo file .claudemd</div>
              <div className="text-sm mt-1">oppure trascinalo qui</div>
            </button>
          )}
          <div className="space-y-3">
            {items.map(({ doc, book }, i) => {
              const p = progress[doc.id]
              const pct = Math.round((((p?.maxPage ?? -1) + 1) / book.pages.length) * 100)
              const hls = Object.values(highlights).filter((h) => h.docId === doc.id).length
              return (
                <motion.div key={doc.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                  className="card p-4 flex gap-4 items-center group cursor-pointer hover:shadow-xl transition"
                  onClick={() => go({ view: 'reader', notebookId: nb.id, docId: doc.id, page: p?.page ?? 0 })}>
                  <div className="relative">
                    <BookCover size="sm" color={book.meta.color || nb.color} emoji={book.meta.icon || '📄'} />
                    <span className="absolute -top-2 -left-2 size-6 rounded-full grid place-items-center text-[11px] font-bold bg-surface border border-line">{i + 1}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-lg font-semibold truncate">{book.meta.title}</div>
                    {book.meta.subtitle && <div className="text-sm text-ink-2 truncate">{book.meta.subtitle}</div>}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted mt-1.5">
                      <span className="inline-flex items-center gap-1"><FileText size={12} />{book.pages.length} pagine</span>
                      <span className="inline-flex items-center gap-1"><Clock size={12} />{book.readingMinutes} min</span>
                      {hls > 0 && <span className="inline-flex items-center gap-1"><Highlighter size={12} />{hls}</span>}
                      {book.meta.tags.slice(0, 3).map((t) => <span key={t} className="chip !text-[10px]">#{t}</span>)}
                    </div>
                  </div>
                  <div className="hidden sm:flex flex-col items-end gap-1.5 w-28">
                    <span className="text-xs font-semibold tabular-nums" style={{ color: pct >= 100 ? '#10b981' : 'var(--muted)' }}>{pct >= 100 ? 'Completato' : `${pct}%`}</span>
                    <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Menu trigger={<button className="icon-btn"><MoreHorizontal size={18} /></button>}>
                      <MenuItem icon={BookOpen} onClick={() => go({ view: 'reader', notebookId: nb.id, docId: doc.id, page: 0 })}>Leggi dall'inizio</MenuItem>
                      <MenuItem icon={Pencil} onClick={() => go({ view: 'editor', notebookId: nb.id, docId: doc.id })}>Modifica sorgente</MenuItem>
                      <MenuItem icon={FileDown} onClick={() => go({ view: 'print', notebookId: nb.id, docId: doc.id, from: { view: 'notebook', notebookId: nb.id } })}>Esporta in PDF</MenuItem>
                      <MenuItem icon={Download} onClick={() => downloadText(doc.name.endsWith('.claudemd') ? doc.name : doc.name.replace(/\.\w+$/, '') + '.claudemd', doc.source)}>Scarica .claudemd</MenuItem>
                      {i > 0 && <MenuItem icon={ChevronUp} onClick={() => moveDoc(nb.id, doc.id, -1)}>Sposta su</MenuItem>}
                      {i < items.length - 1 && <MenuItem icon={ChevronDown} onClick={() => moveDoc(nb.id, doc.id, 1)}>Sposta giù</MenuItem>}
                      <MenuItem icon={Trash2} danger onClick={() => setDel(doc)}>Rimuovi</MenuItem>
                    </Menu>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </section>

        <aside>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Evidenziazioni recenti</h2>
          {!notes.length && <div className="card p-5 text-sm text-muted">Seleziona del testo mentre leggi per evidenziarlo: lo ritroverai qui.</div>}
          <div className="space-y-2">
            {notes.slice(0, 8).map((h) => (
              <button key={h.id} onClick={() => go({ view: 'reader', notebookId: nb.id, docId: h.docId, page: h.page, focusHl: h.id })}
                className="w-full text-left card p-3.5 hover:-translate-y-0.5 transition">
                <div className="flex gap-2.5">
                  <span className="w-1 rounded-full shrink-0 swatch" data-c={h.color} />
                  <div className="min-w-0">
                    <div className="text-sm font-read line-clamp-3">{h.text}</div>
                    {h.note && <div className="text-xs text-ink-2 mt-1.5 flex gap-1"><StickyNote size={12} className="shrink-0 mt-0.5 text-accent" /><span className="line-clamp-2">{h.note}</span></div>}
                    <div className="text-[11px] text-muted mt-1.5">{getBook(docs[h.docId])?.meta.title} · p. {h.page + 1} · {timeAgo(h.createdAt)}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </main>

      <Modal open={!!del} onClose={() => setDel(null)} title="Rimuovere il documento?" width={420}
        footer={<><button className="btn btn-ghost" onClick={() => setDel(null)}>Annulla</button><button className="btn bg-rose-500 text-white" onClick={() => { removeDoc(nb.id, del.id); setDel(null); toast('Documento rimosso') }}><Trash2 size={15} /> Rimuovi</button></>}>
        <p className="text-sm text-ink-2">“{del && getBook(del)?.meta.title}” e le sue evidenziazioni verranno rimossi. Scaricalo prima se vuoi conservarne una copia.</p>
      </Modal>
    </div>
  )
}
