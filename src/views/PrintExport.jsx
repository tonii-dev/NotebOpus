import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, FileDown, Loader2, CircleHelp, Layers, KeyRound, TriangleAlert } from 'lucide-react'
import { useStore, getBook } from '../store'
import ClaudeMD from '../components/ClaudeMD'
import { PrintCtx } from '../components/blocks/Blocks'
import { COVER_COLORS } from '../lib/format'
import printCss from '../print/print.css?raw'
import bookCss from '../print/book.css?raw'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

/* ───────── il libro, renderizzato fuori schermo ───────── */
function PrintBook({ book, docName }) {
  const m = book.meta
  const [a, b] = COVER_COLORS[m.color] ?? COVER_COLORS.indigo
  const resolveTitle = useMemo(() => {
    const pages = book.pages.map((p) => p.title.toLowerCase())
    return (t) => {
      const q = t.toLowerCase().trim()
      const i = pages.indexOf(q)
      return i >= 0 ? i : pages.findIndex((p) => p.includes(q))
    }
  }, [book])
  const date = m.date ? new Date(m.date) : null
  return (
    <PrintCtx.Provider value={{ resolveTitle }}>
      <div className="p-cover">
        <div className="p-cover-bg" style={{ background: `linear-gradient(140deg, ${a}, ${b})` }} />
        <div className="p-cover-inner">
          {m.course && <div className="p-cover-course">{m.course}</div>}
          <div className="p-cover-icon">{m.icon || '📘'}</div>
          <div className="p-cover-title p-booktitle">{m.title}</div>
          {m.subtitle && <div className="p-cover-sub">{m.subtitle}</div>}
          {m.tags?.length > 0 && <div className="p-cover-tags">{m.tags.map((t) => <span key={t}>#{t}</span>)}</div>}
          <div className="p-cover-meta">
            <div>{m.author && <><b>{m.author}</b>autore</>}</div>
            <div style={{ textAlign: 'right' }}>
              {date && !isNaN(date) && <b>{date.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}</b>}
              {docName}
            </div>
          </div>
        </div>
      </div>
      <div className="p-toc cmd-prose"><h1>Indice</h1><div className="toc-lines" /></div>
      <div className="p-body">
        {book.pages.map((p) => (
          <section key={p.index} id={`p-${p.index}`} className={`p-section${p.level === 1 ? ' p-chapter' : ''}`} data-title={p.title} data-level={p.level}>
            <ClaudeMD source={p.source} />
          </section>
        ))}
      </div>
    </PrintCtx.Provider>
  )
}

/* ───────── trasformazioni sul clone del DOM ───────── */
function buildHtml(src, opts) {
  const root = src.cloneNode(true)
  const doc = root.ownerDocument
  const body = root.querySelector('.p-body')
  const el = (tag, cls, html) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e }
  const solutions = { quiz: [], card: [] }

  // quiz
  body.querySelectorAll('.pq').forEach((q, i) => {
    if (!opts.quiz) return q.remove()
    const n = i + 1
    q.id = `quiz-${n}`
    q.querySelector('.pq-num').textContent = `Quiz ${n}`
    const ans = q.querySelector('.pq-answer')
    if (opts.answers && ans) {
      solutions.quiz.push({ n, html: ans.innerHTML })
      q.appendChild(el('div', 'pq-solref', `Soluzione a pag. <a class="pq-sol-link" href="#sol-quiz-${n}"></a>`))
    }
    ans?.remove()
  })

  // flashcard
  if (!opts.cards) body.querySelectorAll('.pdeck').forEach((d) => d.remove())
  body.querySelectorAll('.pf').forEach((f, i) => {
    if (!opts.cards) return f.remove()
    const n = i + 1
    f.id = `card-${n}`
    f.querySelector('.pf-num').textContent = `Flashcard ${n}`
    const ans = f.querySelector('.pf-answer')
    if (opts.answers && ans) {
      solutions.card.push({ n, front: f.querySelector('.pf-front')?.innerHTML ?? '', html: ans.innerHTML })
      f.appendChild(el('div', 'pq-solref', `Risposta a pag. <a class="pq-sol-link" href="#sol-card-${n}"></a>`))
    }
    ans?.remove()
  })

  // sezioni rimaste con soli titoli (es. "## Flashcard" senza carte)
  body.querySelectorAll('.p-section').forEach((s) => {
    const kids = [...(s.querySelector('.cmd-prose')?.children ?? [])]
    if (kids.length && kids.every((k) => /^H[1-6]$/.test(k.tagName)) && !s.classList.contains('p-chapter')) s.remove()
  })

  // immagini: niente caricamento pigro
  root.querySelectorAll('img[loading]').forEach((i) => i.removeAttribute('loading'))

  // glossario
  const terms = new Map()
  body.querySelectorAll('.cmd-term[data-def]').forEach((t) => {
    const k = t.textContent.trim(), d = t.dataset.def
    if (k && d && !terms.has(k.toLowerCase())) terms.set(k.toLowerCase(), { k, d })
  })

  // soluzioni
  const extra = []
  if (solutions.quiz.length || solutions.card.length) {
    const sec = el('section', 'p-section p-chapter p-solutions')
    sec.id = 'p-sol'
    const prose = el('div', 'cmd-prose', '<h1>Soluzioni</h1>')
    if (solutions.quiz.length) {
      prose.appendChild(el('div', 'sol-group', 'Quiz'))
      solutions.quiz.forEach(({ n, html }) => {
        const s = el('div', 'sol', `<div class="sol-head"><span>Quiz ${n}</span><a class="sol-back" href="#quiz-${n}"></a></div><div class="sol-body">${html}</div>`)
        s.id = `sol-quiz-${n}`; prose.appendChild(s)
      })
    }
    if (solutions.card.length) {
      prose.appendChild(el('div', 'sol-group', 'Flashcard'))
      solutions.card.forEach(({ n, front, html }) => {
        const s = el('div', 'sol', `<div class="sol-head"><span>Flashcard ${n}</span><a class="sol-back" href="#card-${n}"></a></div><div class="sol-body"><div style="color:var(--muted);font-style:italic">${front}</div>${html}</div>`)
        s.id = `sol-card-${n}`; prose.appendChild(s)
      })
    }
    sec.appendChild(prose); body.appendChild(sec)
    extra.push({ id: 'p-sol', title: 'Soluzioni' })
  }
  if (terms.size) {
    const sec = el('section', 'p-section p-chapter')
    sec.id = 'p-gloss'
    const items = [...terms.values()].sort((a, b) => a.k.localeCompare(b.k, 'it'))
      .map(({ k, d }) => `<div class="gl-item"><dt>${esc(k)}</dt><dd>${esc(d)}</dd></div>`).join('')
    sec.innerHTML = `<div class="cmd-prose"><h1>Glossario</h1><dl>${items}</dl></div>`
    body.appendChild(sec)
    extra.push({ id: 'p-gloss', title: 'Glossario' })
  }

  // indice
  const toc = root.querySelector('.toc-lines')
  const line = (id, title, cls) => el('div', `toc-line ${cls}`, `<a href="#${id}"><span class="toc-title">${esc(title)}</span><span class="toc-dots"></span></a>`)
  body.querySelectorAll('.p-section[data-title]').forEach((s) => {
    toc.appendChild(line(s.id, s.dataset.title, s.dataset.level === '1' ? 'is-chapter' : 'is-page'))
  })
  extra.forEach((x) => toc.appendChild(line(x.id, x.title, 'is-chapter')))

  return root.innerHTML
}

/* ───────── documento dell'anteprima (iframe) ───────── */
async function buildSrcdoc(html, title) {
  const { default: paged } = await import('pagedjs-umd?raw')
  const styles = [...document.querySelectorAll('style, link[rel="stylesheet"]')]
    .map((n) => (n.tagName === 'LINK' ? `<link rel="stylesheet" href="${esc(n.href)}">` : n.outerHTML)).join('\n')
  const fonts = ['Inter Variable', 'Fraunces Variable', 'Literata Variable', 'JetBrains Mono Variable']
    .flatMap((f) => [`400 12px "${f}"`, `italic 400 12px "${f}"`, `700 12px "${f}"`])
    .concat(['KaTeX_Main', 'KaTeX_Math', 'KaTeX_AMS', 'KaTeX_Size1', 'KaTeX_Size2', 'KaTeX_Size3', 'KaTeX_Size4'].flatMap((f) => [`12px ${f}`, `italic 12px ${f}`, `bold 12px ${f}`]))
  return `<!doctype html><html lang="it" data-theme="light"><head><meta charset="utf-8"><title>${esc(title)}</title>
${styles}
<style>${bookCss}</style>
</head><body>
<template id="book">${html}</template>
<script>${paged.replace(/<\/script/gi, '<\\/script')}</script>
<script>
(async () => {
  try {
    await Promise.all(${JSON.stringify(fonts)}.map((f) => document.fonts.load(f).catch(() => null)));
    await document.fonts.ready;
    const flow = await new PagedModule.Previewer().preview(document.getElementById('book').content, [{ 'print.css': ${JSON.stringify(printCss)} }], document.body);
    // sugli schermi stretti l'anteprima si rimpicciolisce per stare in larghezza
    const fit = () => {
      const pg = document.querySelector('.pagedjs_page');
      if (pg) document.documentElement.style.setProperty('--pz', Math.min(1, (innerWidth - 24) / pg.offsetWidth));
    };
    fit(); addEventListener('resize', fit);
    parent.postMessage({ type: 'nb-paged', pages: flow.total }, '*');
  } catch (e) {
    parent.postMessage({ type: 'nb-paged-error', message: String((e && e.message) || e) }, '*');
  }
})();
</script></body></html>`
}

function Switch({ checked, onChange, disabled, icon: Icon, children }) {
  return (
    <label className={`flex items-center gap-2 text-sm select-none ${disabled ? 'opacity-40 pointer-events-none' : 'cursor-pointer'}`}>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative w-9 h-5 rounded-full transition ${checked ? 'bg-accent' : 'bg-line'}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
      <Icon size={15} className="text-muted" /> <span className="whitespace-nowrap">{children}</span>
    </label>
  )
}

/* ───────── vista ───────── */
export default function PrintExport() {
  const route = useStore((s) => s.route)
  const doc = useStore((s) => s.docs[route.docId])
  const settings = useStore((s) => s.settings)
  const { go, setSettings } = useStore.getState()
  const book = useMemo(() => getBook(doc), [doc])
  const opts = { quiz: settings.printQuiz ?? true, cards: settings.printCards ?? true, answers: settings.printAnswers ?? true }
  const effAnswers = opts.answers && (opts.quiz || opts.cards)
  const optKey = `${opts.quiz}${opts.cards}${effAnswers}`
  const srcRef = useRef(null)
  const frameRef = useRef(null)
  const [srcdoc, setSrcdoc] = useState(null)
  const [phase, setPhase] = useState('render') // render | paginate | ready | error
  const [pages, setPages] = useState(0)
  const [err, setErr] = useState(null)

  useEffect(() => { if (!doc) go({ view: 'library' }) }, [doc]) // eslint-disable-line

  // titolo della finestra = nome del PDF salvato
  useEffect(() => {
    const prev = document.title
    if (book) document.title = book.meta.title
    return () => { document.title = prev }
  }, [book])

  // 1) attende diagrammi e font, 2) costruisce l'HTML, 3) lo passa all'iframe
  useEffect(() => {
    if (!book) return
    let dead = false
    setPhase('render'); setSrcdoc(null); setErr(null)
    ;(async () => {
      await document.fonts.ready
      const t0 = Date.now()
      while (Date.now() - t0 < 20000 && srcRef.current?.querySelector('.cmd-mermaid .skeleton')) await sleep(120)
      await sleep(50)
      if (dead || !srcRef.current) return
      const html = buildHtml(srcRef.current, { quiz: opts.quiz, cards: opts.cards, answers: effAnswers })
      const sd = await buildSrcdoc(html, book.meta.title)
      if (dead) return
      setSrcdoc(sd); setPhase('paginate')
    })().catch((e) => { if (!dead) { setErr(String(e?.message || e)); setPhase('error') } })
    return () => { dead = true }
  }, [book, optKey]) // eslint-disable-line

  useEffect(() => {
    const on = (e) => {
      if (e.source !== frameRef.current?.contentWindow) return
      if (e.data?.type === 'nb-paged') { setPages(e.data.pages); setPhase('ready') }
      if (e.data?.type === 'nb-paged-error') { setErr(e.data.message); setPhase('error') }
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])

  const save = () => {
    const w = frameRef.current?.contentWindow
    if (!w) return
    w.focus(); w.print()
  }
  const back = () => go(route.from ? { ...route.from } : { view: 'reader', notebookId: route.notebookId, docId: route.docId, page: 0 })

  if (!book) return null
  const busy = phase === 'render' || phase === 'paginate'

  return (
    <div className="h-screen flex flex-col">
      <header className="shrink-0 border-b border-line bg-surface">
        <div className="h-14 px-3 flex items-center gap-2">
          <button className="icon-btn" onClick={back} title="Indietro"><ArrowLeft size={18} /></button>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold truncate">Esporta in PDF</div>
            <div className="text-[11px] text-muted truncate flex items-center gap-1.5">
              {busy && <><Loader2 size={11} className="animate-spin" /> {phase === 'render' ? 'Preparo i contenuti…' : 'Impagino il libro…'}</>}
              {phase === 'ready' && <>{book.meta.title} · {pages} pagine A4</>}
              {phase === 'error' && <span className="text-rose-500">Impaginazione non riuscita</span>}
            </div>
          </div>
          <button className="btn btn-primary h-10" disabled={phase !== 'ready'} onClick={save}><FileDown size={16} /> <span className="hidden sm:inline">Salva PDF</span></button>
        </div>
        <div className="px-4 pb-3 flex flex-wrap gap-x-6 gap-y-2">
          <Switch icon={CircleHelp} checked={opts.quiz} onChange={(v) => setSettings({ printQuiz: v })} disabled={busy}>Stampa anche quiz</Switch>
          <Switch icon={Layers} checked={opts.cards} onChange={(v) => setSettings({ printCards: v })} disabled={busy}>Stampa anche flashcard</Switch>
          <Switch icon={KeyRound} checked={opts.answers} onChange={(v) => setSettings({ printAnswers: v })} disabled={busy || (!opts.quiz && !opts.cards)}>Inserisci risposte (in fondo)</Switch>
        </div>
      </header>

      <div className="relative flex-1 min-h-0 bg-[#e8e4dc]">
        {srcdoc && <iframe ref={frameRef} title="Anteprima PDF" srcDoc={srcdoc} className="absolute inset-0 w-full h-full border-0" />}
        {busy && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 grid place-items-center bg-[#e8e4dc]">
            <div className="text-center">
              <div className="relative mx-auto w-24 h-32">
                {[0, 1, 2].map((i) => (
                  <motion.div key={i} className="absolute inset-0 rounded-lg bg-white shadow-xl border border-black/5"
                    animate={{ rotate: [-6 + i * 6, -2 + i * 4, -6 + i * 6], y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1.6, delay: i * 0.15 }} />
                ))}
              </div>
              <div className="mt-6 font-medium text-[#3a3550]">{phase === 'render' ? 'Preparo i contenuti…' : 'Impagino il libro…'}</div>
              <div className="text-xs text-[#7b7489] mt-1">Formule, diagrammi e numeri di pagina</div>
            </div>
          </motion.div>
        )}
        {phase === 'error' && (
          <div className="absolute inset-0 grid place-items-center p-6">
            <div className="card p-6 max-w-md text-center">
              <TriangleAlert className="mx-auto text-amber-500 mb-3" />
              <div className="font-semibold">Non sono riuscito a impaginare il PDF</div>
              <div className="text-xs text-muted mt-2 break-words">{err}</div>
            </div>
          </div>
        )}
      </div>

      {/* sorgente fuori schermo, sempre in tema chiaro */}
      <div aria-hidden style={{ position: 'fixed', left: -100000, top: 0, width: '176mm', pointerEvents: 'none' }} data-theme="light">
        <div ref={srcRef} key={optKey}>
          <PrintBook book={book} docName={doc.name} />
        </div>
      </div>
    </div>
  )
}
