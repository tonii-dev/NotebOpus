import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'motion/react'
import { X, CheckCircle2, AlertCircle } from 'lucide-react'
import { useStore } from '../store'
import { COVER_COLORS } from '../lib/format'

export function Modal({ open, onClose, children, title, width = 480, footer }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog" aria-modal="true"
            className="card relative w-full max-h-[90vh] overflow-auto"
            style={{ maxWidth: width }}
            initial={{ y: 24, scale: 0.96, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 12, scale: 0.98, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            {title && (
              <div className="flex items-center justify-between px-6 pt-5 pb-2">
                <h2 className="font-display text-xl font-semibold">{title}</h2>
                <button className="icon-btn -mr-2" onClick={onClose} aria-label="Chiudi"><X size={18} /></button>
              </div>
            )}
            <div className="px-6 pb-6 pt-2">{children}</div>
            {footer && <div className="px-6 py-4 border-t border-line flex justify-end gap-2 bg-surface-2/60">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return createPortal(
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] flex flex-col items-center gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ y: 20, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 10, opacity: 0, scale: 0.95 }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium shadow-xl bg-ink text-bg">
            {t.kind === 'error' ? <AlertCircle size={16} className="text-rose-400" /> : <CheckCircle2 size={16} className="text-emerald-400" />}
            {t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}

export function coverGradient(color = 'indigo') {
  const [a, b] = COVER_COLORS[color] ?? COVER_COLORS.indigo
  return `linear-gradient(135deg, ${a}, ${b})`
}

/** Copertina "libro" con dorso, riflesso ed emoji. */
export function BookCover({ color, emoji, title, subtitle, size = 'md', className = '' }) {
  const dims = size === 'sm' ? 'w-14 h-[4.5rem] text-2xl rounded-lg' : size === 'lg' ? 'w-40 h-52 text-6xl rounded-2xl' : 'w-24 h-32 text-4xl rounded-xl'
  return (
    <div className={`relative shrink-0 ${dims} ${className}`} style={{ background: coverGradient(color), boxShadow: '0 18px 40px -18px rgb(0 0 0 / .55), inset 0 0 0 1px rgb(255 255 255 / .15)' }}>
      <div className="absolute inset-y-0 left-0 w-[10%] bg-black/15 rounded-l-[inherit]" />
      <div className="absolute inset-y-0 left-[10%] w-px bg-white/25" />
      <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-br from-white/30 via-transparent to-black/10" />
      <div className="absolute inset-0 grid place-items-center drop-shadow-md select-none">{emoji}</div>
      {size === 'lg' && title && (
        <div className="absolute bottom-3 left-[16%] right-3 text-white">
          <div className="font-display font-semibold text-sm leading-tight line-clamp-2">{title}</div>
          {subtitle && <div className="text-[10px] opacity-80 mt-0.5 line-clamp-1">{subtitle}</div>}
        </div>
      )}
    </div>
  )
}

export function Menu({ trigger, children, align = 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const f = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', f)
    return () => document.removeEventListener('pointerdown', f)
  }, [open])
  return (
    <div className="relative" ref={ref}>
      <div onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }}>{trigger}</div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }} transition={{ duration: 0.14 }}
            className={`absolute z-50 mt-2 min-w-52 card p-1.5 ${align === 'right' ? 'right-0' : 'left-0'}`}
            onClick={(e) => { e.stopPropagation(); setOpen(false) }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
export function MenuItem({ icon: Icon, children, onClick, danger }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-left transition hover:bg-surface-2 ${danger ? 'text-rose-500' : 'text-ink'}`}>
      {Icon && <Icon size={16} className="opacity-70" />} {children}
    </button>
  )
}

export function Kbd({ children }) {
  return <kbd className="inline-flex items-center rounded-md border border-line border-b-2 bg-surface px-1.5 text-[10px] font-mono text-muted">{children}</kbd>
}

export function timeAgo(t) {
  if (!t) return ''
  const s = (Date.now() - t) / 1000
  if (s < 60) return 'adesso'
  if (s < 3600) return `${Math.floor(s / 60)} min fa`
  if (s < 86400) return `${Math.floor(s / 3600)} h fa`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} g fa`
  return new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
}
