import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FileDown, RefreshCw, X } from 'lucide-react'
import { setupServiceWorker, onLaunchFiles, takeSharedFiles, requestPersistence } from './lib/pwa'
import { useStore, readFiles } from './store'
import { Toasts } from './components/ui'
import ImportDialog from './components/ImportDialog'
import CommandPalette from './components/CommandPalette'
import NotebookForm from './components/NotebookForm'
import Library from './views/Library'
import Notebook from './views/Notebook'
import Reader from './views/Reader'

const Editor = lazy(() => import('./views/Editor'))
const Review = lazy(() => import('./views/Review'))
const PrintExport = lazy(() => import('./views/PrintExport'))

const AppCtx = createContext(null)
export const useApp = () => useContext(AppCtx)

export default function App() {
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated())
  const route = useStore((s) => s.route)
  const theme = useStore((s) => s.settings.theme)
  const [importFiles, setImportFiles] = useState(null)
  const [importTarget, setImportTarget] = useState(null)
  const [palette, setPalette] = useState(false)
  const [nbForm, setNbForm] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [updateFn, setUpdateFn] = useState(null)
  const fileRef = useRef(null)
  const dragDepth = useRef(0)

  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true))
    if (useStore.persist.hasHydrated()) setHydrated(true)
    return unsub
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const c = { light: '#f4efe6', sepia: '#ece0c8', dark: '#0e0d16' }[theme]
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', c)
  }, [theme])

  const handleFiles = useCallback(async (list, target) => {
    const all = [...list]
    const backups = all.filter((f) => f.name.endsWith('.json'))
    for (const b of backups) {
      try {
        useStore.getState().importAll(JSON.parse(await b.text()))
        useStore.getState().toast('Backup ripristinato')
      } catch (e) { useStore.getState().toast(e.message || 'Backup non valido', 'error') }
    }
    requestPersistence()
    const files = await readFiles(all.filter((f) => !f.name.endsWith('.json')))
    if (files.length) { setImportTarget(target ?? (useStore.getState().route.view !== 'library' ? useStore.getState().route.notebookId : null)); setImportFiles(files) }
    else if (!backups.length) useStore.getState().toast('Nessun file .claudemd trovato', 'error')
  }, [])

  // PWA: service worker, file aperti dal sistema, file condivisi
  useEffect(() => {
    if (!hydrated) return
    let update = null
    update = setupServiceWorker({
      onNeedRefresh: () => {
        // appena aperta o in libreria: aggiorna da sola (non si perde nulla).
        // Durante la lettura o la modifica: chiede prima, con il banner.
        const s = useStore.getState().route.view
        if (performance.now() < 30000 || s === 'library') update?.()
        else setUpdateFn(() => () => update?.())
      },
      onOfflineReady: () => useStore.getState().toast('NotebOpus è pronto per l\'uso offline'),
    })
    onLaunchFiles((files) => handleFiles(files))
    takeSharedFiles().then((files) => files.length && handleFiles(files))
  }, [hydrated, handleFiles])

  const openPicker = useCallback((target) => { setImportTarget(target ?? null); fileRef.current.dataset.target = target ?? ''; fileRef.current.click() }, [])

  // scorciatoie globali
  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  // trascina e rilascia ovunque
  useEffect(() => {
    const isFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files')
    const enter = (e) => { if (!isFiles(e)) return; e.preventDefault(); dragDepth.current++; setDragging(true) }
    const leave = (e) => { if (!isFiles(e)) return; dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false) }
    const over = (e) => isFiles(e) && e.preventDefault()
    const drop = (e) => { if (!isFiles(e)) return; e.preventDefault(); dragDepth.current = 0; setDragging(false); handleFiles(e.dataTransfer.files) }
    window.addEventListener('dragenter', enter); window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', over); window.addEventListener('drop', drop)
    return () => { window.removeEventListener('dragenter', enter); window.removeEventListener('dragleave', leave); window.removeEventListener('dragover', over); window.removeEventListener('drop', drop) }
  }, [handleFiles])

  const ctx = {
    openImport: openPicker,
    openPalette: () => setPalette(true),
    newNotebook: () => setNbForm({}),
    editNotebook: (nb) => setNbForm(nb),
  }

  if (!hydrated) {
    return <div className="h-full grid place-items-center"><div className="size-10 rounded-2xl bg-accent animate-pulse" /></div>
  }

  const View = { library: Library, notebook: Notebook, reader: Reader, editor: Editor, review: Review, print: PrintExport }[route.view] ?? Library
  const key = route.view + (route.notebookId || '') + (route.view === 'editor' ? route.docId : '')

  return (
    <AppCtx.Provider value={ctx}>
      <AnimatePresence mode="wait">
        <motion.div key={key} className="min-h-full" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}>
          <Suspense fallback={<div className="h-screen grid place-items-center"><div className="size-10 rounded-2xl bg-accent animate-pulse" /></div>}>
            <View />
          </Suspense>
        </motion.div>
      </AnimatePresence>

      <input ref={fileRef} type="file" multiple className="hidden"
        // sui telefoni il filtro per estensione può rendere i .claudemd non selezionabili
        accept={matchMedia('(pointer: coarse)').matches ? undefined : '.claudemd,.md,.markdown,.txt,.json'}
        onChange={(e) => { handleFiles(e.target.files, e.target.dataset.target || undefined); e.target.value = '' }} />

      <ImportDialog files={importFiles} defaultNotebook={importTarget} onClose={() => setImportFiles(null)} />
      <CommandPalette open={palette} onClose={() => setPalette(false)} onImport={() => openPicker()} onNewNotebook={() => setNbForm({})} />
      <NotebookForm open={!!nbForm} initial={nbForm} onClose={() => setNbForm(null)}
        onSave={(v) => {
          const s = useStore.getState()
          if (nbForm?.id) s.updateNotebook(nbForm.id, v)
          else { const id = s.createNotebook(v); s.go({ view: 'notebook', notebookId: id }) }
        }} />
      <Toasts />

      <AnimatePresence>
        {updateFn && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-5 right-5 left-5 sm:left-auto z-[130] card p-4 flex items-center gap-3 sm:w-96">
            <span className="size-10 rounded-xl grid place-items-center bg-accent-soft text-accent shrink-0"><RefreshCw size={18} /></span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold">Nuova versione disponibile</div>
              <div className="text-xs text-muted">Aggiorna per avere le ultime novità.</div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => updateFn()}>Aggiorna</button>
            <button className="icon-btn size-8" onClick={() => setUpdateFn(null)} aria-label="Più tardi"><X size={15} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {dragging && (
          <motion.div className="fixed inset-0 z-[150] grid place-items-center pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-accent/15 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="relative card px-10 py-8 text-center border-2 border-dashed !border-accent">
              <FileDown size={42} className="mx-auto text-accent mb-3" style={{ animation: 'float 1.6s ease-in-out infinite' }} />
              <div className="font-display text-2xl font-semibold">Rilascia per importare</div>
              <div className="text-sm text-muted mt-1">File .claudemd, .md o un backup .json</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppCtx.Provider>
  )
}
