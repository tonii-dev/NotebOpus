import { memo, useMemo } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkDirective from 'remark-directive'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import remarkClaudemd from '../lib/remarkClaudemd'
import { preprocess } from '../lib/parser'
import * as B from './blocks/Blocks'

const components = {
  'cmd-title': B.Title,
  'cmd-callout': B.Callout,
  'cmd-details': B.Details,
  'cmd-quiz': B.Quiz,
  'cmd-question': B.Question,
  'cmd-options': B.Options,
  'cmd-option': B.Option,
  'cmd-explanation': B.Explanation,
  'cmd-flashcard': B.Flashcard,
  'cmd-front': B.Front,
  'cmd-back': B.Back,
  'cmd-deck': B.Deck,
  'cmd-tabs': B.Tabs,
  'cmd-tab': B.Tab,
  'cmd-columns': B.Columns,
  'cmd-col': B.Col,
  'cmd-steps': B.Steps,
  'cmd-timeline': B.Timeline,
  'cmd-keypoints': B.Keypoints,
  'cmd-slides': B.SlidesBox,
  'cmd-hl': B.Hl,
  'cmd-u': B.U,
  'cmd-kbd': B.Kbd,
  'cmd-badge': B.Badge,
  'cmd-slide': B.SlideRef,
  'cmd-term': B.Term,
  'cmd-ref': B.Ref,
  'cmd-youtube': B.Youtube,
  'cmd-progress': B.Progress,
  'cmd-divider': B.Divider,
  pre: B.CodeBlock,
  img: B.Img,
  table: B.Table,
  a: B.A,
}

const remarkPlugins = [remarkGfm, remarkMath, remarkDirective, remarkClaudemd]
const rehypePlugins = [
  [rehypeKatex, { throwOnError: false, strict: 'ignore' }],
  [rehypeHighlight, { detect: false, plainText: ['mermaid', 'txt', 'text', 'plain'] }],
]

/** Renderizza un frammento .claudemd (una pagina). */
function ClaudeMD({ source, className = '' }) {
  const md = useMemo(() => preprocess(source || ''), [source])
  return (
    <div className={`cmd-prose ${className}`}>
      <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
        {md}
      </Markdown>
    </div>
  )
}

export default memo(ClaudeMD)
