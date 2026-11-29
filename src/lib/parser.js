import YAML from 'yaml'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkDirective from 'remark-directive'
import { visit } from 'unist-util-visit'
import { KNOWN_DIRECTIVES, CALLOUTS, FORMAT_VERSION } from './format'

/* ────────────── Front-matter ────────────── */
export function parseFrontmatter(src = '') {
  const text = src.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const m = text.match(/^---\n([\s\S]*?)\n---[ \t]*(\n|$)/)
  if (!m) return { meta: {}, body: text, offset: 0, error: null }
  let meta = {}
  let error = null
  try { meta = YAML.parse(m[1]) || {} } catch (e) { error = e.message }
  if (typeof meta !== 'object' || Array.isArray(meta)) meta = {}
  const offset = m[0].split('\n').length - 1
  return { meta, body: text.slice(m[0].length), offset, error }
}

/* ────────────── Pre-processing (sintassi zucchero) ──────────────
   ==testo==         -> :hl[testo]
   ==green:testo==   -> :hl[testo]{c=green}
   Il contenuto di blocchi di codice e codice inline non viene toccato. */
export function preprocess(md = '') {
  const lines = md.split('\n')
  let fence = null
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    const f = l.match(/^\s*(`{3,}|~{3,})/)
    if (f) {
      if (!fence) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
      continue
    }
    if (fence) continue
    // "$$ formula $$" su una riga sola -> formula in blocco (centrata)
    const dm = l.match(/^(\s*(?:>\s*)?)\$\$(.+?)\$\$\s*$/)
    if (dm) { lines[i] = `${dm[1]}$$\n${dm[1]}${dm[2].trim()}\n${dm[1]}$$`; continue }
    lines[i] = l
      .split(/(`[^`]*`|\$[^$]*\$)/)
      .map((seg, j) =>
        j % 2 ? seg : seg.replace(/==(?:([a-z]+):)?([^=\n]+?)==/g, (_, c, t) =>
          c ? `:hl[${t}]{c=${c}}` : `:hl[${t}]`))
      .join('')
  }
  return lines.join('\n')
}

/* ────────────── Suddivisione in pagine ──────────────
   - "# Titolo"      -> nuovo capitolo (e nuova pagina)
   - "## Titolo"     -> nuova pagina (se pageBreak = h2, default)
   - riga "+++"      -> interruzione di pagina manuale
   Le intestazioni dentro blocchi di codice o direttive ::: non contano. */
export function splitPages(body, { pageBreak = 'h2', offset = 0 } = {}) {
  const lines = body.split('\n')
  const pages = []
  let cur = null
  let chapter = null
  let fence = null
  let depth = 0
  const breakLevel = pageBreak === 'h1' ? 1 : pageBreak === 'h3' ? 3 : 2

  const open = (title, level, line) => {
    if (cur) pages.push(cur)
    cur = { title, level, chapter, lines: [], startLine: line + offset }
  }

  lines.forEach((l, i) => {
    const f = l.match(/^\s*(`{3,}|~{3,})/)
    if (f) {
      if (!fence) fence = f[1]
      else if (l.trim().startsWith(fence)) fence = null
    }
    if (!fence) {
      if (/^\s*:{3,}[a-zA-Z]/.test(l)) depth++
      else if (/^\s*:{3,}\s*$/.test(l)) depth = Math.max(0, depth - 1)
    }
    if (!fence && depth === 0 && !f) {
      if (l.trim() === '+++') { open(cur?.title ?? chapter ?? 'Pagina', 0, i + 1); cur.continued = true; return }
      const h = l.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
      if (h) {
        const lvl = h[1].length
        const title = stripInline(h[2])
        if (lvl === 1) { chapter = title; open(title, 1, i) }
        else if (lvl <= breakLevel) open(title, lvl, i)
      }
    }
    if (!cur) open(null, 0, i)
    cur.lines.push(l)
  })
  if (cur) pages.push(cur)

  return pages
    .map((p) => ({ ...p, source: p.lines.join('\n').trim() }))
    .filter((p) => p.source.length > 0)
    .map(({ lines, ...p }, index) => {
      if (p.continued) {
        const h = p.source.match(/^#{1,6}\s+(.+)$/m)
        p.title = h ? stripInline(h[1]) : `${p.title} (segue)`
      }
      return { ...p, index, title: p.title || p.chapter || 'Introduzione' }
    })
}

export function stripInline(s = '') {
  return s
    .replace(/:[a-z]+\[([^\]]*)\](\{[^}]*\})?/g, '$1')
    .replace(/==(?:[a-z]+:)?([^=]+)==/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .trim()
}

/** Testo semplice (per ricerca e anteprime). */
export function plainText(md = '') {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$([^$\n]+)\$/g, (_, m) => m.replace(/\\[a-zA-Z]+/g, '').replace(/[{}^_]/g, ''))
    .replace(/^\s*:{2,}[a-z]*(\[[^\]]*\])?(\{[^}]*\})?\s*$/gm, (m) => (m.match(/\[([^\]]*)\]/)?.[1] ?? '') + ' ')
    .replace(/:[a-z]+\[([^\]]*)\](\{[^}]*\})?/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/==(?:[a-z]+:)?([^=]+)==/g, '$1')
    .replace(/[*_`>|]/g, '')
    .replace(/^\s*[-+]\s(\[.\]\s)?/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/* ────────────── Libro completo ────────────── */
export function parseBook(src = '', fallbackName = 'Documento') {
  const { meta, body, offset, error } = parseFrontmatter(src)
  const pages = splitPages(body, { pageBreak: meta.pageBreak, offset })
  const chapters = []
  pages.forEach((p) => {
    const key = p.chapter ?? '—'
    let ch = chapters[chapters.length - 1]
    if (!ch || ch.title !== key) { ch = { title: key, pages: [] }; chapters.push(ch) }
    ch.pages.push(p.index)
  })
  const words = plainText(body).split(' ').filter(Boolean).length
  return {
    meta: {
      ...meta,
      title: meta.title || fallbackName.replace(/\.claudemd$/i, ''),
      tags: Array.isArray(meta.tags) ? meta.tags : meta.tags ? String(meta.tags).split(',').map((t) => t.trim()) : [],
    },
    pages, chapters, words,
    readingMinutes: Math.max(1, Math.round(words / 200)),
    frontmatterError: error,
  }
}

/* ────────────── AST (usato per estrarre flashcard e quiz) ────────────── */
const mdProcessor = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkDirective)

export function parseAst(md) {
  return mdProcessor.parse(md)
}

function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36)
}

/** Estrae flashcard e quiz di un libro: [{ id, kind, page, front, back, source }] */
export function extractStudyItems(book, docId) {
  const items = []
  book.pages.forEach((page) => {
    const md = preprocess(page.source)
    const tree = parseAst(md)
    const slice = (a, b) => md.slice(a.position.start.offset, b.position.end.offset)
    visit(tree, 'containerDirective', (node) => {
      if (node.name === 'flashcard') {
        const kids = node.children.filter((c) => !c.data?.directiveLabel)
        const label = node.children.find((c) => c.data?.directiveLabel)
        const brk = kids.findIndex((c) => c.type === 'thematicBreak')
        let front, back
        if (brk >= 0) {
          front = brk > 0 ? slice(kids[0], kids[brk - 1]) : ''
          back = brk < kids.length - 1 ? slice(kids[brk + 1], kids[kids.length - 1]) : ''
          if (label) front = labelText(label, md) + (front ? '\n\n' + front : '')
        } else {
          front = label ? labelText(label, md) : ''
          back = kids.length ? slice(kids[0], kids[kids.length - 1]) : ''
        }
        items.push({ kind: 'card', id: `${docId}:${hashStr(front + '|' + back)}`, page: page.index, pageTitle: page.title, front, back })
      }
      if (node.name === 'quiz') {
        const source = md.slice(node.position.start.offset, node.position.end.offset)
        items.push({ kind: 'quiz', id: `${docId}:q${hashStr(source)}`, page: page.index, pageTitle: page.title, source })
      }
    })
  })
  return items
}

function labelText(labelNode, md) {
  if (!labelNode.children?.length) return ''
  const a = labelNode.children[0].position.start.offset
  const b = labelNode.children[labelNode.children.length - 1].position.end.offset
  return md.slice(a, b)
}

/* ────────────── Validazione (usata nell'editor) ────────────── */
export function validate(src) {
  const out = []
  const { meta, body, offset, error } = parseFrontmatter(src)
  if (error) out.push({ level: 'error', line: 1, msg: `Front-matter YAML non valido: ${error}` })
  if (!src.trim().startsWith('---')) out.push({ level: 'info', line: 1, msg: 'Nessun front-matter: aggiungi almeno "title:" in testa al file.' })
  if (meta.claudemd && Number(meta.claudemd) > FORMAT_VERSION)
    out.push({ level: 'warning', line: 1, msg: `File in versione ${meta.claudemd}: questa app supporta la v${FORMAT_VERSION}.` })

  const lines = body.split('\n')
  const stack = []
  let fence = null
  lines.forEach((l, i) => {
    const ln = i + 1 + offset
    const f = l.match(/^\s*(`{3,}|~{3,})/)
    if (f) { if (!fence) fence = f[1]; else if (l.trim().startsWith(fence)) fence = null; return }
    if (fence) return
    const o = l.match(/^\s*(:{3,})([a-zA-Z][\w-]*)/)
    if (o) {
      const name = o[2]
      if (!KNOWN_DIRECTIVES.has(name)) out.push({ level: 'warning', line: ln, msg: `Blocco sconosciuto ":::${name}" — verrà mostrato come riquadro generico.` })
      const parent = stack[stack.length - 1]
      if (parent && o[1].length >= parent.colons) out.push({ level: 'warning', line: ln, msg: `":::${name}" è dentro ":::${parent.name}": il blocco esterno deve avere più ":" (es. ::::${parent.name}).` })
      stack.push({ name, colons: o[1].length, line: ln })
      return
    }
    const c = l.match(/^\s*(:{3,})\s*$/)
    if (c) { if (!stack.length) out.push({ level: 'warning', line: ln, msg: 'Chiusura ":::" senza apertura.' }); else stack.pop() }
    const t = [...l.matchAll(/(?<![\w:/]):([a-z]+)\[/g)]
    t.forEach((m) => { if (!KNOWN_DIRECTIVES.has(m[1])) out.push({ level: 'info', line: ln, msg: `Elemento in linea sconosciuto ":${m[1]}[…]".` }) })
  })
  if (fence) out.push({ level: 'error', line: lines.length + offset, msg: 'Blocco di codice ``` non chiuso.' })
  stack.forEach((s) => out.push({ level: 'error', line: s.line, msg: `":::${s.name}" non è mai chiuso.` }))

  // quiz senza risposta corretta
  const tree = parseAst(preprocess(body))
  visit(tree, 'containerDirective', (node) => {
    if (node.name === 'quiz') {
      let correct = 0, opts = 0
      visit(node, 'listItem', (li) => { if (li.checked !== null && li.checked !== undefined) { opts++; if (li.checked) correct++ } })
      const ln = node.position.start.line + offset
      if (!opts) out.push({ level: 'error', line: ln, msg: 'Quiz senza opzioni: usa "- [x] giusta" / "- [ ] sbagliata".' })
      else if (!correct) out.push({ level: 'error', line: ln, msg: 'Quiz senza risposta corretta ([x]).' })
    }
    if (CALLOUTS[node.name] === undefined && node.name === 'tabs') {
      if (!node.children.some((c) => c.name === 'tab')) out.push({ level: 'warning', line: node.position.start.line + offset, msg: 'Blocco tabs senza ":::tab[Nome]" interni.' })
    }
  })
  return out
}
