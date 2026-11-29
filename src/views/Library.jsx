import { lazy, Suspense, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Search, Moon, Sun, Upload, Plus, MoreHorizontal, Pencil, Trash2, Download, RotateCcw, Settings2, BookOpen, Highlighter, Layers, ArrowRight, Sparkles, FileUp, Coffee, MonitorDown, Share, SquarePlus } from 'lucide-react'
import { useInstall } from '../lib/pwa'
import { useStore, getBook, downloadText } from '../store'
import { useApp } from '../App'
import { BookCover, Menu, MenuItem, Kbd, timeAgo, Modal } from '../components/ui'

const Hero3D = lazy(() => import('../components/Hero3D'))

export function Logo({ onClick }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2.5 group">
      <span className="size-9 rounded-xl grid place-items-center text-white shadow-lg transition group-hover:rotate-[-6deg] group-hover:scale-105" style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 4h8a6 6 0 0 1 6 6v10H11a6 6 0 0 1-6-6z" fill="white" opacity=".95" /><path d="M9 10h6M9 13.5h6M9 17h3" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </span>
      <span className="font-display text-xl font-semibold tracking-tight">Noteb<span className="text-accent">Opus</span></span>
    </button>
  )
}

export function ThemeToggle() {
  const theme = useStore((s) => s.settings.theme)
  const setSettings = useStore((s) => s.setSettings)
  const next = { light: 'sepia', sepia: 'dark', dark: 'light' }[theme]
  return (
    <button className="icon-btn" onClick={() => setSettings({ theme: next })} title={`Tema: ${theme}`}>
      {theme === 'dark' ? <Moon size={18} /> : theme === 'sepia' ? <Coffee size={18} /> : <Sun size={18} />}
    </button>
  )
}

export function useNotebookStats(nb) {
  const docs = useStore((s) => s.docs)
  const progress = useStore((s) => s.progress)
  const highlights = useStore((s) => s.highlights)
  return useMemo(() => {
    let pages = 0, read = 0, cards = 0
    nb.docIds.forEach((id) => {
      const b = getBook(docs[id]); if (!b) return
      pages += b.pages.length
      read += Math.min(b.pages.length, (progress[id]?.maxPage ?? -1) + 1)
      cards += (b.pages.map((p) => (p.source.match(/:::flashcard/g) || []).length).reduce((a, c) => a + c, 0))
    })
    const hls = Object.values(highlights).filter((h) => nb.docIds.includes(h.docId)).length
    return { pages, read, pct: pages ? Math.round((read / pages) * 100) : 0, hls, cards }
  }, [nb, docs, progress, highlights])
}

function NotebookCard({ nb, i }) {
  const { go, deleteNotebook, toast, exportAll } = useStore.getState()
  const app = useApp()
  const st = useNotebookStats(nb)
  const [confirm, setConfirm] = useState(false)
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i, type: 'spring', stiffness: 260, damping: 26 }}
      className="group card p-5 cursor-pointer relative transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
      onClick={() => go({ view: 'notebook', notebookId: nb.id })}>
      <div className="flex gap-4">
        <BookCover color={nb.color} emoji={nb.emoji} className="transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105" />
        <div className="min-w-0 flex-1 pt-1">
          <div className="font-display text-lg font-semibold leading-snug line-clamp-2">{nb.name}</div>
          {nb.description && <p className="text-sm text-muted mt-1 line-clamp-2">{nb.description}</p>}
          <div className="flex flex-wrap gap-1.5 mt-3">
            <span className="chip"><BookOpen size={11} /> {nb.docIds.length} {nb.docIds.length === 1 ? 'documento' : 'documenti'}</span>
            {st.hls > 0 && <span className="chip"><Highlighter size={11} /> {st.hls}</span>}
            {st.cards > 0 && <span className="chip"><Layers size={11} /> {st.cards}</span>}
          </div>
        </div>
      </div>
      <div className="mt-5">
        <div className="flex justify-between text-[11px] text-muted mb-1.5"><span>{st.read}/{st.pages} pagine lette</span><span>{timeAgo(nb.updatedAt)}</span></div>
        <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden"><motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-2))' }} initial={{ width: 0 }} animate={{ width: `${st.pct}%` }} transition={{ duration: 0.9, delay: 0.2 }} /></div>
      </div>
      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition" onClick={(e) => e.stopPropagation()}>
        <Menu trigger={<button className="icon-btn size-8 bg-surface/80"><MoreHorizontal size={16} /></button>}>
          <MenuItem icon={Pencil} onClick={() => app.editNotebook(nb)}>Modifica</MenuItem>
          <MenuItem icon={FileUp} onClick={() => app.openImport(nb.id)}>Aggiungi file</MenuItem>
          <MenuItem icon={Download} onClick={() => {
            const all = exportAll()
            const docs = Object.fromEntries(nb.docIds.map((d) => [d, all.docs[d]]))
            downloadText(`${nb.name}.notebopus.json`, JSON.stringify({ ...all, notebooks: { [nb.id]: nb }, notebookOrder: [nb.id], docs, highlights: Object.fromEntries(Object.entries(all.highlights).filter(([, h]) => nb.docIds.includes(h.docId))) }, null, 1), 'application/json')
          }}>Esporta notebook</MenuItem>
          <MenuItem icon={Trash2} danger onClick={() => setConfirm(true)}>Elimina</MenuItem>
        </Menu>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Eliminare il notebook?" width={420}
        footer={<><button className="btn btn-ghost" onClick={(e) => { e.stopPropagation(); setConfirm(false) }}>Annulla</button><button className="btn bg-rose-500 text-white" onClick={(e) => { e.stopPropagation(); deleteNotebook(nb.id); toast('Notebook eliminato') }}><Trash2 size={15} /> Elimina</button></>}>
        <p className="text-sm text-ink-2" onClick={(e) => e.stopPropagation()}>“{nb.name}”, i suoi documenti e le evidenziazioni verranno rimossi da questo dispositivo. L'operazione non si può annullare.</p>
      </Modal>
    </motion.div>
  )
}

export default function Library() {
  const notebooks = useStore((s) => s.notebooks)
  const order = useStore((s) => s.notebookOrder)
  const docs = useStore((s) => s.docs)
  const lastOpened = useStore((s) => s.lastOpened)
  const progress = useStore((s) => s.progress)
  const highlights = useStore((s) => s.highlights)
  const theme = useStore((s) => s.settings.theme)
  const { go, exportAll, resetAll, toast } = useStore.getState()
  const app = useApp()
  const [reset, setReset] = useState(false)
  const inst = useInstall()
  const [iosHelp, setIosHelp] = useState(false)
  const onInstall = async () => {
    if (inst.canPrompt) { if (await inst.install()) toast('NotebOpus installato') }
    else setIosHelp(true)
  }

  const last = lastOpened && notebooks[lastOpened.notebookId] && docs[lastOpened.docId] ? lastOpened : null
  const lastBook = last && getBook(docs[last.docId])
  const lastPage = last ? progress[last.docId]?.page ?? 0 : 0
  const totalPages = Object.values(docs).reduce((a, d) => a + (getBook(d)?.pages.length || 0), 0)
  const hour = new Date().getHours()
  const greet = hour < 6 ? 'Studio notturno?' : hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera'

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 glass border-b border-line/60">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center gap-3">
          <Logo onClick={() => go({ view: 'library' })} />
          <button onClick={app.openPalette} className="ml-auto sm:ml-8 flex items-center gap-2 h-10 rounded-xl px-3 sm:w-80 bg-surface-2 border border-line text-sm text-muted hover:border-accent/40 transition">
            <Search size={16} /> <span className="hidden sm:inline">Cerca negli appunti…</span> <span className="ml-auto hidden sm:flex gap-1"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
          </button>
          <div className="sm:ml-auto flex items-center gap-1">
            {(inst.canPrompt || inst.needsIOSHelp) && (
              <button className="btn btn-outline btn-sm h-9 mr-1" onClick={onInstall} title="Installa NotebOpus come app">
                <MonitorDown size={15} /> <span className="hidden sm:inline">Installa app</span>
              </button>
            )}
            <ThemeToggle />
            <Menu trigger={<button className="icon-btn"><Settings2 size={18} /></button>}>
              <MenuItem icon={Download} onClick={() => downloadText(`notebopus-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportAll()), 'application/json')}>Esporta backup completo</MenuItem>
              <MenuItem icon={Upload} onClick={() => app.openImport()}>Importa file o backup</MenuItem>
              <MenuItem icon={RotateCcw} danger onClick={() => setReset(true)}>Ripristina l'app</MenuItem>
            </Menu>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-line/60">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(1200px 500px at 70% 10%, color-mix(in oklab, var(--accent) 16%, transparent), transparent 70%)' }} />
        <Suspense fallback={null}><div className="absolute inset-0 opacity-40 md:opacity-90 md:left-1/3"><Hero3D theme={theme} /></div></Suspense>
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(90deg, var(--bg) 25%, transparent 70%)' }} />
        <div className="relative max-w-6xl mx-auto px-5 py-16 md:py-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="chip !bg-accent-soft !text-accent mb-5"><Sparkles size={12} /> {greet}</span>
            <h1 className="font-display text-5xl md:text-7xl font-semibold tracking-tight leading-[1.02] max-w-2xl">
              Studia meglio,<br /><span className="italic font-medium" style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-2))', WebkitBackgroundClip: 'text', color: 'transparent' }}>non di più.</span>
            </h1>
            <p className="text-lg text-ink-2 mt-5 max-w-lg leading-relaxed">
              Importa i tuoi appunti <code className="font-mono text-[.9em] px-1.5 py-0.5 rounded-md bg-accent-soft text-accent">.claudemd</code>, leggili come un libro, evidenzia, annota e ripassa con flashcard e quiz.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <button className="btn btn-primary h-12 px-6 text-[15px]" onClick={() => app.openImport()}><Upload size={18} /> Importa .claudemd</button>
              <button className="btn btn-outline h-12 px-6 text-[15px]" onClick={app.newNotebook}><Plus size={18} /> Nuovo notebook</button>
            </div>
            <div className="flex gap-6 mt-10 text-sm text-muted">
              <div><span className="block font-display text-2xl text-ink font-semibold">{order.length}</span>notebook</div>
              <div><span className="block font-display text-2xl text-ink font-semibold">{totalPages}</span>pagine</div>
              <div><span className="block font-display text-2xl text-ink font-semibold">{Object.keys(highlights).length}</span>evidenziazioni</div>
            </div>
          </motion.div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-5 py-10">
        {last && lastBook && (
          <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            onClick={() => go({ view: 'reader', notebookId: last.notebookId, docId: last.docId, page: lastPage })}
            className="w-full card p-4 mb-10 flex items-center gap-4 text-left group hover:shadow-2xl transition">
            <BookCover size="sm" color={lastBook.meta.color || notebooks[last.notebookId].color} emoji={lastBook.meta.icon || notebooks[last.notebookId].emoji} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-accent">Continua a leggere</div>
              <div className="font-display text-lg font-semibold truncate">{lastBook.meta.title}</div>
              <div className="text-sm text-muted truncate">Pagina {lastPage + 1} di {lastBook.pages.length} · {lastBook.pages[lastPage]?.title}</div>
            </div>
            <div className="hidden sm:block w-40">
              <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${((lastPage + 1) / lastBook.pages.length) * 100}%` }} /></div>
            </div>
            <span className="size-10 rounded-full grid place-items-center bg-accent text-white transition group-hover:translate-x-1"><ArrowRight size={18} /></span>
          </motion.button>
        )}

        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-display text-3xl font-semibold">I tuoi notebook</h2>
            <p className="text-sm text-muted mt-1">Trascina un file .claudemd ovunque nella finestra per importarlo.</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {order.map((id, i) => notebooks[id] && <NotebookCard key={id} nb={notebooks[id]} i={i} />)}
          <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} onClick={app.newNotebook}
            className="rounded-[1.25rem] border-2 border-dashed border-line min-h-52 grid place-items-center text-muted hover:text-accent hover:border-accent/50 hover:bg-accent-soft/40 transition group">
            <div className="text-center">
              <span className="size-12 rounded-2xl mx-auto grid place-items-center bg-surface border border-line group-hover:scale-110 group-hover:rotate-90 transition duration-300"><Plus size={22} /></span>
              <div className="mt-3 font-medium">Nuovo notebook</div>
            </div>
          </motion.button>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto px-5 py-10 text-xs text-muted flex justify-between">
        <span>NotebOpus · formato .claudemd v1</span>
        <span>I dati restano sul tuo dispositivo</span>
      </footer>

      <Modal open={iosHelp} onClose={() => setIosHelp(false)} title="Installa su iPhone o iPad" width={420}
        footer={<button className="btn btn-primary" onClick={() => setIosHelp(false)}>Ho capito</button>}>
        <ol className="space-y-4 text-sm">
          <li className="flex gap-3 items-center"><span className="size-9 rounded-xl grid place-items-center bg-accent-soft text-accent shrink-0"><Share size={17} /></span><span>Apri questa pagina in <b>Safari</b> e tocca <b>Condividi</b> nella barra in basso.</span></li>
          <li className="flex gap-3 items-center"><span className="size-9 rounded-xl grid place-items-center bg-accent-soft text-accent shrink-0"><SquarePlus size={17} /></span><span>Scegli <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.</span></li>
          <li className="flex gap-3 items-center"><span className="size-9 rounded-xl grid place-items-center bg-accent-soft text-accent shrink-0 text-base">✨</span><span>Apri NotebOpus dalla Home: funziona come un'app, anche offline.</span></li>
        </ol>
      </Modal>

      <Modal open={reset} onClose={() => setReset(false)} title="Ripristinare l'app?" width={420}
        footer={<><button className="btn btn-ghost" onClick={() => setReset(false)}>Annulla</button><button className="btn bg-rose-500 text-white" onClick={() => { resetAll(); setReset(false); toast('App ripristinata') }}>Ripristina</button></>}>
        <p className="text-sm text-ink-2">Tutti i notebook, i documenti, le evidenziazioni e i progressi verranno cancellati da questo dispositivo. Ti consiglio di esportare prima un backup.</p>
      </Modal>
    </div>
  )
}
