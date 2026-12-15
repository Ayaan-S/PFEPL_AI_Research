// Map (Leaflet), 3D point cloud (Three.js) and raster grid canvas.
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Site, serviceColor } from '../data'
import { ramp } from './charts'

export const BASEMAPS: Record<string, { url: string; attr: string; label: string }> = {
  osm: { label: 'Streets (OpenStreetMap)', url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors' },
  topo: { label: 'Terrain (OpenTopoMap)', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)' },
  sat: { label: 'Satellite (Esri World Imagery)', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Imagery © Esri, Maxar, Earthstar Geographics' },
}

export function SiteMap({ sites, selected, onSelect, base = 'topo', height = 460 }: {
  sites: Site[]; selected?: string | null; onSelect?: (id: string) => void; base?: string; height?: number
}) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.TileLayer | null>(null)
  const markers = useRef<L.LayerGroup | null>(null)
  useEffect(() => {
    if (!el.current || map.current) return
    map.current = L.map(el.current, { scrollWheelZoom: false, zoomControl: true }).setView([23, 79], 5)
    markers.current = L.layerGroup().addTo(map.current)
    return () => { map.current?.remove(); map.current = null }
  }, [])
  useEffect(() => {
    if (!map.current) return
    layer.current?.remove()
    const b = BASEMAPS[base]
    layer.current = L.tileLayer(b.url, { attribution: b.attr, maxZoom: 17 }).addTo(map.current)
  }, [base])
  useEffect(() => {
    if (!map.current || !markers.current) return
    markers.current.clearLayers()
    sites.forEach((s) => {
      const on = s.id === selected
      const c = L.circleMarker([s.lat, s.lng], {
        radius: on ? 10 : 7, color: '#fff', weight: 2, fillColor: serviceColor[s.service], fillOpacity: 0.95,
      })
      c.bindTooltip(`<b>${s.name}</b><br/>${s.location}<br/><i>Approximate locality marker</i>`)
      c.on('click', () => onSelect?.(s.id))
      c.addTo(markers.current!)
    })
    const sel = sites.find((s) => s.id === selected)
    if (sel) map.current.flyTo([sel.lat, sel.lng], 9, { duration: 0.8 })
    else if (sites.length) map.current.fitBounds(L.latLngBounds(sites.map((s) => [s.lat, s.lng] as [number, number])).pad(0.3))
  }, [sites, selected, onSelect])
  return <div ref={el} className="map" style={{ height }} />
}

/** Two synced maps with a swipe divider: compare basemaps at a project site */
export function SwipeMap({ center, zoom = 13, left = 'sat', right = 'topo' }: { center: [number, number]; zoom?: number; left?: string; right?: string }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const top = useRef<L.TileLayer | null>(null)
  const [pos, setPos] = useState(50)
  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { scrollWheelZoom: false }).setView(center, zoom)
    L.tileLayer(BASEMAPS[right].url, { attribution: BASEMAPS[right].attr, maxZoom: 17 }).addTo(m)
    top.current = L.tileLayer(BASEMAPS[left].url, { attribution: BASEMAPS[left].attr, maxZoom: 17 }).addTo(m)
    map.current = m
    return () => { m.remove(); map.current = null }
  }, [left, right]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { map.current?.flyTo(center, zoom, { duration: 0.8 }) }, [center, zoom])
  useEffect(() => {
    const clip = () => {
      const c = top.current?.getContainer()
      if (!c || !map.current) return
      const size = map.current.getSize()
      const nw = map.current.containerPointToLayerPoint([0, 0])
      const se = map.current.containerPointToLayerPoint(size)
      const x = map.current.containerPointToLayerPoint([(size.x * pos) / 100, 0]).x
      c.style.clip = `rect(${nw.y}px, ${x}px, ${se.y}px, ${nw.x}px)`
    }
    clip()
    map.current?.on('move zoom', clip)
    return () => { map.current?.off('move zoom', clip) }
  }, [pos])
  return (
    <div className="swipe">
      <div style={{ position: 'relative' }}>
        <div ref={el} className="map" style={{ height: 420 }} />
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${pos}%`, width: 2, background: '#fff', zIndex: 500, pointerEvents: 'none', boxShadow: '0 0 6px rgba(0,0,0,.4)' }} />
        <div className="overlay-note" style={{ zIndex: 600, left: 12, top: 10, bottom: 'auto' }}>◀ {BASEMAPS[left].label}</div>
        <div className="overlay-note" style={{ zIndex: 600, left: 'auto', right: 12, top: 10, bottom: 'auto' }}>{BASEMAPS[right].label} ▶</div>
      </div>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} aria-label="Swipe position" />
    </div>
  )
}

export const LIDAR_COLORS: Record<string, string> = { '2': '#a58b62', '5': '#3f9d5a', '6': '#d0603f', '7': '#f2c200', '14': '#4f86ff' }

export function PointCloud({ points, visible, colorBy }: { points: number[][]; visible: Record<string, boolean>; colorBy: 'class' | 'height' }) {
  const el = useRef<HTMLDivElement>(null)
  const st = useRef<{ r: THREE.WebGLRenderer; s: THREE.Scene; c: THREE.PerspectiveCamera; g?: THREE.Points; o: OrbitControls; raf: number } | null>(null)
  useEffect(() => {
    const host = el.current!
    const w = host.clientWidth, h = 440
    const r = new THREE.WebGLRenderer({ antialias: true })
    r.setPixelRatio(Math.min(2, window.devicePixelRatio))
    r.setSize(w, h)
    r.setClearColor(0x15171a)
    host.appendChild(r.domElement)
    const s = new THREE.Scene()
    const c = new THREE.PerspectiveCamera(45, w / h, 1, 2000)
    c.position.set(-150, 190, 160)
    const o = new OrbitControls(c, r.domElement)
    o.target.set(0, 0, 0)
    o.autoRotate = true
    o.autoRotateSpeed = 0.6
    o.enableDamping = true
    const loop = () => { o.update(); r.render(s, c); st.current!.raf = requestAnimationFrame(loop) }
    st.current = { r, s, c, o, raf: 0 }
    loop()
    const onR = () => { const nw = host.clientWidth; r.setSize(nw, h); c.aspect = nw / h; c.updateProjectionMatrix() }
    window.addEventListener('resize', onR)
    return () => { cancelAnimationFrame(st.current!.raf); window.removeEventListener('resize', onR); r.dispose(); host.removeChild(r.domElement); st.current = null }
  }, [])
  useEffect(() => {
    const t = st.current
    if (!t) return
    if (t.g) { t.s.remove(t.g); t.g.geometry.dispose() }
    const pts = points.filter((p) => visible[String(p[3])])
    const zs = points.map((p) => p[2])
    const zmin = Math.min(...zs), zmax = Math.max(...zs)
    const pos = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3)
    const tmp = new THREE.Color()
    pts.forEach((p, i) => {
      pos.set([p[0] - 100, (p[2] - 25) * 1.4, p[1] - 100], i * 3)
      tmp.set(colorBy === 'class' ? LIDAR_COLORS[String(p[3])] : ramp(['#2c3e91', '#2a9d8f', '#e9c46a', '#e76f51'], (p[2] - zmin) / (zmax - zmin)))
      col.set([tmp.r, tmp.g, tmp.b], i * 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    t.g = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.3, vertexColors: true, sizeAttenuation: true }))
    t.s.add(t.g)
  }, [points, visible, colorBy])
  return (
    <div className="canvas-box" ref={el} onPointerDown={() => st.current && (st.current.o.autoRotate = false)}>
      <div className="overlay-note">Drag to rotate · scroll to zoom</div>
    </div>
  )
}

/** Draws a 2D grid (row-major) to a canvas with a colour ramp; optional hillshade from a DEM grid */
export function GridCanvas({ grid, stops, vmin, vmax, shade, overlay, onHover, pixel = 7 }: {
  grid: number[][]; stops: string[]; vmin?: number; vmax?: number; shade?: number[][]; overlay?: number[][]
  onHover?: (r: number, c: number) => void; pixel?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const rows = grid.length, cols = grid[0].length
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const flat = grid.flat()
    const lo = vmin ?? Math.min(...flat), hi = vmax ?? Math.max(...flat)
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        let col = ramp(stops, (grid[i][j] - lo) / (hi - lo || 1))
        if (shade) {
          const dzdx = (shade[i][Math.min(cols - 1, j + 1)] - shade[i][Math.max(0, j - 1)]) / 2
          const dzdy = (shade[Math.min(rows - 1, i + 1)][j] - shade[Math.max(0, i - 1)][j]) / 2
          const hs = Math.max(0.35, Math.min(1.15, 0.8 + (-dzdx + -dzdy) * 0.02))
          const m = col.match(/\d+/g)!.map(Number)
          col = `rgb(${m.map((v) => Math.min(255, Math.round(v * hs))).join(',')})`
        }
        ctx.fillStyle = col
        ctx.fillRect(j * pixel, i * pixel, pixel, pixel)
        if (overlay && overlay[i][j] > 0.24) {
          ctx.fillStyle = 'rgba(20,20,20,.75)'
          ctx.fillRect(j * pixel + pixel / 4, i * pixel + pixel / 4, pixel / 2, pixel / 2)
        }
      }
  }, [grid, stops, vmin, vmax, shade, overlay, rows, cols, pixel])
  return (
    <canvas ref={ref} width={cols * pixel} height={rows * pixel} style={{ width: '100%', imageRendering: 'pixelated', borderRadius: 12, display: 'block' }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        onHover?.(Math.floor(((e.clientY - r.top) / r.height) * rows), Math.floor(((e.clientX - r.left) / r.width) * cols))
      }} />
  )
}

export function RampLegend({ stops, lo, hi, label }: { stops: string[]; lo: string; hi: string; label: string }) {
  return (
    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
      <div style={{ height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${stops.join(',')})` }} />
      <div className="row between"><span>{lo}</span><span>{label}</span><span>{hi}</span></div>
    </div>
  )
}
