import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/** Pagine di carta che fluttuano in 3D, con parallasse sul mouse. */
export default function Hero3D({ theme }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const css = getComputedStyle(document.documentElement)
    const accent = new THREE.Color(css.getPropertyValue('--accent').trim() || '#5b4bdb')
    const accent2 = new THREE.Color(css.getPropertyValue('--accent-2').trim() || '#8b7bff')
    const dark = theme === 'dark'

    let renderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch { return }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0, 14)

    scene.add(new THREE.AmbientLight(0xffffff, dark ? 0.7 : 1.5))
    const dl = new THREE.DirectionalLight(0xffffff, dark ? 1.2 : 1.4); dl.position.set(4, 6, 8); scene.add(dl)
    const pl = new THREE.PointLight(accent, 30, 30); pl.position.set(-4, -2, 6); scene.add(pl)

    // texture "pagina di appunti"
    const makeTex = (i) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 340
      const g = c.getContext('2d')
      g.fillStyle = dark ? '#1f1c30' : '#fffdf8'; g.fillRect(0, 0, 256, 340)
      g.fillStyle = `#${accent.getHexString()}`; g.globalAlpha = 0.9
      g.fillRect(24, 28, 110 + (i % 3) * 20, 14)
      g.globalAlpha = dark ? 0.25 : 0.18; g.fillStyle = dark ? '#ffffff' : '#1d1a2b'
      for (let y = 64; y < 310; y += 18) {
        const w = 150 + ((i * 37 + y * 13) % 60)
        if ((y + i * 18) % 108 === 0) { g.globalAlpha = 0.5; g.fillStyle = ['#facc15', '#34d399', '#f472b6'][i % 3]; g.fillRect(24, y - 7, w * 0.6, 12); g.fillStyle = dark ? '#ffffff' : '#1d1a2b'; g.globalAlpha = dark ? 0.25 : 0.18 }
        g.fillRect(24, y, w, 5)
      }
      if (i % 2) { g.globalAlpha = 0.15; g.fillStyle = `#${accent2.getHexString()}`; g.beginPath(); g.roundRect(24, 230, 208, 70, 10); g.fill() }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
      return t
    }

    const pages = []
    const geo = new THREE.PlaneGeometry(1.6, 2.12, 12, 1)
    // leggera curvatura della carta
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / 1.6 + 0.5) * Math.PI) * 0.12)
    geo.computeVertexNormals()
    const N = 14
    for (let i = 0; i < N; i++) {
      const mat = new THREE.MeshStandardMaterial({ map: makeTex(i), side: THREE.DoubleSide, roughness: 0.85, metalness: 0 })
      const m = new THREE.Mesh(geo, mat)
      const a = (i / N) * Math.PI * 2
      const r = 3.4 + (i % 3) * 1.4
      m.userData = { a, r, y: (Math.random() - 0.5) * 4.5, s: 0.15 + Math.random() * 0.25, rot: Math.random() * Math.PI, z: (Math.random() - 0.5) * 3 }
      m.scale.setScalar(0.75 + Math.random() * 0.5)
      scene.add(m); pages.push(m)
    }

    // particelle
    const pg = new THREE.BufferGeometry()
    const P = 260, arr = new Float32Array(P * 3)
    for (let i = 0; i < P; i++) { arr[i * 3] = (Math.random() - 0.5) * 22; arr[i * 3 + 1] = (Math.random() - 0.5) * 10; arr[i * 3 + 2] = (Math.random() - 0.5) * 8 }
    pg.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: accent2, size: 0.05, transparent: true, opacity: dark ? 0.8 : 0.55 }))
    scene.add(pts)

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
    const onMove = (e) => { const r = el.getBoundingClientRect(); mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2 }
    window.addEventListener('pointermove', onMove)

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
      camera.position.z = w < 640 ? 18 : 14
    }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()

    let raf, t0 = performance.now(), visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }); io.observe(el)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      const t = (now - t0) / 1000 * (reduce ? 0.1 : 1)
      mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05
      pages.forEach((m, i) => {
        const u = m.userData
        const a = u.a + t * u.s * 0.35
        m.position.set(Math.cos(a) * u.r * 1.25, u.y + Math.sin(t * 0.6 + i) * 0.35, Math.sin(a) * u.r * 0.5 + u.z - 2)
        m.rotation.set(Math.sin(t * 0.3 + i) * 0.35, u.rot + t * u.s * 0.6, Math.cos(t * 0.4 + i) * 0.2)
      })
      pts.rotation.y = t * 0.02
      scene.rotation.y = mouse.x * 0.18; scene.rotation.x = mouse.y * 0.1
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      window.removeEventListener('pointermove', onMove)
      pages.forEach((m) => { m.material.map.dispose(); m.material.dispose() })
      geo.dispose(); pg.dispose(); pts.material.dispose(); renderer.dispose()
      renderer.domElement.remove()
    }
  }, [theme])

  return <div ref={ref} className="absolute inset-0 [&>canvas]:w-full [&>canvas]:h-full" aria-hidden />
}
