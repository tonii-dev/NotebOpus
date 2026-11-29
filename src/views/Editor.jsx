import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView, Decoration, MatchDecorator, ViewPlugin, keymap } from '@codemirror/view'
import { ArrowLeft, BookOpen, Download, Bold, Italic, Highlighter, Sigma, Plus, Check, AlertTriangle, AlertCircle, Info, Eye, Code2, Columns2, CircleHelp, Layers, Table, Workflow, ListOrdered, Clock, FileText, Quote } from 'lucide-react'
import { useStore, getBook, downloadText } from '../store'
import { validate, parseBook } from '../lib/parser'
import { CALLOUTS } from '../lib/format'
import ClaudeMD from '../components/ClaudeMD'
import { Menu, MenuItem } from '../components/ui'
import { ThemeToggle } from './Library'

/* evidenzia la sintassi .claudemd nell'editor */
const dirDeco = new MatchDecorator({
  regexp: /^\s*:{2,}[a-zA-Z-]*|:[a-z]+(?=\[)|^\+\+\+$|==[^=\n]+==/gm,
  decoration: () => Decoration.mark({ class: 'tok-directive' }),
})
const dirPlugin = ViewPlugin.fromClass(class {
  constructor(v) { this.decorations = dirDeco.createDeco(v) }
  update(u) { this.decorations = dirDeco.updateDeco(u, this.decorations) }
}, { decorations: (v) => v.decorations })

const SNIPPETS = {
  quiz: ':::quiz[Domanda?]\n- [ ] Risposta sbagliata\n- [x] Risposta corretta\n- [ ] Altra risposta\n\nSpiegazione della risposta.\n:::\n',
  flashcard: ':::flashcard[Domanda]\nRisposta\n:::\n',
  deck: '::::deck[Titolo del mazzo]\n:::flashcard[Domanda 1]\nRisposta 1\n:::\n\n:::flashcard[Domanda 2]\nRisposta 2\n:::\n::::\n',
  tabs: '::::tabs\n:::tab[Prima]\nContenuto della prima scheda.\n:::\n:::tab[Seconda]\nContenuto della seconda scheda.\n:::\n::::\n',
  columns: '::::columns\n:::col[Sinistra]\nTesto\n:::\n:::col[Destra]\nTesto\n:::\n::::\n',
  steps: ':::steps[Procedimento]\n1. Primo passo\n2. Secondo passo\n3. Terzo passo\n:::\n',
  timeline: ':::timeline[Cronologia]\n- **1900** Evento\n- **1950** Evento\n:::\n',
  keypoints: ':::keypoints\n- Primo concetto chiave\n- Secondo concetto chiave\n- Terzo concetto chiave\n:::\n',
  details: ':::details[Mostra di più]\nContenuto nascosto.\n:::\n',
  mermaid: '```mermaid\nflowchart LR\n  A[Inizio] --> B{Scelta}\n  B -->|Sì| C[Fine]\n  B -->|No| A\n```\n',
  code: '```python\nprint("Ciao")\n```\n',
  table: '| Colonna A | Colonna B |\n|---|---|\n| valore | valore |\n',
  math: '$$\n\\int_a^b f(x)\\,dx\n$$\n',
  page: '\n+++\n\n',
}

export default function Editor() {
  const route = useStore((s) => s.route)
  const doc = useStore((s) => s.docs[route.docId])
  const theme = useStore((s) => s.settings.theme)
  const { go, updateDoc, renameDoc, toast } = useStore.getState()
  const [value, setValue] = useState(doc?.source ?? '')
  const [saved, setSaved] = useState(true)
  const [line, setLine] = useState(1)
  const [mobileTab, setMobileTab] = useState('edit')
  const viewRef = useRef(null)
  const timer = useRef(null)

  useEffect(() => { if (!doc) go({ view: 'library' }) }, [doc]) // eslint-disable-line

  const book = useMemo(() => parseBook(value, doc?.name), [value, doc?.name])
  const issues = useMemo(() => validate(value), [value])
  const pageIdx = useMemo(() => {
    let idx = 0
    book.pages.forEach((p, i) => { if (p.startLine < line) idx = i })
    return idx
  }, [book, line])
  const page = book.pages[pageIdx]

  const save = useCallback((v) => { updateDoc(route.docId, v); setSaved(true) }, [route.docId]) // eslint-disable-line
  const onChange = (v) => {
    setValue(v); setSaved(false)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(v), 700)
  }
  useEffect(() => () => { clearTimeout(timer.current) }, [])
  // salva prima di uscire
  const latest = useRef(value); latest.current = value
  useEffect(() => () => { if (doc && latest.current !== useStore.getState().docs[route.docId]?.source) useStore.getState().updateDoc(route.docId, latest.current) }, []) // eslint-disable-line

  // posiziona il cursore sulla pagina da cui arrivi
  const onCreate = (view) => {
    viewRef.current = view
    const target = getBook(doc)?.pages[route.page ?? -1]
    if (target) {
      const ln = Math.min(view.state.doc.lines, target.startLine + 1)
      const pos = view.state.doc.line(ln).from
      view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'start' }) })
      setLine(ln)
    }
  }

  const insert = (text, wrap) => {
    const v = viewRef.current; if (!v) return
    const { from, to } = v.state.selection.main
    const selected = v.state.sliceDoc(from, to)
    let ins, cursor
    if (wrap) { ins = wrap[0] + (selected || wrap[2] || '') + wrap[1]; cursor = from + wrap[0].length + (selected || wrap[2] || '').length }
    else {
      const lineStart = v.state.doc.lineAt(from)
      const pre = lineStart.text.trim() && from === lineStart.to ? '\n\n' : ''
      ins = pre + text; cursor = from + ins.length
    }
    v.dispatch({ changes: { from, to, insert: ins }, selection: { anchor: cursor } })
    v.focus()
  }

  const extensions = useMemo(() => [
    markdown(), EditorView.lineWrapping, dirPlugin,
    keymap.of([
      { key: 'Mod-s', preventDefault: true, run: () => { save(latest.current); toast('Salvato'); return true } },
      { key: 'Mod-b', run: () => { insert(null, ['**', '**', 'testo']); return true } },
      { key: 'Mod-i', run: () => { insert(null, ['*', '*', 'testo']); return true } },
      { key: 'Mod-e', run: () => { insert(null, ['==', '==', 'testo']); return true } },
    ]),
    EditorView.updateListener.of((u) => { if (u.selectionSet || u.docChanged) setLine(u.state.doc.lineAt(u.state.selection.main.head).number) }),
  ], [save]) // eslint-disable-line

  const jump = (ln) => {
    const v = viewRef.current; if (!v) return
    const pos = v.state.doc.line(Math.min(Math.max(1, ln), v.state.doc.lines)).from
    v.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) }); v.focus()
    setMobileTab('edit')
  }

  if (!doc) return null
  const errors = issues.filter((i) => i.level === 'error').length
  const warns = issues.filter((i) => i.level === 'warning').length

  const Tool = ({ icon: Icon, label, onClick }) => (
    <button className="icon-btn size-8 shrink-0" title={label} onClick={onClick}><Icon size={16} /></button>
  )

  return (
    <div className="h-screen flex flex-col">
      <header className="h-14 shrink-0 px-3 flex items-center gap-2 border-b border-line bg-surface">
        <button className="icon-btn" onClick={() => go({ view: 'notebook', notebookId: route.notebookId })}><ArrowLeft size={18} /></button>
        <div className="min-w-0">
          <input className="bg-transparent font-semibold text-sm outline-none w-56 truncate hover:bg-surface-2 focus:bg-surface-2 rounded-md px-1.5 py-0.5" value={doc.name} onChange={(e) => renameDoc(doc.id, e.target.value)} />
          <div className="text-[11px] text-muted px-1.5 flex items-center gap-1.5">
            {saved ? <><Check size={11} className="text-emerald-500" /> Salvato</> : <><span className="size-1.5 rounded-full bg-amber-500 animate-pulse" /> Modifiche in corso…</>}
            <span>· {book.pages.length} pagine · {book.words} parole</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <div className="md:hidden flex p-1 rounded-xl bg-surface-2 border border-line mr-1">
            <button onClick={() => setMobileTab('edit')} className={`px-2.5 h-7 rounded-lg text-xs ${mobileTab === 'edit' ? 'bg-surface shadow' : 'text-muted'}`}><Code2 size={14} /></button>
            <button onClick={() => setMobileTab('preview')} className={`px-2.5 h-7 rounded-lg text-xs ${mobileTab === 'preview' ? 'bg-surface shadow' : 'text-muted'}`}><Eye size={14} /></button>
          </div>
          <ThemeToggle />
          <button className="icon-btn" title="Scarica .claudemd" onClick={() => downloadText(doc.name.endsWith('.claudemd') ? doc.name : doc.name + '.claudemd', value)}><Download size={17} /></button>
          <button className="btn btn-primary btn-sm h-9" onClick={() => { save(value); go({ view: 'reader', notebookId: route.notebookId, docId: doc.id, page: pageIdx }) }}><BookOpen size={15} /> <span className="hidden sm:inline">Leggi</span></button>
        </div>
      </header>

      {/* barra strumenti */}
      <div className="shrink-0 flex items-center gap-0.5 px-2 h-11 border-b border-line bg-surface overflow-x-auto">
        <Tool icon={Bold} label="Grassetto (Ctrl+B)" onClick={() => insert(null, ['**', '**', 'testo'])} />
        <Tool icon={Italic} label="Corsivo (Ctrl+I)" onClick={() => insert(null, ['*', '*', 'testo'])} />
        <Tool icon={Highlighter} label="Evidenzia (Ctrl+E)" onClick={() => insert(null, ['==', '==', 'testo'])} />
        <Tool icon={Sigma} label="Formula in linea" onClick={() => insert(null, ['$', '$', 'x^2'])} />
        <span className="w-px h-5 bg-line mx-1 shrink-0" />
        <Menu align="left" trigger={<button className="btn btn-ghost btn-sm shrink-0"><Plus size={14} /> Riquadro</button>}>
          <div className="max-h-80 overflow-auto">
            {Object.entries(CALLOUTS).map(([k, c]) => (
              <MenuItem key={k} onClick={() => insert(`:::${k}[Titolo]\nContenuto\n:::\n`)}><span className="font-mono text-xs text-accent w-20">{k}</span>{c.label}</MenuItem>
            ))}
          </div>
        </Menu>
        <Tool icon={CircleHelp} label="Quiz" onClick={() => insert(SNIPPETS.quiz)} />
        <Tool icon={Layers} label="Flashcard" onClick={() => insert(SNIPPETS.flashcard)} />
        <Tool icon={Columns2} label="Colonne" onClick={() => insert(SNIPPETS.columns)} />
        <Tool icon={ListOrdered} label="Passaggi" onClick={() => insert(SNIPPETS.steps)} />
        <Tool icon={Clock} label="Cronologia" onClick={() => insert(SNIPPETS.timeline)} />
        <Tool icon={Workflow} label="Diagramma" onClick={() => insert(SNIPPETS.mermaid)} />
        <Tool icon={Table} label="Tabella" onClick={() => insert(SNIPPETS.table)} />
        <Menu align="left" trigger={<button className="btn btn-ghost btn-sm shrink-0">Altro</button>}>
          <MenuItem onClick={() => insert(SNIPPETS.deck)}>Mazzo di flashcard</MenuItem>
          <MenuItem onClick={() => insert(SNIPPETS.tabs)}>Schede (tabs)</MenuItem>
          <MenuItem onClick={() => insert(SNIPPETS.keypoints)}>Punti chiave</MenuItem>
          <MenuItem onClick={() => insert(SNIPPETS.details)}>Sezione a scomparsa</MenuItem>
          <MenuItem onClick={() => insert(SNIPPETS.math)}>Blocco formula</MenuItem>
          <MenuItem onClick={() => insert(SNIPPETS.code)}>Blocco di codice</MenuItem>
          <MenuItem onClick={() => insert(null, [':term[', ']{def="Definizione"}', 'termine'])}>Termine con definizione</MenuItem>
          <MenuItem onClick={() => insert(':slide[1]')}>Riferimento slide</MenuItem>
          <MenuItem onClick={() => insert(null, [':badge[', ']{c=green}', 'etichetta'])}>Etichetta</MenuItem>
          <MenuItem onClick={() => insert(null, [':kbd[', ']', 'Ctrl'])}>Tasto</MenuItem>
          <MenuItem onClick={() => insert('::divider\n')}>Separatore</MenuItem>
          <MenuItem icon={FileText} onClick={() => insert(SNIPPETS.page)}>Interruzione di pagina</MenuItem>
        </Menu>
      </div>

      <div className="flex-1 min-h-0 flex">
        <div className={`flex-1 min-w-0 flex flex-col ${mobileTab === 'edit' ? 'flex' : 'hidden'} md:flex`}>
          <div className="flex-1 min-h-0 overflow-hidden">
            <CodeMirror value={value} height="100%" theme={theme === 'dark' ? 'dark' : 'light'} extensions={extensions} onChange={onChange} onCreateEditor={onCreate}
              basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: false }} className="h-full" />
          </div>
          {issues.length > 0 && (
            <div className="shrink-0 max-h-36 overflow-auto border-t border-line bg-surface-2 text-xs">
              <div className="px-3 py-1.5 font-semibold text-muted sticky top-0 bg-surface-2 flex gap-3">
                <span>Controllo formato</span>
                {errors > 0 && <span className="text-rose-500">{errors} errori</span>}
                {warns > 0 && <span className="text-amber-500">{warns} avvisi</span>}
              </div>
              {issues.map((i, k) => (
                <button key={k} onClick={() => jump(i.line)} className="w-full flex gap-2 items-start px-3 py-1 text-left hover:bg-surface">
                  {i.level === 'error' ? <AlertCircle size={13} className="text-rose-500 mt-0.5 shrink-0" /> : i.level === 'warning' ? <AlertTriangle size={13} className="text-amber-500 mt-0.5 shrink-0" /> : <Info size={13} className="text-sky-500 mt-0.5 shrink-0" />}
                  <span className="font-mono text-muted w-10 shrink-0">r.{i.line}</span><span>{i.msg}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={`flex-1 min-w-0 overflow-auto bg-bg border-l border-line ${mobileTab === 'preview' ? 'block' : 'hidden'} md:block`}>
          <div className="sticky top-0 z-10 glass border-b border-line/60 px-4 h-10 flex items-center gap-2 text-xs text-muted">
            <Eye size={14} /> Anteprima · pagina {pageIdx + 1} di {book.pages.length}
            <span className="truncate font-semibold text-ink">{page?.title}</span>
          </div>
          <div className="p-4 sm:p-8">
            <article className="paper px-5 sm:px-10 py-8 max-w-3xl mx-auto" style={{ '--fs': '16px' }}>
              {page ? <ClaudeMD source={page.source} /> : <div className="text-muted text-sm">Inizia a scrivere…</div>}
            </article>
          </div>
        </div>
      </div>
    </div>
  )
}
