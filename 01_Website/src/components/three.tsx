// Three.js scenes: terrain with bathtub flood, rockfall slope simulator, dam cross-section.
// All are simplified, labelled teaching / demonstration models.
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { S } from '../data'
import { RAMPS, ramp } from './charts'
import { Result } from './rockfall'

type Stage = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls; onFrame: (f: (t: number, dt: number) => void) => void; dispose: () => void }

function createStage(host: HTMLElement, height: number, cam: [number, number, number], target: [number, number, number], bg = 0x15171a, auto = false): Stage {
  const w = host.clientWidth || 600
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: bg < 0 })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.setSize(w, height)
  if (bg >= 0) renderer.setClearColor(bg)
  host.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, w / height, 0.5, 3000)
  camera.position.set(...cam)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(...target)
  controls.enableDamping = true
  controls.autoRotate = auto
  controls.autoRotateSpeed = 0.7
  const frames: ((t: number, dt: number) => void)[] = []
  const clock = new THREE.Clock()
  let raf = 0
  const loop = () => {
    const dt = clock.getDelta(), t = clock.elapsedTime
    controls.update()
    frames.forEach((f) => f(t, dt))
    renderer.render(scene, camera)
    raf = requestAnimationFrame(loop)
  }
  loop()
  const onR = () => { const nw = host.clientWidth; renderer.setSize(nw, height); camera.aspect = nw / height; camera.updateProjectionMatrix() }
  window.addEventListener('resize', onR)
  controls.addEventListener('start', () => { controls.autoRotate = false })
  return {
    renderer, scene, camera, controls, onFrame: (f) => frames.push(f),
    dispose: () => {
      cancelAnimationFrame(raf); window.removeEventListener('resize', onR)
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.() })
      renderer.dispose(); if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    },
  }
}

// ------------------------------------------------------------------ terrain
export type TerrainLayer = 'dem' | 'susceptibility' | 'flood' | 'landslides'
const SIZE = 200, BASE = 40

export function Terrain3D({ layer, exag, water, rain, height = 460, auto = false, onStats }: {
  layer: TerrainLayer; exag: number; water: number; rain: boolean; height?: number; auto?: boolean; onStats?: (s: { inundated: number; maxDepth: number }) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const st = useRef<{ stage: Stage; mesh: THREE.Mesh; wmesh: THREE.Mesh; geo: THREE.PlaneGeometry; rainPts: THREE.Points } | null>(null)
  const rainOn = useRef(rain)
  rainOn.current = rain
  const G = S.grids
  const n: number = G.size
  const flat: number[] = (G.dem as number[][]).flat()
  const hmin = Math.min(...flat), hmax = Math.max(...flat)

  useEffect(() => {
    const stage = createStage(host.current!, height, [-230, 170, 230], [0, 10, 0], 0x15171a, auto)
    stage.scene.add(new THREE.AmbientLight(0xffffff, 0.55))
    const sun = new THREE.DirectionalLight(0xffffff, 1.1)
    sun.position.set(150, 260, 90)
    stage.scene.add(sun)
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, n - 1, n - 1)
    geo.rotateX(-Math.PI / 2)
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3))
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }))
    stage.scene.add(mesh)
    const wmesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3b7fb8, transparent: true, opacity: 0.55, roughness: 0.2, metalness: 0.1 }))
    stage.scene.add(wmesh)
    // base skirt
    const box = new THREE.Mesh(new THREE.BoxGeometry(SIZE, 2, SIZE), new THREE.MeshStandardMaterial({ color: 0x2a2b2e }))
    box.position.y = -1.2
    stage.scene.add(box)
    // rain
    const N = 900
    const rp = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) rp.set([(Math.random() - 0.5) * SIZE, Math.random() * 140, (Math.random() - 0.5) * SIZE], i * 3)
    const rg = new THREE.BufferGeometry()
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3))
    const rainPts = new THREE.Points(rg, new THREE.PointsMaterial({ color: 0x9cc7ee, size: 1.6, transparent: true, opacity: 0.85 }))
    rainPts.visible = false
    stage.scene.add(rainPts)
    stage.onFrame((_t, dt) => {
      rainPts.visible = rainOn.current
      if (!rainOn.current) return
      const a = rg.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < N; i++) { let y = a.getY(i) - dt * 90; if (y < 0) y = 140; a.setY(i, y) }
      a.needsUpdate = true
    })
    st.current = { stage, mesh, wmesh, geo, rainPts }
    return () => { stage.dispose(); st.current = null }
  }, [height, auto, n])

  useEffect(() => {
    const s = st.current
    if (!s) return
    const pos = s.geo.getAttribute('position') as THREE.BufferAttribute
    const col = s.geo.getAttribute('color') as THREE.BufferAttribute
    const c = new THREE.Color()
    const wy = water * BASE * exag
    let inund = 0, maxD = 0
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const k = i * n + j
        const h = ((G.dem[i][j] - hmin) / (hmax - hmin)) * BASE * exag
        pos.setY(k, h)
        if (layer === 'dem') c.set(ramp(RAMPS.terrain, (G.dem[i][j] - hmin) / (hmax - hmin)))
        else if (layer === 'susceptibility') c.set(ramp(RAMPS.risk, G.susceptibility[i][j] / 0.6))
        else if (layer === 'flood') c.set(ramp(RAMPS.water, G.flood[i][j]))
        else c.set(G.landslides[i][j] > 0.24 ? '#b4302a' : ramp(RAMPS.terrain, (G.dem[i][j] - hmin) / (hmax - hmin)))
        if (h < wy) { c.lerp(new THREE.Color(0x2c6ea8), 0.6); inund++; maxD = Math.max(maxD, wy - h) }
        col.setXYZ(k, c.r, c.g, c.b)
      }
    pos.needsUpdate = true; col.needsUpdate = true
    s.geo.computeVertexNormals()
    s.wmesh.position.y = wy
    s.wmesh.visible = water > 0
    onStats?.({ inundated: (inund / (n * n)) * 100, maxDepth: exag ? (maxD / (BASE * exag)) * (hmax - hmin) : 0 })
  }, [layer, exag, water, n, G, hmin, hmax, onStats])

  return (
    <div className="canvas-box" ref={host} style={{ minHeight: height }}>
      <div className="overlay-note">Drag to rotate · right-drag to pan · scroll to zoom</div>
    </div>
  )
}

// ------------------------------------------------------------------ rockfall
export function Rockfall3D({ result, slopeDeg, heightM, barrierH, capacityKJ, dia, playKey, height = 460 }: {
  result: Result; slopeDeg: number; heightM: number; barrierH: number; capacityKJ: number; dia: number; playKey: number; height?: number
}) {
  const host = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Stage | null>(null)
  const group = useRef<THREE.Group | null>(null)
  const anim = useRef<{ rocks: THREE.Mesh[]; trails: THREE.Line[]; t0: number; res: Result } | null>(null)

  useEffect(() => {
    const stage = createStage(host.current!, height, [30, 28, 95], [25, 14, 0], 0xe9e6df)
    stage.scene.add(new THREE.AmbientLight(0xffffff, 0.7))
    const sun = new THREE.DirectionalLight(0xffffff, 1)
    sun.position.set(40, 80, 60)
    stage.scene.add(sun)
    stageRef.current = stage
    const g = new THREE.Group()
    stage.scene.add(g)
    group.current = g
    stage.onFrame((t) => {
      const a = anim.current
      if (!a) return
      if (a.t0 < 0) a.t0 = t
      const tt = ((t - a.t0) / 0.03) | 0  // sample index (30 ms per sample)
      const maxLen = Math.max(...a.res.trajs.map((q) => q.pts.length / 2))
      const loop = tt % (maxLen + 40)
      a.res.trajs.forEach((q, i) => {
        const len = q.pts.length / 2
        const idx = Math.min(loop, len - 1)
        a.rocks[i].position.set(q.pts[idx * 2], q.pts[idx * 2 + 1], q.z)
        a.trails[i].geometry.setDrawRange(0, idx + 1)
      })
    })
    return () => { stage.dispose(); stageRef.current = null }
  }, [height])

  useEffect(() => {
    const stage = stageRef.current, g = group.current
    if (!stage || !g) return
    while (g.children.length) { const o = g.children.pop()! as THREE.Mesh; o.geometry?.dispose?.() }
    const th = (slopeDeg * Math.PI) / 180
    const toe = heightM / Math.tan(th), W = 18
    // ground profile extruded
    const shape = new THREE.Shape()
    shape.moveTo(-25, -4); shape.lineTo(-25, heightM); shape.lineTo(0, heightM); shape.lineTo(toe, 0); shape.lineTo(toe + 70, 0); shape.lineTo(toe + 70, -4); shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape, { depth: W * 2, bevelEnabled: false })
    geo.translate(0, 0, -W)
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x8c8678, roughness: 1 })))
    // road surface strip
    const road = new THREE.Mesh(new THREE.BoxGeometry(70, 0.15, W * 2), new THREE.MeshStandardMaterial({ color: 0x4a4a4c }))
    road.position.set(toe + 35, 0.08, 0)
    g.add(road)
    // barrier posts + net
    const bx = result.barrierX
    const frac = Math.min(1, capacityKJ / 10000)
    const netCol = new THREE.Color().setHSL(0.08 - 0.08 * frac, 0.75, 0.45)
    for (let z = -W; z <= W; z += 5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, barrierH, 8), new THREE.MeshStandardMaterial({ color: 0x2f5fa8 }))
      post.position.set(bx, barrierH / 2, z)
      g.add(post)
    }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, barrierH, 1, 1), new THREE.MeshStandardMaterial({ color: netCol, transparent: true, opacity: 0.45, side: THREE.DoubleSide, wireframe: false }))
    net.rotation.y = Math.PI / 2
    net.position.set(bx, barrierH / 2, 0)
    g.add(net)
    // rocks + trails
    const rocks: THREE.Mesh[] = [], trails: THREE.Line[] = []
    const colOf = { caught: 0x3d8b57, overtopped: 0xc0392b, brokethrough: 0xc0392b, 'stopped-before': 0xd08a2a, passed: 0x888888 } as const
    result.trajs.forEach((q) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(Math.max(0.75, dia / 2), 1), new THREE.MeshStandardMaterial({ color: colOf[q.outcome], flatShading: true }))
      g.add(m); rocks.push(m)
      const lg = new THREE.BufferGeometry()
      const arr = new Float32Array((q.pts.length / 2) * 3)
      for (let i = 0; i < q.pts.length / 2; i++) arr.set([q.pts[i * 2], q.pts[i * 2 + 1], q.z], i * 3)
      lg.setAttribute('position', new THREE.BufferAttribute(arr, 3))
      lg.setDrawRange(0, 0)
      const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: colOf[q.outcome], transparent: true, opacity: 0.55 }))
      g.add(ln); trails.push(ln)
    })
    anim.current = { rocks, trails, t0: -1, res: result }
    const cx = toe * 0.5 + p0(barrierDistGuess(result)) * 0.5
    stage.controls.target.set(cx, heightM * 0.33, 0)
    stage.camera.position.set(cx + 18, heightM * 0.8, 95 + heightM * 1.5 + toe * 0.4)
  }, [result, slopeDeg, heightM, barrierH, capacityKJ, dia, playKey])

  return (
    <div className="canvas-box" ref={host} style={{ minHeight: height }}>
      <div className="overlay-note">Simplified teaching model · illustrative, not RocFall / RAMMS</div>
    </div>
  )
}

// ------------------------------------------------------------------ dam section
export function Dam3D({ pool, anomaly, height = 460 }: { pool: number; anomaly: boolean; height?: number }) {
  const host = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Stage | null>(null)
  const dyn = useRef<{ water: THREE.Mesh; line: THREE.Line; pz: THREE.Mesh[]; parts: THREE.Points; path: THREE.Vector3[]; pool: number }>()
  const H = 40, crest = 6, B = 0.75 * H + crest, D = 44

  useEffect(() => {
    const stage = createStage(host.current!, height, [B / 2 - 25, 42, 118], [B / 2 - 8, 17, 0], 0xe9e6df, false)
    stage.scene.add(new THREE.AmbientLight(0xffffff, 0.7))
    const sun = new THREE.DirectionalLight(0xffffff, 1)
    sun.position.set(-40, 90, 60)
    stage.scene.add(sun)
    const shape = new THREE.Shape()
    shape.moveTo(0, 0); shape.lineTo(B, 0); shape.lineTo(crest, H); shape.lineTo(0, H); shape.closePath()
    const dg = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false })
    dg.translate(0, 0, -D / 2)
    stage.scene.add(new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ color: 0xb4a98f, roughness: 0.95 })))
    // inspection gallery
    const gal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, D + 0.2), new THREE.MeshStandardMaterial({ color: 0x3a3a3c }))
    gal.position.set(0.3 * B + 2, 6, 0)
    stage.scene.add(gal)
    // valley floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(B + 150, 3, D + 30), new THREE.MeshStandardMaterial({ color: 0x7a7468 }))
    floor.position.set(B / 2 - 20, -1.6, 0)
    stage.scene.add(floor)
    const water = new THREE.Mesh(new THREE.BoxGeometry(100, 1, D + 30), new THREE.MeshStandardMaterial({ color: 0x3b7fb8, transparent: true, opacity: 0.6, roughness: 0.2 }))
    stage.scene.add(water)
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x1b5fb3 }))
    stage.scene.add(line)
    const pz: THREE.Mesh[] = []
    ;[0.12, 0.3, 0.55, 0.8].forEach((f) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), new THREE.MeshStandardMaterial({ color: 0x4f7d5b }))
      m.position.set(f * B, 1.2, D / 2 + 0.6)
      stage.scene.add(m); pz.push(m)
    })
    const NP = 160
    const pg = new THREE.BufferGeometry()
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3))
    const parts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x1b5fb3, size: 1.1 }))
    stage.scene.add(parts)
    dyn.current = { water, line, pz, parts, path: [], pool: 0 }
    stage.onFrame((t) => {
      const d = dyn.current!
      ;(d.water.material as THREE.MeshStandardMaterial).opacity = 0.55 + Math.sin(t * 1.6) * 0.04
      const path = d.path
      if (path.length < 2) return
      const a = pg.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < NP; i++) {
        const u = (((i / NP) + t * 0.05) % 1) * (path.length - 1)
        const k = Math.floor(u), f = u - k
        const p0 = path[k], p1 = path[Math.min(path.length - 1, k + 1)]
        a.setXYZ(i, p0.x + (p1.x - p0.x) * f, p0.y + (p1.y - p0.y) * f + Math.sin(t * 3 + i) * 0.12, (i % 9 - 4) * (D / 10))
      }
      a.needsUpdate = true
    })
    stageRef.current = stage
    return () => { stage.dispose(); stageRef.current = null; dyn.current = undefined }
  }, [height, B, D])

  useEffect(() => {
    const d = dyn.current
    if (!d) return
    const hw = pool * H, tw = 1.5
    d.water.scale.y = Math.max(0.01, hw)
    d.water.position.set(-50, hw / 2, 0)
    const k = anomaly ? 1.55 : 1
    const pts = [
      new THREE.Vector3(0, hw, D / 2 + 0.3),
      new THREE.Vector3(0.3 * B, Math.min(hw, hw * 0.42 * k), D / 2 + 0.3),
      new THREE.Vector3(0.65 * B, Math.min(hw * 0.9, hw * 0.2 * k + tw), D / 2 + 0.3),
      new THREE.Vector3(B, tw, D / 2 + 0.3),
    ]
    const curve = new THREE.CatmullRomCurve3(pts)
    const samples = curve.getPoints(60)
    d.line.geometry.setFromPoints(samples)
    d.path = samples
    ;[0.12, 0.3, 0.55, 0.8].forEach((f, i) => {
      const head = headAt(f, hw, tw, k)
      d.pz[i].position.y = Math.max(1.2, head)
      ;(d.pz[i].material as THREE.MeshStandardMaterial).color.set(anomaly && i >= 2 ? 0xc0392b : 0x4f7d5b)
    })
  }, [pool, anomaly, B, D])

  return (
    <div className="canvas-box" ref={host} style={{ minHeight: height }}>
      <div className="overlay-note">Illustrative simplified section · not a seepage or stability analysis</div>
    </div>
  )
}

/** Simplified phreatic head at fraction f of the base width (teaching model) */
const p0 = (x: number) => x
const barrierDistGuess = (r: Result) => r.barrierX - r.toeX

export function headAt(f: number, hw: number, tw: number, k: number) {
  const pts: [number, number][] = [[0, hw], [0.3, Math.min(hw, hw * 0.42 * k)], [0.65, Math.min(hw * 0.9, hw * 0.2 * k + tw)], [1, tw]]
  for (let i = 0; i < pts.length - 1; i++) {
    if (f >= pts[i][0] && f <= pts[i + 1][0]) {
      const u = (f - pts[i][0]) / (pts[i + 1][0] - pts[i][0])
      return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u
    }
  }
  return tw
}
