import { useEffect, useMemo, useState } from 'react'
import { FileText, FolderPlus, BookOpen, Check } from 'lucide-react'
import { Modal, BookCover } from './ui'
import { useStore } from '../store'
import { parseBook } from '../lib/parser'
import { COVER_COLORS } from '../lib/format'

/** Dialogo per importare uno o più file .claudemd in un notebook. */
export default function ImportDialog({ files, onClose, defaultNotebook }) {
  const notebooks = useStore((s) => s.notebooks)
  const order = useStore((s) => s.notebookOrder)
  const { createNotebook, addDoc, go, toast } = useStore.getState()
  const parsed = useMemo(() => (files || []).map((f) => ({ ...f, book: parseBook(f.source, f.name) })), [files])
  const first = parsed[0]?.book.meta
  const [target, setTarget] = useState(defaultNotebook || 'new')
  const [name, setName] = useState('')
  useEffect(() => {
    setTarget(defaultNotebook || 'new')
    setName(first?.course || first?.title || 'Nuovo notebook')
  }, [files]) // eslint-disable-line

  const doImport = () => {
    let nb = target
    if (target === 'new') {
      nb = createNotebook({
        name: name.trim() || 'Nuovo notebook',
        emoji: first?.icon,
        color: COVER_COLORS[first?.color] ? first.color : undefined,
        description: parsed.length === 1 ? first?.subtitle || '' : '',
      })
    }
    const ids = parsed.map((p) => addDoc(nb, p.name, p.source))
    toast(parsed.length === 1 ? `"${parsed[0].book.meta.title}" importato` : `${parsed.length} file importati`)
    onClose()
    if (parsed.length === 1) go({ view: 'reader', notebookId: nb, docId: ids[0], page: 0 })
    else go({ view: 'notebook', notebookId: nb })
  }

  return (
    <Modal open={!!files?.length} onClose={onClose} title="Importa appunti" width={520}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annulla</button><button className="btn btn-primary" onClick={doImport}><Check size={16} /> Importa</button></>}>
      <div className="space-y-2 mb-5">
        {parsed.map((p, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl p-3 bg-surface-2 border border-line">
            <BookCover size="sm" color={p.book.meta.color} emoji={p.book.meta.icon || '📄'} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold truncate">{p.book.meta.title}</div>
              <div className="text-xs text-muted flex gap-2 flex-wrap mt-0.5">
                <span className="inline-flex items-center gap-1"><FileText size={12} />{p.name}</span>
                <span>· {p.book.pages.length} pagine</span>
                <span>· ~{p.book.readingMinutes} min</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Destinazione</div>
      <div className="space-y-1.5 max-h-60 overflow-auto pr-1">
        <label className={`flex items-center gap-3 rounded-2xl p-3 border cursor-pointer transition ${target === 'new' ? 'border-accent bg-accent-soft' : 'border-line hover:bg-surface-2'}`}>
          <input type="radio" className="sr-only" checked={target === 'new'} onChange={() => setTarget('new')} />
          <span className="size-9 rounded-xl grid place-items-center bg-accent text-white"><FolderPlus size={18} /></span>
          <div className="flex-1">
            <div className="text-sm font-semibold">Nuovo notebook</div>
            {target === 'new' && <input autoFocus className="input mt-2 h-9" value={name} onChange={(e) => setName(e.target.value)} onClick={(e) => e.stopPropagation()} placeholder="Nome del notebook" />}
          </div>
        </label>
        {order.map((id) => notebooks[id] && (
          <label key={id} className={`flex items-center gap-3 rounded-2xl p-3 border cursor-pointer transition ${target === id ? 'border-accent bg-accent-soft' : 'border-line hover:bg-surface-2'}`}>
            <input type="radio" className="sr-only" checked={target === id} onChange={() => setTarget(id)} />
            <BookCover size="sm" color={notebooks[id].color} emoji={notebooks[id].emoji} className="!w-9 !h-11 !text-lg" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold truncate">{notebooks[id].name}</div>
              <div className="text-xs text-muted">{notebooks[id].docIds.length} documenti</div>
            </div>
            {target === id && <BookOpen size={16} className="text-accent" />}
          </label>
        ))}
      </div>
    </Modal>
  )
}
