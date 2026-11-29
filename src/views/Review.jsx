import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, Layers, CircleHelp, Trophy, RotateCcw, ChevronRight, Sparkles, Check, Flame } from 'lucide-react'
import { useStore, getBook } from '../store'
import { extractStudyItems } from '../lib/parser'
import ClaudeMD from '../components/ClaudeMD'
import { ReaderCtx } from '../components/blocks/Blocks'
import { ThemeToggle } from './Library'
import { coverGradient } from '../components/ui'

const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }

export default function Review() {
  const route = useStore((s) => s.route)
  const nb = useStore((s) => s.notebooks[route.notebookId])
  const docs = useStore((s) => s.docs)
  const cards = useStore((s) => s.cards)
  const { go, gradeCard } = useStore.getState()
  const [mode, setMode] = useState(null) // 'cards' | 'quiz'
  const [queue, setQueue] = useState([])
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [results, setResults] = useState([])
  const [answered, setAnswered] = useState(null)

  useEffect(() => { if (!nb) go({ view: 'library' }) }, [nb]) // eslint-disable-line

  const items = useMemo(() => (nb ? nb.docIds.flatMap((id) => { const b = getBook(docs[id]); return b ? extractStudyItems(b, id).map((x) => ({ ...x, docId: id, docTitle: b.meta.title })) : [] }) : []), [nb, docs])
  const allCards = items.filter((x) => x.kind === 'card')
  const quizzes = items.filter((x) => x.kind === 'quiz')
  const now = Date.now()
  const due = allCards.filter((c) => !cards[c.id] || cards[c.id].due <= now)
  const mastered = allCards.filter((c) => (cards[c.id]?.box ?? 0) >= 4).length

  const start = (m, all = false) => {
    setMode(m); setI(0); setFlip(false); setResults([]); setAnswered(null)
    if (m === 'cards') {
      const pool = all || !due.length ? allCards : due
      setQueue(shuffle(pool).sort((a, b) => (cards[a.id]?.box ?? -1) - (cards[b.id]?.box ?? -1)).slice(0, 30))
    } else setQueue(shuffle(quizzes))
  }

  const item = queue[i]
  const done = mode && i >= queue.length
  const advance = () => { setFlip(false); setAnswered(null); setTimeout(() => setI((x) => x + 1), flip ? 160 : 0) }
  const grade = (g) => { gradeCard(item.id, g); setResults((r) => [...r, g]); advance() }

  useEffect(() => {
    if (mode !== 'cards' || done) return
    const k = (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlip((f) => !f) }
      if (flip && ['1', '2', '3', '4'].includes(e.key)) grade(['again', 'hard', 'good', 'easy'][+e.key - 1])
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  if (!nb) return null
  const quizCtx = { goToTitle: null, onQuizAnswer: (ok) => { if (answered === null) { setAnswered(ok); setResults((r) => [...r, ok]) } } }
  const score = mode === 'quiz' ? results.filter(Boolean).length : results.filter((g) => g === 'good' || g === 'easy').length

  return (
    <div className="min-h-screen flex flex-col">
      <header className="h-16 px-4 flex items-center gap-3 max-w-4xl w-full mx-auto">
        <button className="btn btn-ghost -ml-2" onClick={() => (mode ? setMode(null) : go({ view: 'notebook', notebookId: nb.id }))}><ArrowLeft size={18} /> {mode ? 'Ripasso' : nb.name}</button>
        {mode && !done && (
          <div className="flex-1 flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-surface-2 border border-line overflow-hidden"><motion.div className="h-full bg-accent rounded-full" animate={{ width: `${(i / queue.length) * 100}%` }} /></div>
            <span className="text-xs text-muted tabular-nums">{i + 1}/{queue.length}</span>
          </div>
        )}
        <div className="ml-auto"><ThemeToggle /></div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 pb-16">
        {!mode && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="text-center py-8">
              <span className="inline-grid size-16 rounded-3xl place-items-center text-3xl shadow-xl mb-4" style={{ background: coverGradient(nb.color) }}>{nb.emoji}</span>
              <h1 className="font-display text-4xl font-semibold">Ripasso</h1>
              <p className="text-muted mt-2">{nb.name}</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="card p-6 relative overflow-hidden">
                <div className="absolute -right-6 -top-6 size-32 rounded-full bg-accent/10" />
                <Layers className="text-accent mb-4" size={28} />
                <h2 className="font-display text-2xl font-semibold">Flashcard</h2>
                <p className="text-sm text-muted mt-1">Ripetizione dilazionata: le carte che sbagli tornano prima.</p>
                <div className="grid grid-cols-3 gap-2 my-5 text-center">
                  <div className="rounded-xl bg-surface-2 p-2.5"><div className="font-display text-2xl font-semibold">{allCards.length}</div><div className="text-[11px] text-muted">totali</div></div>
                  <div className="rounded-xl bg-accent-soft p-2.5"><div className="font-display text-2xl font-semibold text-accent">{due.length}</div><div className="text-[11px] text-muted">da ripassare</div></div>
                  <div className="rounded-xl bg-surface-2 p-2.5"><div className="font-display text-2xl font-semibold text-emerald-500">{mastered}</div><div className="text-[11px] text-muted">imparate</div></div>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-primary flex-1" disabled={!allCards.length} onClick={() => start('cards')}><Flame size={16} /> {due.length ? `Ripassa ${Math.min(30, due.length)}` : 'Ripassa comunque'}</button>
                  {due.length > 0 && due.length < allCards.length && <button className="btn btn-outline" onClick={() => start('cards', true)}>Tutte</button>}
                </div>
              </div>
              <div className="card p-6 relative overflow-hidden">
                <div className="absolute -right-6 -top-6 size-32 rounded-full bg-amber-400/10" />
                <CircleHelp className="text-amber-500 mb-4" size={28} />
                <h2 className="font-display text-2xl font-semibold">Quiz</h2>
                <p className="text-sm text-muted mt-1">Tutte le domande del notebook, in ordine casuale.</p>
                <div className="rounded-xl bg-surface-2 p-2.5 my-5 text-center"><div className="font-display text-2xl font-semibold">{quizzes.length}</div><div className="text-[11px] text-muted">domande</div></div>
                <button className="btn btn-primary w-full" disabled={!quizzes.length} onClick={() => start('quiz')}><Sparkles size={16} /> Inizia il quiz</button>
              </div>
            </div>
            {!items.length && <p className="text-center text-sm text-muted mt-8">Questo notebook non contiene ancora flashcard (<code>:::flashcard</code>) o quiz (<code>:::quiz</code>).</p>}
          </motion.div>
        )}

        {mode === 'cards' && !done && item && (
          <div className="pt-6">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: -80, rotate: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
                <div className="cmd-flashcard !text-base" data-flip={flip} onClick={() => setFlip((f) => !f)} style={{ perspective: 1600 }}>
                  <div className="cmd-flashcard-inner">
                    <div className="cmd-face cmd-face-front !min-h-[320px] !p-8 sm:!p-12">
                      <span className="cmd-face-label">Domanda · {item.docTitle}</span>
                      <div className="cmd-face-content cmd-prose !text-2xl" style={{ '--fs': '24px' }}><ClaudeMD source={item.front} /></div>
                      <span className="cmd-face-hint">Spazio o tocca per girare</span>
                    </div>
                    <div className="cmd-face cmd-face-back !min-h-[320px] !p-8 sm:!p-12">
                      <span className="cmd-face-label">Risposta</span>
                      <div className="cmd-face-content" style={{ '--fs': '19px' }}><ClaudeMD source={item.back} /></div>
                      <span className="text-[11px] text-muted mt-auto">da “{item.pageTitle}”</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
            <div className="mt-8 h-16">
              {flip ? (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-4 gap-2">
                  {[['again', 'Di nuovo', 'bg-rose-500'], ['hard', 'Difficile', 'bg-amber-500'], ['good', 'Bene', 'bg-emerald-500'], ['easy', 'Facile', 'bg-sky-500']].map(([g, l, c], k) => (
                    <button key={g} onClick={() => grade(g)} className={`btn h-14 text-white ${c} flex-col !gap-0`}>
                      <span>{l}</span><span className="text-[10px] opacity-75">{k + 1}</span>
                    </button>
                  ))}
                </motion.div>
              ) : (
                <button className="btn btn-outline w-full h-14" onClick={() => setFlip(true)}>Mostra risposta</button>
              )}
            </div>
          </div>
        )}

        {mode === 'quiz' && !done && item && (
          <div className="pt-6">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                <div className="text-xs text-muted mb-3">{item.docTitle} · {item.pageTitle}</div>
                <ReaderCtx.Provider value={quizCtx}>
                  <div style={{ '--fs': '19px' }}><ClaudeMD source={item.source} /></div>
                </ReaderCtx.Provider>
              </motion.div>
            </AnimatePresence>
            <div className="mt-6 flex justify-end">
              <button className="btn btn-primary h-12 px-6" disabled={answered === null} onClick={advance}>{i === queue.length - 1 ? 'Vedi risultato' : 'Avanti'} <ChevronRight size={16} /></button>
            </div>
          </div>
        )}

        {done && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card p-10 text-center mt-10 max-w-lg mx-auto">
            <motion.div initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', delay: 0.15 }}
              className="size-20 rounded-3xl grid place-items-center mx-auto bg-accent-soft text-accent"><Trophy size={38} /></motion.div>
            <h2 className="font-display text-3xl font-semibold mt-5">Sessione completata!</h2>
            <p className="text-muted mt-2">
              {mode === 'quiz' ? `${score} risposte corrette su ${queue.length}` : `${score} carte ricordate bene su ${queue.length}`}
            </p>
            <div className="mt-5 h-3 rounded-full bg-surface-2 overflow-hidden"><motion.div className="h-full bg-emerald-500 rounded-full" initial={{ width: 0 }} animate={{ width: `${(score / Math.max(1, queue.length)) * 100}%` }} transition={{ duration: 0.8, delay: 0.3 }} /></div>
            <div className="flex gap-2 justify-center mt-8">
              <button className="btn btn-outline" onClick={() => start(mode, true)}><RotateCcw size={16} /> Ricomincia</button>
              <button className="btn btn-primary" onClick={() => setMode(null)}><Check size={16} /> Fatto</button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  )
}
