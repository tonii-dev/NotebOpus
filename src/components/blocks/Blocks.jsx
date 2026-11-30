import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  StickyNote, Info, Lightbulb, Star, TriangleAlert, OctagonAlert, BookMarked, Sigma, PenLine,
  SquareFunction, FlaskConical, Target, Telescope, ListChecks, CircleHelp, Brain, CircleX, Quote,
  ChevronDown, Check, X, RotateCcw, Copy, Presentation, ArrowUpRight, Layers, Repeat2,
} from 'lucide-react'
import { CALLOUTS } from '../../lib/format'

const ICONS = { StickyNote, Info, Lightbulb, Star, TriangleAlert, OctagonAlert, BookMarked, Sigma, PenLine, FunctionSquare: SquareFunction, FlaskConical, Target, Telescope, ListChecks, CircleHelp, Brain, CircleX, Quote }

/** Contesto fornito dal lettore (navigazione tra pagine, callback di studio). */
export const ReaderCtx = createContext({ goToTitle: null, onQuizAnswer: null })
/** Presente solo durante l'esportazione in PDF: i blocchi si rendono in versione statica. */
export const PrintCtx = createContext(null)
const LETTERS = 'ABCDEFGHIJ'

const real = (children) => Children.toArray(children).filter((c) => !(typeof c === 'string' && !c.trim()))
const is = (el, Comp) => isValidElement(el) && el.type === Comp

/* ───────── Titolo ([label] della direttiva) ───────── */
export function Title({ children }) {
  return <span className="cmd-title-text">{children}</span>
}

/* ───────── Callout ───────── */
export function Callout({ node, kind, collapsed, open: openAttr, children, title, ...rest }) {
  const def = CALLOUTS[kind] ?? { label: kind ? kind[0].toUpperCase() + kind.slice(1) : 'Nota', icon: 'StickyNote', tone: 'slate' }
  const Icon = ICONS[def.icon] ?? StickyNote
  const kids = real(children)
  const titleEl = kids.find((k) => is(k, Title))
  const body = kids.filter((k) => !is(k, Title))
  const collapsible = collapsed !== undefined
  const P = useContext(PrintCtx)
  const [open, setOpen] = useState(!collapsible || !!P)
  const tone = rest.color || rest.c || def.tone
  return (
    <div className="callout" data-tone={tone} data-kind={kind} data-open={open}>
      <button
        type="button"
        className="callout-head"
        onClick={() => collapsible && setOpen((o) => !o)}
        style={{ cursor: collapsible ? 'pointer' : 'default' }}
        tabIndex={collapsible ? 0 : -1}
      >
        <span className="callout-icon"><Icon size={16} strokeWidth={2.2} /></span>
        <span className="callout-kind">{def.label}</span>
        {titleEl && <span className="callout-title">{titleEl}</span>}
        {collapsible && <ChevronDown size={16} className="ml-auto transition-transform" style={{ transform: open ? 'rotate(180deg)' : 'none' }} />}
      </button>
      {open && body.length > 0 && <div className="callout-body">{body}</div>}
    </div>
  )
}

/* ───────── Details (a scomparsa) ───────── */
export function Details({ node, children, open }) {
  const kids = real(children)
  const titleEl = kids.find((k) => is(k, Title))
  const body = kids.filter((k) => !is(k, Title))
  const P = useContext(PrintCtx)
  const [isOpen, setOpen] = useState(open !== undefined || !!P)
  return (
    <div className="cmd-details" data-open={isOpen}>
      <button type="button" className="cmd-details-head" onClick={() => setOpen((o) => !o)}>
        <ChevronDown size={16} className="transition-transform" style={{ transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
        <span>{titleEl ?? 'Mostra dettagli'}</span>
      </button>
      <div className="cmd-details-body" hidden={!isOpen}>{body}</div>
    </div>
  )
}

/* ───────── Quiz ───────── */
const QuizCtx = createContext(null)

export function Quiz({ node, children, multi }) {
  const { onQuizAnswer } = useContext(ReaderCtx)
  const P = useContext(PrintCtx)
  const kids = real(children)
  const titleEl = kids.find((k) => is(k, Title))
  const [picked, setPicked] = useState([])
  const [revealed, setRevealed] = useState(false)
  const qid = useId()

  // conta e indicizza le opzioni
  let correctCount = 0
  const body = kids.filter((k) => !is(k, Title)).map((k) => {
    if (!is(k, Options)) return k
    let i = 0
    const opts = real(k.props.children).map((o) => {
      if (!is(o, Option)) return o
      if (o.props.correct === 'yes') correctCount++
      return cloneElement(o, { idx: i++, key: i })
    })
    return cloneElement(k, { children: opts })
  })
  const isMulti = multi !== undefined || correctCount > 1
  const explanation = body.find((k) => is(k, Explanation))
  const rest = body.filter((k) => !is(k, Explanation))

  if (P) {
    const opts = [], correct = []
    body.forEach((k) => is(k, Options) && real(k.props.children).forEach((o) => {
      if (!is(o, Option)) return
      if (o.props.correct === 'yes') correct.push(LETTERS[opts.length])
      opts.push(o.props.children)
    }))
    return (
      <div className="pq">
        <div className="pq-head"><span className="pq-num">Quiz</span>{isMulti && <span className="pq-multi">più risposte corrette</span>}</div>
        {titleEl && <div className="cmd-quiz-q">{titleEl}</div>}
        {rest.filter((k) => !is(k, Options))}
        <ol className="pq-opts">
          {opts.map((c, i) => <li key={i}><span className="pq-letter">{LETTERS[i]}</span><div className="pq-text">{c}</div></li>)}
        </ol>
        <div className="pq-answer">
          <div className="pq-correct">Risposta corretta: <b>{correct.join(', ') || '—'}</b></div>
          {explanation}
        </div>
      </div>
    )
  }

  const ctx = {
    picked, revealed, isMulti,
    pick(i, correct) {
      if (revealed) return
      if (isMulti) setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))
      else { setPicked([i]); setRevealed(true); onQuizAnswer?.(correct) }
    },
  }
  const verify = () => {
    setRevealed(true)
    const opts = []
    // ricostruisce correttezza: tutte e sole le corrette selezionate
    body.forEach((k) => is(k, Options) && real(k.props.children).forEach((o) => is(o, Option) && opts.push(o.props)))
    const ok = opts.every((o) => (o.correct === 'yes') === picked.includes(o.idx))
    onQuizAnswer?.(ok)
  }
  return (
    <QuizCtx.Provider value={ctx}>
      <div className="cmd-quiz" data-nohl-ui>
        <div className="cmd-quiz-head">
          <span className="cmd-quiz-badge"><CircleHelp size={15} /> Quiz</span>
          {isMulti && <span className="text-xs opacity-60">più risposte corrette</span>}
        </div>
        {titleEl && <div className="cmd-quiz-q">{titleEl}</div>}
        {rest}
        <div className="cmd-quiz-actions">
          {isMulti && !revealed && (
            <button className="btn btn-primary btn-sm" disabled={!picked.length} onClick={verify}>Verifica</button>
          )}
          {revealed && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setPicked([]); setRevealed(false) }} aria-describedby={qid}>
              <RotateCcw size={14} /> Riprova
            </button>
          )}
        </div>
        {revealed && explanation}
      </div>
    </QuizCtx.Provider>
  )
}
export function Question({ node, children }) { return <div className="cmd-quiz-q">{children}</div> }
export function Options({ node, children }) { return <ul className="cmd-options">{children}</ul> }
export function Option({ node, children, correct, idx }) {
  const q = useContext(QuizCtx)
  if (!q) return <li>{children}</li>
  const sel = q.picked.includes(idx)
  const ok = correct === 'yes'
  let state = sel ? 'selected' : 'idle'
  if (q.revealed) state = ok ? 'correct' : sel ? 'wrong' : 'dim'
  return (
    <li className="cmd-option" data-state={state} onClick={() => q.pick(idx, ok)} role="button" tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), q.pick(idx, ok))}>
      <span className="cmd-option-mark">
        {q.revealed && ok ? <Check size={14} strokeWidth={3} /> : q.revealed && sel ? <X size={14} strokeWidth={3} /> : String.fromCharCode(65 + (idx ?? 0))}
      </span>
      <div className="cmd-option-body">{children}</div>
    </li>
  )
}
export function Explanation({ node, children }) {
  return <div className="cmd-explanation"><div className="cmd-explanation-label">Spiegazione</div>{children}</div>
}

/* ───────── Flashcard ───────── */
export function Flashcard({ node, children }) {
  const [flip, setFlip] = useState(false)
  const P = useContext(PrintCtx)
  const kids = real(children)
  const front = kids.find((k) => is(k, Front))
  const back = kids.find((k) => is(k, Back))
  if (P) {
    return (
      <div className="pf">
        <span className="pf-num">Flashcard</span>
        <div className="pf-front">{front}</div>
        <div className="pf-answer">{back}</div>
      </div>
    )
  }
  return (
    <div className="cmd-flashcard" data-flip={flip} onClick={(e) => { if (!window.getSelection()?.toString()) setFlip((f) => !f) }}
      role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setFlip((f) => !f))}>
      <div className="cmd-flashcard-inner">
        <div className="cmd-face cmd-face-front">
          <span className="cmd-face-label"><Layers size={13} /> Domanda</span>
          {front}
          <span className="cmd-face-hint"><Repeat2 size={13} /> tocca per girare</span>
        </div>
        <div className="cmd-face cmd-face-back">
          <span className="cmd-face-label"><Check size={13} /> Risposta</span>
          {back}
        </div>
      </div>
    </div>
  )
}
export function Front({ node, children }) { return <div className="cmd-face-content">{children}</div> }
export function Back({ node, children }) { return <div className="cmd-face-content">{children}</div> }
export function Deck({ node, children }) {
  const P = useContext(PrintCtx)
  const kids = real(children)
  const titleEl = kids.find((k) => is(k, Title))
  const body = kids.filter((k) => !is(k, Title))
  if (P) return <div className="pdeck">{titleEl && <div className="cmd-block-title">{titleEl}</div>}{body}</div>
  return (
    <div className="cmd-deck">
      <div className="cmd-deck-head"><Layers size={16} /> <span>{titleEl ?? 'Flashcard'}</span><span className="ml-auto text-xs opacity-60">{body.filter((b) => is(b, Flashcard)).length} carte</span></div>
      <div className="cmd-deck-grid">{body}</div>
    </div>
  )
}

/* ───────── Tabs ───────── */
export function Tabs({ node, children }) {
  const tabs = real(children).filter((k) => is(k, Tab))
  const [i, setI] = useState(0)
  const P = useContext(PrintCtx)
  if (P) {
    return (
      <div className="ptabs">
        {tabs.map((t, j) => (
          <div key={j} className="ptab">
            <div className="cmd-col-title">{real(t.props.children).find((k) => is(k, Title)) ?? `Scheda ${j + 1}`}</div>
            {t}
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="cmd-tabs">
      <div className="cmd-tabs-bar" role="tablist">
        {tabs.map((t, j) => {
          const title = real(t.props.children).find((k) => is(k, Title))
          return (
            <button key={j} role="tab" aria-selected={i === j} className="cmd-tab-btn" onClick={() => setI(j)}>
              {title ?? `Scheda ${j + 1}`}
            </button>
          )
        })}
      </div>
      <div className="cmd-tabs-panel">{tabs[i]}</div>
    </div>
  )
}
export function Tab({ node, children }) {
  return <div>{real(children).filter((k) => !is(k, Title))}</div>
}

/* ───────── Colonne ───────── */
export function Columns({ node, children }) {
  const cols = real(children).filter((k) => is(k, Col))
  return <div className="cmd-columns" style={{ '--cols': Math.max(1, cols.length) }}>{cols}</div>
}
export function Col({ node, children }) {
  const kids = real(children)
  const titleEl = kids.find((k) => is(k, Title))
  return <div className="cmd-col">{titleEl && <div className="cmd-col-title">{titleEl}</div>}{kids.filter((k) => !is(k, Title))}</div>
}

/* ───────── Contenitori stilistici ───────── */
const styled = (cls) => function Styled({ node, children }) {
  const kids = real(children)
  const titleEl = kids.find((k) => is(k, Title))
  return <div className={cls}>{titleEl && <div className="cmd-block-title">{titleEl}</div>}{kids.filter((k) => !is(k, Title))}</div>
}
export const Steps = styled('cmd-steps')
export const Timeline = styled('cmd-timeline')
export const Keypoints = styled('cmd-keypoints')
export const SlidesBox = styled('cmd-slidesbox')

/* ───────── In linea ───────── */
export function Hl({ node, children, c }) { return <mark className="hl-mark" data-c={c || 'yellow'}>{children}</mark> }
export function U({ node, children, c }) { return <span className="u-mark" data-c={c || 'accent'}>{children}</span> }
export function Kbd({ node, children }) { return <kbd>{children}</kbd> }
export function Badge({ node, children, c }) { return <span className="cmd-badge" data-c={c || 'accent'}>{children}</span> }
export function SlideRef({ node, children, n }) {
  return <span className="cmd-slide" title="Riferimento alle slide originali"><Presentation size={12} />Slide {n ?? children}</span>
}
export function Term({ node, children, def }) {
  const [open, setOpen] = useState(false)
  const P = useContext(PrintCtx)
  if (P) return <span className="cmd-term" data-def={def || ''}>{children}</span>
  return (
    <span className="cmd-term" tabIndex={0} onClick={() => setOpen((o) => !o)} onBlur={() => setOpen(false)} data-open={open}>
      {children}
      {def && <span className="cmd-term-pop" role="tooltip">{def}</span>}
    </span>
  )
}
export function Ref({ node, children, to }) {
  const { goToTitle } = useContext(ReaderCtx)
  const P = useContext(PrintCtx)
  const target = to || (typeof children === 'string' ? children : Children.toArray(children).join(''))
  if (P) {
    const idx = P.resolveTitle?.(String(target))
    return idx >= 0 ? <a className="print-ref" href={`#p-${idx}`}>{children}</a> : <span>{children}</span>
  }
  return (
    <button type="button" className="cmd-ref" onClick={() => goToTitle?.(String(target))}>
      {children}<ArrowUpRight size={12} />
    </button>
  )
}

/* ───────── Foglie ───────── */
export function Youtube({ node, id, start }) {
  const P = useContext(PrintCtx)
  if (!id) return null
  if (P) {
    const url = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}${start ? `&t=${parseInt(start)}s` : ''}`
    return <div className="pvideo"><span className="pvideo-icon">▶</span><span>Video: <a href={url}>{url.replace('https://www.', '')}</a></span></div>
  }
  return (
    <div className="cmd-video">
      <iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}${start ? `?start=${parseInt(start)}` : ''}`}
        title="Video" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
    </div>
  )
}
export function Progress({ node, value = 0, children, label }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className="cmd-progress">
      <div className="flex justify-between text-sm mb-1.5"><span>{children?.length ? children : label}</span><span className="tabular-nums opacity-70">{v}%</span></div>
      <div className="cmd-progress-track"><div className="cmd-progress-bar" style={{ width: v + '%' }} /></div>
    </div>
  )
}
export function Divider() { return <div className="cmd-divider"><span>✦</span></div> }

/* ───────── Codice ───────── */
export function CodeBlock({ node, children }) {
  const code = Children.toArray(children)[0]
  const cls = code?.props?.className || ''
  const lang = (cls.match(/language-([\w+#-]+)/) || [])[1]
  const raw = useMemo(() => toText(code?.props?.children), [code])
  const [copied, setCopied] = useState(false)
  if (lang === 'mermaid') return <Mermaid chart={raw} />
  return (
    <div className="cmd-code">
      <div className="cmd-code-bar">
        <span>{lang || 'testo'}</span>
        <button type="button" onClick={() => { navigator.clipboard?.writeText(raw); setCopied(true); setTimeout(() => setCopied(false), 1400) }}>
          {copied ? <><Check size={13} /> Copiato</> : <><Copy size={13} /> Copia</>}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  )
}
function toText(c) {
  if (c == null) return ''
  if (typeof c === 'string' || typeof c === 'number') return String(c)
  if (Array.isArray(c)) return c.map(toText).join('')
  if (isValidElement(c)) return toText(c.props.children)
  return ''
}

let mermaidSeq = 0
let mermaidMod = null
export function Mermaid({ chart }) {
  const ref = useRef(null)
  const [err, setErr] = useState(null)
  const P = useContext(PrintCtx)
  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        mermaidMod ??= (await import('mermaid')).default
        const dark = !P && document.documentElement.dataset.theme === 'dark'
        mermaidMod.initialize({
          startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'neutral',
          fontFamily: 'Inter Variable, system-ui, sans-serif',
        })
        const { svg } = await mermaidMod.render('mmd' + ++mermaidSeq, chart.trim())
        if (!dead && ref.current) { ref.current.innerHTML = svg; setErr(null) }
      } catch (e) { if (!dead) setErr(String(e?.message || e)) }
    })()
    return () => { dead = true }
  }, [chart])
  return (
    <figure className="cmd-mermaid" data-nohl-ui>
      {err ? <pre className="text-xs text-rose-500 whitespace-pre-wrap">Diagramma non valido:{'\n'}{err}</pre> : <div ref={ref} className="cmd-mermaid-svg"><div className="skeleton h-32" /></div>}
    </figure>
  )
}

/* ───────── Immagini e tabelle ───────── */
export function Img({ node, src, alt, title }) {
  const [zoom, setZoom] = useState(false)
  return (
    <>
      <span className="cmd-figure">
        <img src={src} alt={alt} loading="lazy" onClick={() => setZoom(true)} />
        {(title || alt) && <span className="cmd-caption">{title || alt}</span>}
      </span>
      {zoom && (
        <span className="lightbox" onClick={() => setZoom(false)}>
          <img src={src} alt={alt} />
        </span>
      )}
    </>
  )
}
export function Table({ node, children }) { return <div className="cmd-table"><table>{children}</table></div> }
export function A({ node, href = '', children }) {
  const ext = /^https?:/.test(href)
  return <a href={href} target={ext ? '_blank' : undefined} rel={ext ? 'noreferrer noopener' : undefined}>{children}</a>
}
