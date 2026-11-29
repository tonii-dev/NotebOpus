import { useEffect, useState } from 'react'
import { Modal, BookCover } from './ui'
import { COVER_COLORS } from '../lib/format'
import { EMOJI } from '../store'

const MORE = ['📗', '📕', '📙', '🔬', '🧮', '📊', '⚖️', '🩺', '🎨', '🎼', '🏗️', '🚀', '🌱', '🔥', '⚡', '📜', '🗺️', '🧩']

export default function NotebookForm({ open, initial, onClose, onSave }) {
  const [v, setV] = useState({ name: '', description: '', emoji: '📘', color: 'indigo' })
  useEffect(() => { if (open) setV({ name: '', description: '', emoji: '📘', color: 'indigo', ...initial }) }, [open]) // eslint-disable-line
  const save = () => { onSave({ ...v, name: v.name.trim() || 'Nuovo notebook' }); onClose() }
  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Modifica notebook' : 'Nuovo notebook'} width={520}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annulla</button><button className="btn btn-primary" onClick={save}>{initial?.id ? 'Salva' : 'Crea notebook'}</button></>}>
      <div className="flex gap-5 items-start">
        <BookCover size="md" color={v.color} emoji={v.emoji} className="transition-all duration-300 hidden sm:block" />
        <div className="flex-1 space-y-3">
          <input className="input" autoFocus placeholder="Es. Analisi Matematica 1" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} />
          <textarea className="input !h-20 py-2.5 resize-none" placeholder="Descrizione (facoltativa)" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </div>
      </div>
      <div className="text-xs font-semibold uppercase tracking-wider text-muted mt-5 mb-2">Colore</div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(COVER_COLORS).map(([k, [a, b]]) => (
          <button key={k} onClick={() => setV({ ...v, color: k })} aria-label={k}
            className={`size-8 rounded-full transition ${v.color === k ? 'ring-2 ring-offset-2 ring-accent ring-offset-surface scale-110' : 'hover:scale-110'}`}
            style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} />
        ))}
      </div>
      <div className="text-xs font-semibold uppercase tracking-wider text-muted mt-5 mb-2">Icona</div>
      <div className="flex flex-wrap gap-1">
        {[...EMOJI, ...MORE].map((e) => (
          <button key={e} onClick={() => setV({ ...v, emoji: e })} className={`size-9 rounded-xl text-xl transition ${v.emoji === e ? 'bg-accent-soft scale-110' : 'hover:bg-surface-2'}`}>{e}</button>
        ))}
      </div>
    </Modal>
  )
}
