import { visit, SKIP } from 'unist-util-visit'
import { CALLOUTS, CONTAINERS, INLINE, LEAVES } from './format'

const INLINE_SET = new Set(INLINE)
const LEAF_SET = new Set(LEAVES)
const CONTAINER_SET = new Set(CONTAINERS)

const wrap = (hName, children, hProperties = {}) => ({
  type: 'cmdBlock',
  data: { hName, hProperties },
  children,
})

/**
 * Trasforma le direttive (remark-directive) in elementi personalizzati
 * `cmd-*` che il renderer React mappa sui componenti interattivi.
 */
export default function remarkClaudemd() {
  return (tree) => {
    visit(tree, (node, index, parent) => {
      /* ── in linea ── */
      if (node.type === 'textDirective') {
        if (!INLINE_SET.has(node.name)) {
          // es. "ore 10:30" o "Nota:bene" — non era una direttiva, ripristina il testo
          const back = [{ type: 'text', value: ':' + node.name }]
          if (node.children.length) back.push({ type: 'text', value: '[' }, ...node.children, { type: 'text', value: ']' })
          parent.children.splice(index, 1, ...back)
          return [SKIP, index + back.length]
        }
        node.data = { hName: 'cmd-' + node.name, hProperties: { ...(node.attributes || {}) } }
        return
      }

      /* ── foglia (riga singola) ── */
      if (node.type === 'leafDirective') {
        if (!LEAF_SET.has(node.name)) {
          parent.children.splice(index, 1, { type: 'paragraph', children: [{ type: 'text', value: '::' + node.name }, ...node.children] })
          return SKIP
        }
        node.data = { hName: 'cmd-' + node.name, hProperties: { ...(node.attributes || {}) } }
        return
      }

      if (node.type !== 'containerDirective') return
      const attrs = { ...(node.attributes || {}) }
      const name = node.name

      // il [titolo] diventa <cmd-title>
      node.children.forEach((c) => {
        if (c.data?.directiveLabel) c.data = { ...c.data, hName: 'cmd-title' }
      })
      const title = node.children.find((c) => c.data?.directiveLabel)
      const body = node.children.filter((c) => !c.data?.directiveLabel)

      if (name === 'quiz') {
        const listIdx = body.findIndex((c) => c.type === 'list')
        const out = []
        body.forEach((c, i) => {
          if (i === listIdx) {
            c.children.forEach((li) => {
              li.data = { hName: 'cmd-option', hProperties: { correct: li.checked ? 'yes' : 'no' } }
              li.checked = null
            })
            c.data = { hName: 'cmd-options' }
            out.push(c)
          } else if (i < listIdx || listIdx < 0) out.push(wrap('cmd-question', [c]))
        })
        const expl = listIdx >= 0 ? body.slice(listIdx + 1) : []
        if (expl.length) out.push(wrap('cmd-explanation', expl))
        node.children = [...(title ? [title] : []), ...out]
        node.data = { hName: 'cmd-quiz', hProperties: attrs }
        return
      }

      if (name === 'flashcard') {
        const brk = body.findIndex((c) => c.type === 'thematicBreak')
        let front, back
        if (brk >= 0) {
          front = [...(title ? [{ type: 'paragraph', children: title.children }] : []), ...body.slice(0, brk)]
          back = body.slice(brk + 1)
        } else {
          front = title ? [{ type: 'paragraph', children: title.children }] : []
          back = body
        }
        node.children = [wrap('cmd-front', front), wrap('cmd-back', back)]
        node.data = { hName: 'cmd-flashcard', hProperties: attrs }
        return
      }

      if (CALLOUTS[name]) {
        node.data = { hName: 'cmd-callout', hProperties: { kind: name, ...attrs } }
        return
      }
      if (CONTAINER_SET.has(name)) {
        node.data = { hName: 'cmd-' + name, hProperties: attrs }
        return
      }
      // sconosciuto -> riquadro generico
      node.data = { hName: 'cmd-callout', hProperties: { kind: name, ...attrs } }
    })
  }
}
