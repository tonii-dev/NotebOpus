import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import { parseBook } from './lib/parser'
import sample from './sample/esempio.claudemd?raw'

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

// IndexedDB con fallback su localStorage / memoria
const memory = {}
const storage = {
  async getItem(k) {
    try { return (await idbGet(k)) ?? null } catch { try { return localStorage.getItem(k) } catch { return memory[k] ?? null } }
  },
  async setItem(k, v) {
    try { await idbSet(k, v) } catch { try { localStorage.setItem(k, v) } catch { memory[k] = v } }
  },
  async removeItem(k) {
    try { await idbDel(k) } catch { try { localStorage.removeItem(k) } catch { delete memory[k] } }
  },
}

const COLORS = ['indigo', 'violet', 'rose', 'orange', 'emerald', 'teal', 'sky', 'fuchsia', 'amber']
const EMOJI = ['📘', '🧠', '🧪', '⚛️', '📐', '🧬', '💡', '🗂️', '🎯', '🌍', '🏛️', '💻']

function seed() {
  const nb = uid(), doc = uid(), now = Date.now()
  return {
    notebooks: { [nb]: { id: nb, name: 'Benvenuto in NotebOpus', emoji: '✨', color: 'indigo', docIds: [doc], createdAt: now, updatedAt: now, description: 'Un libro di esempio che mostra tutto ciò che il formato .claudemd sa fare.' } },
    notebookOrder: [nb],
    docs: { [doc]: { id: doc, name: 'esempio.claudemd', source: sample, createdAt: now, updatedAt: now } },
  }
}

export const useStore = create(
  persist(
    (set, get) => ({
      ...seed(),
      highlights: {},   // id -> { id, docId, page, text, prefix, suffix, color, style, note, createdAt }
      progress: {},     // docId -> { page, maxPage, updatedAt }
      bookmarks: {},    // docId -> [pageIndex]
      cards: {},        // cardId -> { box, due, reviews }
      lastOpened: null, // { notebookId, docId }
      settings: { theme: 'light', fontSize: 18, font: 'serif', width: 'normal', readMode: 'page', toc: true },
      route: { view: 'library' },
      toasts: [],

      /* navigazione */
      go: (route) => { set({ route }); window.scrollTo?.({ top: 0 }) },

      /* toasts */
      toast: (msg, kind = 'ok') => {
        const id = uid()
        set((s) => ({ toasts: [...s.toasts, { id, msg, kind }] }))
        setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200)
      },

      /* impostazioni */
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      /* notebook */
      createNotebook: (data = {}) => {
        const id = uid(), now = Date.now()
        const n = Object.keys(get().notebooks).length
        set((s) => ({
          notebooks: { ...s.notebooks, [id]: { id, name: data.name || 'Nuovo notebook', emoji: data.emoji || EMOJI[n % EMOJI.length], color: data.color || COLORS[n % COLORS.length], description: data.description || '', docIds: [], createdAt: now, updatedAt: now } },
          notebookOrder: [id, ...s.notebookOrder],
        }))
        return id
      },
      updateNotebook: (id, patch) => set((s) => ({ notebooks: { ...s.notebooks, [id]: { ...s.notebooks[id], ...patch, updatedAt: Date.now() } } })),
      deleteNotebook: (id) => set((s) => {
        const nb = s.notebooks[id]
        const notebooks = { ...s.notebooks }; delete notebooks[id]
        const stillUsed = new Set(Object.values(notebooks).flatMap((n) => n.docIds))
        const docs = { ...s.docs }
        const highlights = { ...s.highlights }
        nb?.docIds.forEach((d) => {
          if (!stillUsed.has(d)) {
            delete docs[d]
            Object.values(highlights).forEach((h) => h.docId === d && delete highlights[h.id])
          }
        })
        return { notebooks, docs, highlights, notebookOrder: s.notebookOrder.filter((x) => x !== id) }
      }),
      moveDoc: (nbId, docId, dir) => set((s) => {
        const ids = [...s.notebooks[nbId].docIds]
        const i = ids.indexOf(docId), j = i + dir
        if (j < 0 || j >= ids.length) return {}
        ;[ids[i], ids[j]] = [ids[j], ids[i]]
        return { notebooks: { ...s.notebooks, [nbId]: { ...s.notebooks[nbId], docIds: ids } } }
      }),

      /* documenti */
      addDoc: (nbId, name, source) => {
        const id = uid(), now = Date.now()
        set((s) => ({
          docs: { ...s.docs, [id]: { id, name, source, createdAt: now, updatedAt: now } },
          notebooks: { ...s.notebooks, [nbId]: { ...s.notebooks[nbId], docIds: [...s.notebooks[nbId].docIds, id], updatedAt: now } },
        }))
        return id
      },
      updateDoc: (id, source) => set((s) => ({ docs: { ...s.docs, [id]: { ...s.docs[id], source, updatedAt: Date.now() } } })),
      renameDoc: (id, name) => set((s) => ({ docs: { ...s.docs, [id]: { ...s.docs[id], name } } })),
      removeDoc: (nbId, docId) => set((s) => {
        const notebooks = { ...s.notebooks, [nbId]: { ...s.notebooks[nbId], docIds: s.notebooks[nbId].docIds.filter((d) => d !== docId) } }
        const used = Object.values(notebooks).some((n) => n.docIds.includes(docId))
        if (used) return { notebooks }
        const docs = { ...s.docs }; delete docs[docId]
        const highlights = Object.fromEntries(Object.entries(s.highlights).filter(([, h]) => h.docId !== docId))
        return { notebooks, docs, highlights }
      }),

      /* evidenziazioni */
      addHighlight: (h) => { const id = uid(); set((s) => ({ highlights: { ...s.highlights, [id]: { ...h, id, createdAt: Date.now() } } })); return id },
      updateHighlight: (id, patch) => set((s) => ({ highlights: { ...s.highlights, [id]: { ...s.highlights[id], ...patch } } })),
      removeHighlight: (id) => set((s) => { const h = { ...s.highlights }; delete h[id]; return { highlights: h } }),

      /* progresso e segnalibri */
      setProgress: (docId, page, total) => set((s) => {
        const prev = s.progress[docId] || {}
        return { progress: { ...s.progress, [docId]: { page, total, maxPage: Math.max(prev.maxPage ?? 0, page), updatedAt: Date.now() } } }
      }),
      setLastOpened: (lo) => set({ lastOpened: lo }),
      toggleBookmark: (docId, page) => set((s) => {
        const cur = s.bookmarks[docId] || []
        return { bookmarks: { ...s.bookmarks, [docId]: cur.includes(page) ? cur.filter((p) => p !== page) : [...cur, page].sort((a, b) => a - b) } }
      }),

      /* ripasso (Leitner, 5 scatole) */
      gradeCard: (cardId, grade) => set((s) => {
        const c = s.cards[cardId] || { box: 0, reviews: 0 }
        const box = grade === 'again' ? 0 : grade === 'hard' ? Math.max(1, c.box) : grade === 'good' ? Math.min(5, c.box + 1) : Math.min(5, c.box + 2)
        const days = [0, 1, 2, 4, 8, 16][box]
        const due = Date.now() + (box === 0 ? 60_000 : days * 86_400_000)
        return { cards: { ...s.cards, [cardId]: { box, due, reviews: c.reviews + 1, last: Date.now() } } }
      }),

      /* backup */
      exportAll: () => {
        const { notebooks, notebookOrder, docs, highlights, progress, bookmarks, cards, settings } = get()
        return { app: 'notebopus', version: 1, exportedAt: new Date().toISOString(), notebooks, notebookOrder, docs, highlights, progress, bookmarks, cards, settings }
      },
      importAll: (data, mode = 'merge') => {
        if (data?.app !== 'notebopus') throw new Error('File di backup non riconosciuto')
        set((s) => mode === 'replace'
          ? { ...data, route: { view: 'library' } }
          : {
              notebooks: { ...s.notebooks, ...data.notebooks },
              notebookOrder: [...new Set([...(data.notebookOrder || []), ...s.notebookOrder])],
              docs: { ...s.docs, ...data.docs },
              highlights: { ...s.highlights, ...data.highlights },
              progress: { ...s.progress, ...data.progress },
              bookmarks: { ...s.bookmarks, ...data.bookmarks },
              cards: { ...s.cards, ...data.cards },
            })
      },
      resetAll: () => set({ ...seed(), highlights: {}, progress: {}, bookmarks: {}, cards: {}, lastOpened: null, route: { view: 'library' } }),
    }),
    {
      name: 'notebopus-v1',
      storage: createJSONStorage(() => storage),
      partialize: ({ route, toasts, ...rest }) => Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')),
    },
  ),
)

/* ───────── cache dei libri analizzati ───────── */
const bookCache = new Map()
export function getBook(doc) {
  if (!doc) return null
  const hit = bookCache.get(doc.id)
  if (hit && hit.source === doc.source) return hit.book
  const book = parseBook(doc.source, doc.name)
  bookCache.set(doc.id, { source: doc.source, book })
  return book
}
export function useBook(docId) {
  const doc = useStore((s) => s.docs[docId])
  return getBook(doc)
}

/* ───────── importazione di file ───────── */
export async function readFiles(fileList) {
  const files = [...fileList].filter((f) => /\.(claudemd|md|markdown|txt)$/i.test(f.name) || f.type.startsWith('text/'))
  return Promise.all(files.map(async (f) => ({ name: f.name, source: await f.text() })))
}

export function downloadText(name, text, type = 'text/plain') {
  const blob = new Blob([text], { type: type + ';charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export { uid, COLORS, EMOJI }
