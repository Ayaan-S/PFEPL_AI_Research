import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import domains from './domains.json'

export const LEVEL_COLORS = ['#34d399', '#fbbf24', '#f87171']
const N = domains.length, R = 9.5, SEG_H = 1.45, GAP = 0.18

export type SceneProps = { sel: number; lvl: number; filter: number; onPick: (d: number, l: number) => void; onHover: (h: { d: number; l: number; x: number; y: number } | null) => void }

/** 3D ring of 13 domain towers, each with 3 stacked blocks (Easy / Medium / Advanced). */
export function Scene(props: SceneProps) {
  const host = useRef<HTMLDivElement>(null)
  const P = useRef(props)
  P.current = props

  useEffect(() => {
    const el = host.current!
    const w0 = el.clientWidth, h0 = el.clientHeight
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.setSize(w0, h0)
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x070b12, 0.018)
    const camera = new THREE.PerspectiveCamera(44, w0 / h0, 0.1, 400)
    const target = new THREE.Vector3(0, 3.4, 0)
    camera.position.set(0, 11, 23)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(target)
    controls.enableDamping = true
    controls.enablePan = false
    controls.minDistance = 12
    controls.maxDistance = 42
    controls.maxPolarAngle = Math.PI * 0.52
    let userUntil = 0
    controls.addEventListener('start', () => { userUntil = Infinity })
    controls.addEventListener('end', () => { userUntil = performance.now() + 5000 })

    scene.add(new THREE.AmbientLight(0x8aa0c0, 0.9))
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(8, 18, 10); scene.add(key)
    const rim = new THREE.PointLight(0x5aa0ff, 60, 60); rim.position.set(-10, 8, -10); scene.add(rim)

    // ground rings + grid
    const ground = new THREE.Group()
    for (const [r0, r1, o] of [[R - 1.6, R - 1.5, 0.35], [R + 1.5, R + 1.6, 0.35], [R + 4, R + 4.05, 0.15], [2.6, 2.65, 0.4]] as [number, number, number][]) {
      const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 128), new THREE.MeshBasicMaterial({ color: 0x4d8dff, transparent: true, opacity: o, side: THREE.DoubleSide }))
      m.rotation.x = -Math.PI / 2; ground.add(m)
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R + 4, 96), new THREE.MeshBasicMaterial({ color: 0x0c1626, transparent: true, opacity: 0.85 }))
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.02; ground.add(disc)
    const grid = new THREE.GridHelper(60, 60, 0x1d3a66, 0x12233d); (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.35; grid.position.y = -0.05
    scene.add(grid, ground)

    // AI core
    const core = new THREE.Group()
    const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshStandardMaterial({ color: 0x2a6bff, emissive: 0x2a6bff, emissiveIntensity: 0.8, wireframe: true }))
    const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7cb2ff, emissiveIntensity: 1.2 }))
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: 0x7cb2ff }))
    const ring2 = ring1.clone(); ring2.rotation.x = Math.PI / 2
    core.add(ico, inner, ring1, ring2); core.position.y = 3.2; scene.add(core)

    // towers
    type Seg = { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; d: number; l: number; s: number; op: number; em: number }
    const segs: Seg[] = [], towers: THREE.Group[] = [], links: THREE.Line[] = [], tops: THREE.Vector3[] = []
    const pickables: THREE.Mesh[] = []
    domains.forEach((_, d) => {
      const a = (d / N) * Math.PI * 2
      const g = new THREE.Group(); g.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); g.lookAt(0, 0, 0)
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0x14213a, emissive: 0x1a3566, emissiveIntensity: 0.6, roughness: 0.5 }))
      base.position.y = 0.09; g.add(base)
      for (let l = 0; l < 3; l++) {
        const mat = new THREE.MeshStandardMaterial({ color: LEVEL_COLORS[l], emissive: LEVEL_COLORS[l], emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.9 })
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, SEG_H, 1.6), mat)
        m.position.y = 0.18 + SEG_H / 2 + l * (SEG_H + GAP)
        m.scale.y = 0.001
        m.userData = { d, l }
        g.add(m); pickables.push(m)
        segs.push({ mesh: m, mat, d, l, s: 0.001, op: 0.9, em: 0.25 })
      }
      scene.add(g); towers.push(g)
      const top = new THREE.Vector3(Math.cos(a) * R, 0.18 + 3 * (SEG_H + GAP) + 0.5, Math.sin(a) * R); tops.push(top)
      const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 3.2, 0), new THREE.Vector3(top.x * 0.5, 6, top.z * 0.5), new THREE.Vector3(top.x, 2.2, top.z)])
      const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x4d8dff, transparent: true, opacity: 0.12 }))
      scene.add(line); links.push(line)
    })

    // particles
    const pg = new THREE.BufferGeometry(); const pp = new Float32Array(700 * 3)
    for (let i = 0; i < 700; i++) { const r = 8 + Math.random() * 30, t = Math.random() * 6.283, y = Math.random() * 22 - 2; pp[i * 3] = Math.cos(t) * r; pp[i * 3 + 1] = y; pp[i * 3 + 2] = Math.sin(t) * r }
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3))
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x7cb2ff, size: 0.09, transparent: true, opacity: 0.7 })); scene.add(pts)

    // travelling data pulses along the links (selected tower)
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(pulse)

    // labels
    const labelHost = document.createElement('div'); labelHost.className = 'labels'; el.appendChild(labelHost)
    const labels = domains.map((d, i) => { const e = document.createElement('div'); e.className = 'lab'; e.textContent = d.short; e.onclick = () => P.current.onPick(i, 0); labelHost.appendChild(e); return e })

    // picking
    const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
    let hov: Seg | null = null
    const setMouse = (e: PointerEvent) => { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); return r }
    const hit = () => { ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? (h.object.userData as { d: number; l: number }) : null }
    const onMove = (e: PointerEvent) => {
      const r = setMouse(e); const h = hit()
      renderer.domElement.style.cursor = h ? 'pointer' : 'grab'
      if (h) { hov = segs.find((s) => s.d === h.d && s.l === h.l)!; P.current.onHover({ ...h, x: e.clientX - r.left, y: e.clientY - r.top }) } else { hov = null; P.current.onHover(null) }
    }
    let down = [0, 0]
    const onDown = (e: PointerEvent) => { down = [e.clientX, e.clientY] }
    const onUp = (e: PointerEvent) => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; setMouse(e); const h = hit(); if (h) P.current.onPick(h.d, h.l) }
    const cv = renderer.domElement
    cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointerleave', () => { hov = null; P.current.onHover(null) })

    const onResize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix() }
    const ro = new ResizeObserver(onResize); ro.observe(el)

    // loop
    const clock = new THREE.Clock(); let raf = 0, azim = Math.atan2(camera.position.x, camera.position.z)
    const v = new THREE.Vector3()
    const loop = () => {
      const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, { sel, lvl, filter } = P.current
      // grow-in + highlight
      segs.forEach((s) => {
        const grown = Math.min(1, Math.max(0, (t - 0.25 - (s.d * 0.07 + s.l * 0.12)) * 1.4))
        const isSel = s.d === sel, isLvl = isSel && s.l === lvl
        const dim = filter >= 0 && s.l !== filter
        const tgtS = grown * (isLvl ? 1.0 : 1.0), tgtOp = dim ? 0.1 : isSel ? 1 : 0.55
        const tgtEm = dim ? 0.02 : isLvl ? 1.5 : isSel ? 0.55 : hov === s ? 0.9 : 0.18
        s.s += (tgtS - s.s) * Math.min(1, dt * 6); s.op += (tgtOp - s.op) * Math.min(1, dt * 6); s.em += (tgtEm - s.em) * Math.min(1, dt * 8)
        s.mesh.scale.y = Math.max(0.001, s.s)
        s.mesh.position.y = 0.18 + (SEG_H * Math.max(0.001, s.s)) / 2 + s.l * (SEG_H + GAP) * s.s
        const k = isLvl ? 1.14 + Math.sin(t * 4) * 0.03 : isSel ? 1.06 : 1
        s.mesh.scale.x += (k - s.mesh.scale.x) * Math.min(1, dt * 8); s.mesh.scale.z = s.mesh.scale.x
        s.mat.opacity = s.op; s.mat.emissiveIntensity = s.em
      })
      towers.forEach((g, i) => { const lift = i === sel ? 0.45 + Math.sin(t * 2) * 0.08 : 0; g.position.y += (lift - g.position.y) * Math.min(1, dt * 5) })
      links.forEach((l, i) => { const m = l.material as THREE.LineBasicMaterial; m.opacity += ((i === sel ? 0.9 : 0.1) - m.opacity) * Math.min(1, dt * 6) })
      core.rotation.y = t * 0.5; ico.rotation.x = t * 0.3; inner.scale.setScalar(1 + Math.sin(t * 2) * 0.08)
      ring1.rotation.z = t * 0.6; ring2.rotation.y = t * 0.8
      pts.rotation.y = t * 0.02
      // pulse from core to selected tower
      const a = (sel / N) * Math.PI * 2, f = (t * 0.6) % 1, top = tops[sel]
      const p0 = new THREE.Vector3(0, 3.2, 0), p1 = new THREE.Vector3(top.x * 0.5, 6, top.z * 0.5), p2 = new THREE.Vector3(top.x, 2.2, top.z)
      pulse.position.copy(p0).multiplyScalar((1 - f) * (1 - f)).addScaledVector(p1, 2 * (1 - f) * f).addScaledVector(p2, f * f); void a
      // camera follows selection unless user is orbiting
      if (performance.now() > userUntil) {
        const want = Math.atan2(top.x, top.z), cur = Math.atan2(camera.position.x - target.x, camera.position.z - target.z)
        let d = want - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI
        azim = cur + d * Math.min(1, dt * 1.6)
        const rad = Math.hypot(camera.position.x, camera.position.z)
        camera.position.x = Math.sin(azim) * rad; camera.position.z = Math.cos(azim) * rad
      }
      controls.update()
      // labels
      const rect = renderer.domElement.getBoundingClientRect()
      labels.forEach((e, i) => {
        v.copy(tops[i]).setY(towers[i].position.y + tops[i].y + 0.4).project(camera)
        const behind = v.z > 1
        e.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * rect.width}px,${((1 - v.y) / 2) * rect.height}px)`
        const front = camera.position.distanceTo(tops[i]) < camera.position.length() + 1
        e.style.opacity = behind ? '0' : String(i === sel ? 1 : front ? 0.8 : 0.3)
        e.classList.toggle('on', i === sel)
      })
      renderer.render(scene, camera)
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); el.removeChild(renderer.domElement); el.removeChild(labelHost) }
  }, [])

  return <div className="scene" ref={host} />
}
