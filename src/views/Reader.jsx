import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, ChevronLeft, ChevronRight, PanelLeft, Highlighter, Bookmark, Type, Pencil, Search, Brain, PartyPopper, X, Maximize2, Minimize2, FileDown } from 'lucide-react'
import { useStore, getBook } from '../store'
import { useApp } from '../App'
import { Menu, BookCover } from '../components/ui'
import { ReaderCtx } from '../components/blocks/Blocks'
import PageView from './reader/PageView'
import { Toc, HighlightsPanel, DisplaySettings, SelectionToolbar, HighlightPopover } from './reader/ReaderParts'
import { textIndex, rangeToOffsets, anchorFrom, hitTest, setFocus, supported } from '../lib/highlights'

const WIDTHS = { narrow: 'max-w-[620px]', normal: 'max-w-[760px]', wide: 'max-w-[980px]' }
const FONTS = { serif: 'var(--font-read)', sans: 'var(--font-sans)', mono: 'var(--font-mono)' }
const EMPTY = []

export default function Reader() {
  const route = useStore((s) => s.route)
  const notebook = useStore((s) => s.notebooks[route.notebookId])
  const doc = useStore((s) => s.docs[route.docId])
  const settings = useStore((s) => s.settings)
  const allHl = useStore((s) => s.highlights)
  const bookmarks = useStore((s) => s.bookmarks[route.docId]) || EMPTY
  const S = useStore.getState()
  const app = useApp()
  const book = useMemo(() => getBook(doc), [doc])

  const [panel, setPanel] = useState(null) // 'toc' (mobile) | 'hl'
  const [tocOpen, setTocOpen] = useState(settings.toc)
  const [sel, setSel] = useState(null)
  const [pop, setPop] = useState(null)
  const [dir, setDir] = useState(1)
  const [visible, setVisible] = useState(route.page ?? 0)
  const [focus, setFocusMode] = useState(false)
  const isScroll = settings.readMode === 'scroll'
  const total = book?.pages.length ?? 0
  const page = Math.min(Math.max(0, route.page ?? 0), Math.max(0, total - 1))
  const current = isScroll ? visible : page

  // highlights per pagina
  const byPage = useMemo(() => {
    const m = {}
    Object.values(allHl).forEach((h) => { if (h.docId === route.docId) (m[h.page] ??= []).push(h) })
    return m
  }, [allHl, route.docId])

  // redirect se manca qualcosa
  useEffect(() => { if (!notebook || !doc) S.go({ view: notebook ? 'notebook' : 'library', notebookId: route.notebookId }) }, [notebook, doc]) // eslint-disable-line

  // salva progresso
  useEffect(() => {
    if (!book) return
    S.setProgress(route.docId, current, total)
    S.setLastOpened({ notebookId: route.notebookId, docId: route.docId })
  }, [current, route.docId, total]) // eslint-disable-line

  useEffect(() => { setFocus(route.focusHl || null); const t = setTimeout(() => setFocus(null), 2500); return () => clearTimeout(t) }, [route.focusHl])

  const goTo = useCallback((p, opts = {}) => {
    const s = useStore.getState()
    const docId = opts.docId ?? s.route.docId
    setDir(docId !== s.route.docId ? 1 : p >= (s.route.page ?? 0) ? 1 : -1)
    setSel(null); setPop(null); window.getSelection()?.removeAllRanges()
    useStore.setState({ route: { ...s.route, docId, page: p, focusHl: opts.focusHl, flash: opts.flash } })
    if (!isScroll || docId !== s.route.docId) window.scrollTo({ top: 0 })
    else requestAnimationFrame(() => document.getElementById(`page-${p}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    setVisible(p)
    if (window.innerWidth < 1024) setPanel(null)
  }, [isScroll])

  const docIndex = notebook?.docIds.indexOf(route.docId) ?? -1
  const nextDocId = notebook?.docIds[docIndex + 1]
  const prevDocId = notebook?.docIds[docIndex - 1]
  const next = () => { if (current < total - 1) goTo(current + 1); else if (nextDocId) goTo(0, { docId: nextDocId }) }
  const prev = () => {
    if (current > 0) goTo(current - 1)
    else if (prevDocId) { const b = getBook(S.docs[prevDocId]); goTo(b.pages.length - 1, { docId: prevDocId }) }
  }

  // scorciatoie
  useEffect(() => {
    const k = (e) => {
      if (e.target.closest?.('input, textarea, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return
      if (!isScroll && (e.key === 'ArrowRight' || e.key === 'PageDown')) { e.preventDefault(); next() }
      if (!isScroll && (e.key === 'ArrowLeft' || e.key === 'PageUp')) { e.preventDefault(); prev() }
      if (e.key === 'b') S.toggleBookmark(route.docId, current)
      if (e.key === 't') setTocOpen((o) => !o)
      if (e.key === 'h') setPanel((p) => (p === 'hl' ? null : 'hl'))
      if (e.key === 'f') setFocusMode((f) => !f)
      if (e.key === 'Escape') { setSel(null); setPop(null); setFocusMode(false) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  // selezione di testo -> barra strumenti
  useEffect(() => {
    let t
    const check = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        const s = window.getSelection()
        if (!s || s.isCollapsed || !s.rangeCount) return setSel(null)
        const range = s.getRangeAt(0)
        const node = range.commonAncestorContainer
        const root = (node.nodeType === 1 ? node : node.parentElement)?.closest('[data-page-root]')
        if (!root || !s.toString().trim()) return setSel(null)
        setSel({ rect: range.getBoundingClientRect(), range: range.cloneRange(), root, page: Number(root.dataset.pageRoot) })
      }, 60)
    }
    document.addEventListener('selectionchange', check)
    return () => { document.removeEventListener('selectionchange', check); clearTimeout(t) }
  }, [])

  // swipe su mobile
  const touch = useRef(null)
  const onTouchStart = (e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } }
  const onTouchEnd = (e) => {
    if (!touch.current || isScroll || window.getSelection()?.toString()) return
    const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50 && Date.now() - touch.current.t < 600) dx < 0 ? next() : prev()
    touch.current = null
  }

  const createHl = (color, style = 'fill', withNote = false) => {
    if (!sel) return null
    const idx = textIndex(sel.root)
    let off = rangeToOffsets(idx, sel.range)
    if (!off) return null
    // rimuovi spazi ai bordi
    while (off.start < off.end && /\s/.test(idx.text[off.start])) off.start++
    while (off.end > off.start && /\s/.test(idx.text[off.end - 1])) off.end--
    if (off.end <= off.start) return null
    const a = anchorFrom(idx, off.start, off.end)
    const id = S.addHighlight({ docId: route.docId, page: sel.page, color, style, note: '', ...a })
    const rect = sel.rect
    window.getSelection()?.removeAllRanges()
    setSel(null)
    if (withNote) setPop({ id, x: rect.left + rect.width / 2, y: rect.bottom, edit: true })
    return id
  }

  const onContentClick = (e) => {
    if (!window.getSelection()?.isCollapsed) return
    if (e.target.closest('button, a, input, .cmd-flashcard, .cmd-option')) return
    const id = hitTest(e.clientX, e.clientY)
    if (id) setPop({ id, x: e.clientX, y: e.clientY })
  }

  const goToTitle = useCallback((title) => {
    const t = title.toLowerCase().trim()
    const find = (b) => b.pages.findIndex((p) => p.title.toLowerCase() === t) >= 0 ? b.pages.findIndex((p) => p.title.toLowerCase() === t) : b.pages.findIndex((p) => p.title.toLowerCase().includes(t) || p.source.toLowerCase().includes('# ' + t))
    const here = find(book)
    if (here >= 0) return goTo(here)
    for (const id of notebook.docIds) {
      const i = find(getBook(S.docs[id]))
      if (i >= 0) return goTo(i, { docId: id })
    }
    S.toast(`Nessuna pagina "${title}"`, 'error')
  }, [book, notebook, goTo]) // eslint-disable-line
  const readerCtx = useMemo(() => ({ goToTitle }), [goToTitle])

  // modalità scorrimento: traccia la pagina visibile
  useEffect(() => {
    if (!isScroll || !book) return
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (vis[0]) setVisible(Number(vis[0].target.dataset.idx))
    }, { rootMargin: '-30% 0px -60% 0px' })
    document.querySelectorAll('[data-idx]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [isScroll, book, route.docId])
  useEffect(() => { if (isScroll) requestAnimationFrame(() => document.getElementById(`page-${page}`)?.scrollIntoView({ block: 'start' })) }, [isScroll]) // eslint-disable-line

  if (!book || !notebook) return null
  const p = book.pages[page]
  const pct = ((current + 1) / total) * 100
  const isBookmarked = bookmarks.includes(current)
  const cur = book.pages[current]
  const proseStyle = { '--read-font': FONTS[settings.font], '--fs': settings.fontSize + 'px' }

  const paper = (pg, extra) => (
    <article className={`paper px-5 sm:px-12 md:px-16 pt-8 sm:pt-10 pb-12 ${extra || ''}`} style={proseStyle} onClick={onContentClick}>
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[.16em] text-muted mb-8 font-sans select-none">
        <span className="truncate">{pg.chapter && pg.level !== 1 ? pg.chapter : book.meta.title}</span>
        <span className="tabular-nums shrink-0 ml-4">{pg.index + 1} / {total}</span>
      </div>
      <div>
        <PageView docId={route.docId} page={pg} highlights={byPage[pg.index] || EMPTY} focusHl={route.focusHl} flash={pg.index === page ? route.flash : null}
          onNoteClick={(id) => { const el = document.querySelector(`[data-page-root="${pg.index}"]`); const r = el?.getBoundingClientRect(); setPop({ id, x: (r?.right ?? 400) - 160, y: window.innerHeight / 3, edit: false }) }} />
      </div>
    </article>
  )

  const endCard = current === total - 1 && (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 mt-6 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left no-print">
      <span className="size-14 rounded-2xl grid place-items-center bg-accent-soft text-accent shrink-0"><PartyPopper size={26} /></span>
      <div className="flex-1">
        <div className="font-display text-xl font-semibold">Hai finito “{book.meta.title}”!</div>
        <div className="text-sm text-muted mt-0.5">Fissa i concetti con un giro di ripasso.</div>
      </div>
      <div className="flex gap-2">
        <button className="btn btn-outline" onClick={() => S.go({ view: 'review', notebookId: notebook.id })}><Brain size={16} /> Ripasso</button>
        {nextDocId && <button className="btn btn-primary" onClick={() => goTo(0, { docId: nextDocId })}>Prossimo <ChevronRight size={16} /></button>}
      </div>
    </motion.div>
  )

  return (
    <ReaderCtx.Provider value={readerCtx}>
      <div className="min-h-screen" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {/* barra superiore */}
        <header className={`sticky top-0 z-40 glass border-b border-line/60 no-print transition-transform duration-300 ${focus ? '-translate-y-full' : ''}`}>
          <div className="h-14 px-3 flex items-center gap-1">
            <button className="icon-btn" onClick={() => S.go({ view: 'notebook', notebookId: notebook.id })} title="Torna al notebook"><ArrowLeft size={18} /></button>
            <button className="icon-btn hidden lg:inline-flex" data-active={tocOpen} onClick={() => setTocOpen((o) => !o)} title="Indice (T)"><PanelLeft size={18} /></button>
            <button className="icon-btn lg:hidden" data-active={panel === 'toc'} onClick={() => setPanel(panel === 'toc' ? null : 'toc')} title="Indice"><PanelLeft size={18} /></button>
            <div className="min-w-0 flex-1 px-2">
              <div className="text-sm font-semibold truncate">{book.meta.title}</div>
              <div className="text-[11px] text-muted truncate">{cur?.chapter && cur.chapter !== cur.title ? `${cur.chapter} · ` : ''}{cur?.title}</div>
            </div>
            <button className="icon-btn" onClick={app.openPalette} title="Cerca (Ctrl+K)"><Search size={18} /></button>
            <button className="icon-btn" data-active={isBookmarked} onClick={() => { S.toggleBookmark(route.docId, current); S.toast(isBookmarked ? 'Segnalibro rimosso' : 'Segnalibro aggiunto') }} title="Segnalibro (B)">
              <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <button className="icon-btn" data-active={panel === 'hl'} onClick={() => setPanel(panel === 'hl' ? null : 'hl')} title="Evidenziazioni (H)"><Highlighter size={18} /></button>
            <Menu trigger={<button className="icon-btn" title="Aspetto"><Type size={18} /></button>}><div onClick={(e) => e.stopPropagation()}><DisplaySettings /></div></Menu>
            <button className="icon-btn" onClick={() => S.go({ view: 'print', notebookId: notebook.id, docId: route.docId, from: { view: 'reader', notebookId: notebook.id, docId: route.docId, page: current } })} title="Esporta in PDF"><FileDown size={17} /></button>
            <button className="icon-btn hidden sm:inline-flex" onClick={() => setFocusMode(true)} title="Modalità concentrazione (F)"><Maximize2 size={17} /></button>
            <button className="icon-btn hidden sm:inline-flex" onClick={() => S.go({ view: 'editor', notebookId: notebook.id, docId: route.docId, page: current })} title="Modifica sorgente"><Pencil size={17} /></button>
          </div>
          <div className="h-[3px] bg-transparent"><motion.div className="h-full" style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-2))' }} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></div>
        </header>

        {focus && (
          <button className="fixed top-3 right-3 z-50 icon-btn glass border border-line no-print" onClick={() => setFocusMode(false)} title="Esci (Esc)"><Minimize2 size={16} /></button>
        )}

        <div className="flex">
          {/* indice desktop */}
          <aside className={`hidden lg:block shrink-0 sticky top-[57px] h-[calc(100vh-57px)] overflow-hidden transition-all duration-300 no-print ${tocOpen && !focus ? 'w-72 border-r border-line/60' : 'w-0'}`}>
            <div className="w-72 h-full overflow-auto p-3">
              <div className="flex items-center gap-3 p-2 mb-2">
                <BookCover size="sm" color={book.meta.color || notebook.color} emoji={book.meta.icon || notebook.emoji} className="!w-10 !h-12 !text-xl" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{notebook.name}</div>
                  <div className="text-[11px] text-muted">{book.meta.author ? `${book.meta.author} · ` : ''}{total} pagine</div>
                </div>
              </div>
              <Toc notebook={notebook} docId={route.docId} current={current} onGo={(d, i) => goTo(i, { docId: d })} />
            </div>
          </aside>

          {/* contenuto */}
          <main className="flex-1 min-w-0 px-3 sm:px-6 py-6 sm:py-10">
            <div className={`mx-auto ${WIDTHS[settings.width]}`}>
              {page === 0 && !isScroll && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center gap-4 px-1">
                  <BookCover size="md" color={book.meta.color || notebook.color} emoji={book.meta.icon || '📘'} />
                  <div className="min-w-0">
                    {book.meta.course && <div className="text-xs font-semibold uppercase tracking-wider text-accent">{book.meta.course}</div>}
                    <div className="font-display text-2xl sm:text-3xl font-semibold leading-tight">{book.meta.title}</div>
                    {book.meta.subtitle && <div className="text-ink-2">{book.meta.subtitle}</div>}
                    <div className="text-xs text-muted mt-1.5 flex flex-wrap gap-x-2">
                      {book.meta.author && <span>di {book.meta.author}</span>}<span>{total} pagine</span><span>~{book.readingMinutes} min di lettura</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {isScroll ? (
                <div className="space-y-6">
                  {book.pages.map((pg) => (
                    <div key={route.docId + pg.index} id={`page-${pg.index}`} data-idx={pg.index} className="scroll-mt-20">{paper(pg)}</div>
                  ))}
                  {endCard}
                </div>
              ) : (
                <>
                  <AnimatePresence mode="wait" custom={dir} initial={false}>
                    <motion.div key={route.docId + ':' + page} custom={dir}
                      initial={{ opacity: 0, x: dir * 40, rotateY: dir * -4 }} animate={{ opacity: 1, x: 0, rotateY: 0 }} exit={{ opacity: 0, x: dir * -40, rotateY: dir * 4 }}
                      transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }} style={{ transformPerspective: 1600 }}>
                      {p && paper(p, 'min-h-[60vh]')}
                    </motion.div>
                  </AnimatePresence>
                  {endCard}
                  {/* navigazione */}
                  <div className="grid grid-cols-2 gap-3 mt-6 no-print">
                    <button onClick={prev} disabled={page === 0 && !prevDocId} className="card p-4 text-left group hover:shadow-xl transition disabled:opacity-40 disabled:hover:shadow-none">
                      <div className="text-[11px] text-muted flex items-center gap-1"><ChevronLeft size={13} className="group-hover:-translate-x-0.5 transition" /> Precedente</div>
                      <div className="text-sm font-semibold truncate mt-0.5">{page > 0 ? book.pages[page - 1].title : prevDocId ? getBook(S.docs[prevDocId])?.meta.title : '—'}</div>
                    </button>
                    <button onClick={next} disabled={page === total - 1 && !nextDocId} className="card p-4 text-right group hover:shadow-xl transition disabled:opacity-40 disabled:hover:shadow-none">
                      <div className="text-[11px] text-muted flex items-center gap-1 justify-end">Successiva <ChevronRight size={13} className="group-hover:translate-x-0.5 transition" /></div>
                      <div className="text-sm font-semibold truncate mt-0.5">{page < total - 1 ? book.pages[page + 1].title : nextDocId ? getBook(S.docs[nextDocId])?.meta.title : 'Fine'}</div>
                    </button>
                  </div>
                  <div className="text-center text-[11px] text-muted mt-4 hidden sm:block no-print">Usa ← → per sfogliare · B segnalibro · H evidenziazioni · F concentrazione</div>
                </>
              )}
              {!supported && <div className="mt-6 text-xs text-center text-muted">Il tuo browser non supporta l'evidenziazione: aggiornalo all'ultima versione.</div>}
            </div>
          </main>

          {/* pannello evidenziazioni (desktop) */}
          <aside className={`hidden lg:block shrink-0 sticky top-[57px] h-[calc(100vh-57px)] overflow-hidden transition-all duration-300 no-print ${panel === 'hl' ? 'w-80 border-l border-line/60' : 'w-0'}`}>
            <div className="w-80 h-full bg-surface/50">
              <HighlightsPanel docId={route.docId} book={book} onClose={() => setPanel(null)} onGo={(h) => goTo(h.page, { focusHl: h.id })} />
            </div>
          </aside>
        </div>

        {/* cassetti mobile */}
        <AnimatePresence>
          {panel && (
            <motion.div className="lg:hidden fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="absolute inset-0 bg-black/40" onClick={() => setPanel(null)} />
              <motion.div className={`absolute top-0 bottom-0 ${panel === 'toc' ? 'left-0' : 'right-0'} w-[86%] max-w-sm bg-surface shadow-2xl overflow-auto`}
                initial={{ x: panel === 'toc' ? '-100%' : '100%' }} animate={{ x: 0 }} exit={{ x: panel === 'toc' ? '-100%' : '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}>
                {panel === 'toc' ? (
                  <div className="p-3">
                    <div className="flex justify-between items-center px-2 h-12"><span className="font-semibold">Indice</span><button className="icon-btn" onClick={() => setPanel(null)}><X size={16} /></button></div>
                    <Toc notebook={notebook} docId={route.docId} current={current} onGo={(d, i) => goTo(i, { docId: d })} />
                  </div>
                ) : (
                  <HighlightsPanel docId={route.docId} book={book} onClose={() => setPanel(null)} onGo={(h) => goTo(h.page, { focusHl: h.id })} />
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <SelectionToolbar sel={sel}
          onColor={(c, style) => createHl(c, style)}
          onNote={() => createHl('yellow', 'fill', true)}
          onCopy={() => { navigator.clipboard?.writeText(window.getSelection()?.toString() || ''); S.toast('Copiato'); setSel(null) }}
          onClose={() => setSel(null)} />
        <HighlightPopover pop={pop} startEditing={pop?.edit} onClose={() => setPop(null)} />
      </div>
    </ReaderCtx.Provider>
  )
}
