// Integrazione PWA: installazione, aggiornamenti, file aperti dal sistema,
// file condivisi dal telefono, archiviazione persistente.
import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

/* ───────── installazione ───────── */
let deferred = null
const listeners = new Set()
const notify = () => listeners.forEach((f) => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; notify() })
  window.addEventListener('appinstalled', () => { deferred = null; requestPersistence(); notify() })
}

export const isStandalone = () =>
  typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true)
export const isIOS = () =>
  typeof navigator !== 'undefined' && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

export function useInstall() {
  const [, force] = useState(0)
  useEffect(() => { const f = () => force((x) => x + 1); listeners.add(f); return () => listeners.delete(f) }, [])
  return {
    canPrompt: !!deferred,
    // su iOS non esiste il prompt: si mostrano le istruzioni
    needsIOSHelp: !deferred && isIOS() && !isStandalone(),
    installed: isStandalone(),
    async install() {
      if (!deferred) return false
      deferred.prompt()
      const { outcome } = await deferred.userChoice
      deferred = null; notify()
      return outcome === 'accepted'
    },
  }
}

/* ───────── archiviazione persistente ───────── */
// Chiede al browser di non cancellare mai i dati dell'app (notebook, evidenziazioni).
export async function requestPersistence() {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch { return false }
}

/* ───────── service worker e aggiornamenti ───────── */
export function setupServiceWorker({ onNeedRefresh, onOfflineReady }) {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return () => {}
  const update = registerSW({
    immediate: true,
    onNeedRefresh,
    onOfflineReady,
    onRegisteredSW(_url, reg) {
      if (!reg) return
      // controlla aggiornamenti ogni ora e ogni volta che l'app torna in primo piano
      const check = () => reg.update().catch(() => {})
      setInterval(check, 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check())
    },
  })
  return () => update(true)
}

/* ───────── file aperti con doppio clic (Windows, macOS, ChromeOS) ───────── */
export function onLaunchFiles(cb) {
  if (!('launchQueue' in window)) return
  window.launchQueue.setConsumer(async (params) => {
    if (!params.files?.length) return
    const files = await Promise.all(params.files.map((h) => h.getFile()))
    cb(files)
  })
}

/* ───────── file condivisi dal telefono (Android) ───────── */
export async function takeSharedFiles() {
  const url = new URL(location.href)
  if (!url.searchParams.has('shared')) return []
  url.searchParams.delete('shared')
  history.replaceState(null, '', url.pathname + url.search + url.hash)
  try {
    const cache = await caches.open('notebopus-share')
    const keys = await cache.keys()
    const files = []
    for (const req of keys) {
      const res = await cache.match(req)
      const name = new URL(req.url).searchParams.get('name') || 'condiviso.claudemd'
      if (res) files.push(new File([await res.blob()], name, { type: 'text/plain' }))
      await cache.delete(req)
    }
    return files
  } catch { return [] }
}
