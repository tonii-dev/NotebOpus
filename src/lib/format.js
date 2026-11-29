// ─────────────────────────────────────────────────────────────
//  Il formato .claudemd — definizioni condivise
//  (versione 1). Qualsiasi cosa non elencata qui viene trattata
//  come Markdown standard (CommonMark + GFM).
// ─────────────────────────────────────────────────────────────

export const FORMAT_VERSION = 1

/** Blocchi "callout": riquadri colorati con icona e titolo. */
export const CALLOUTS = {
  note:       { label: 'Nota',              icon: 'StickyNote',     tone: 'slate'   },
  info:       { label: 'Info',              icon: 'Info',           tone: 'sky'     },
  tip:        { label: 'Suggerimento',      icon: 'Lightbulb',      tone: 'emerald' },
  important:  { label: 'Importante',        icon: 'Star',           tone: 'violet'  },
  warning:    { label: 'Attenzione',        icon: 'TriangleAlert',  tone: 'amber'   },
  danger:     { label: 'Pericolo',          icon: 'OctagonAlert',   tone: 'rose'    },
  definition: { label: 'Definizione',       icon: 'BookMarked',     tone: 'indigo'  },
  theorem:    { label: 'Teorema',           icon: 'Sigma',          tone: 'violet'  },
  proof:      { label: 'Dimostrazione',     icon: 'PenLine',        tone: 'slate'   },
  formula:    { label: 'Formula',           icon: 'FunctionSquare', tone: 'indigo'  },
  example:    { label: 'Esempio',           icon: 'FlaskConical',   tone: 'teal'    },
  exam:       { label: "All'esame",         icon: 'Target',         tone: 'rose'    },
  deepdive:   { label: 'Approfondimento',   icon: 'Telescope',      tone: 'sky'     },
  summary:    { label: 'In sintesi',        icon: 'ListChecks',     tone: 'emerald' },
  question:   { label: 'Domanda',           icon: 'CircleHelp',     tone: 'amber'   },
  mnemonic:   { label: 'Trucco per ricordare', icon: 'Brain',       tone: 'fuchsia' },
  mistake:    { label: 'Errore comune',     icon: 'CircleX',        tone: 'rose'    },
  quote:      { label: 'Citazione',         icon: 'Quote',          tone: 'slate'   },
}

/** Blocchi contenitore strutturali / interattivi. */
export const CONTAINERS = [
  'details', 'quiz', 'flashcard', 'deck', 'tabs', 'tab', 'columns', 'col',
  'steps', 'timeline', 'keypoints', 'slides',
]

/** Direttive in linea:  :nome[testo]{attributi} */
export const INLINE = ['hl', 'term', 'kbd', 'badge', 'slide', 'ref', 'u']

/** Direttive "foglia" su riga singola:  ::nome[testo]{attributi} */
export const LEAVES = ['youtube', 'progress', 'divider']

export const HL_COLORS = ['yellow', 'green', 'blue', 'pink', 'purple', 'orange', 'red']

export const COVER_COLORS = {
  indigo:  ['#5b4bdb', '#8b7bff'],
  violet:  ['#7c3aed', '#c084fc'],
  rose:    ['#e11d48', '#fb7185'],
  orange:  ['#ea580c', '#fdba74'],
  amber:   ['#d97706', '#fcd34d'],
  emerald: ['#059669', '#6ee7b7'],
  teal:    ['#0d9488', '#5eead4'],
  sky:     ['#0284c7', '#7dd3fc'],
  slate:   ['#334155', '#94a3b8'],
  fuchsia: ['#c026d3', '#f0abfc'],
}

export const KNOWN_DIRECTIVES = new Set([
  ...Object.keys(CALLOUTS), ...CONTAINERS, ...INLINE, ...LEAVES,
])
