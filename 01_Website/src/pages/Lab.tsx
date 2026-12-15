import { useEffect, useMemo, useState } from 'react'
import { Nav } from '../App'
import { PageHead, Seg, Syn } from '../components/ui'
import { BarChart, HBars } from '../components/charts'
import { Terrain3D, Rockfall3D, Dam3D, TerrainLayer, headAt } from '../components/three'
import { simulate } from '../components/rockfall'
import { S } from '../data'

type Tab = 'terrain' | 'rockfall' | 'dam'

export default function Lab({ sub }: Nav) {
  const [tab, setTab] = useState<Tab>((['rockfall', 'dam'] as string[]).includes(sub || '') ? (sub as Tab) : 'terrain')
  useEffect(() => { setTab((['rockfall', 'dam'] as string[]).includes(sub || '') ? (sub as Tab) : 'terrain') }, [sub])
  return (
    <>
      <PageHead eyebrow="AI research" title="3D lab"
        lede="Three hands-on models. Change the sliders and watch the scene respond. They are simplified teaching models built on synthetic or generic parameters: they show how a method behaves and are not engineering analyses."
        right={<Seg value={tab} onChange={(t) => { setTab(t); history.replaceState(null, '', `#/lab/${t}`) }} options={[{ v: 'terrain', label: 'Terrain & flood' }, { v: 'rockfall', label: 'Rockfall simulator' }, { v: 'dam', label: 'Dam section' }]} />} />
      <div key={tab} style={{ animation: 'fade .3s ease' }}>
        {tab === 'terrain' && <TerrainLab />}
        {tab === 'rockfall' && <RockfallLab />}
        {tab === 'dam' && <DamLab />}
      </div>
    </>
  )
}

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <div className="row between small"><span className="muted">{label}</span><b className="mono">{value}{unit}</b></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} style={{ width: '100%', accentColor: '#1c1b19' }} />
    </label>
  )
}

function TerrainLab() {
  const [layer, setLayer] = useState<TerrainLayer>('susceptibility')
  const [exag, setExag] = useState(1.4)
  const [water, setWater] = useState(0.08)
  const [rain, setRain] = useState(false)
  const [stats, setStats] = useState({ inundated: 0, maxDepth: 0 })
  useEffect(() => {
    if (!rain) return
    const id = setInterval(() => setWater((w) => Math.min(0.55, +(w + 0.004).toFixed(3))), 120)
    return () => clearInterval(id)
  }, [rain])
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.9fr) minmax(0,1fr)' }}>
      <div>
        <div className="row wrap" style={{ marginBottom: 8 }}><Syn /><span className="small muted">{S.label}</span></div>
        <Terrain3D layer={layer} exag={exag} water={water} rain={rain} height={500} auto onStats={setStats} />
      </div>
      <div className="card">
        <div className="eyebrow">Surface layer</div>
        <div className="chips" style={{ margin: '8px 0 18px' }}>
          {([['dem', 'Elevation'], ['susceptibility', 'Landslide risk (RF)'], ['flood', 'Flood index'], ['landslides', 'Inventory']] as [TerrainLayer, string][]).map(([k, l]) => <button key={k} className={`chip ${layer === k ? 'on' : ''}`} onClick={() => setLayer(k)}>{l}</button>)}
        </div>
        <Slider label="Vertical exaggeration" value={exag} min={0.4} max={3} step={0.1} unit="×" onChange={setExag} />
        <Slider label="Water level (share of relief)" value={water} min={0} max={0.7} step={0.01} onChange={setWater} />
        <div className="row" style={{ gap: 8, marginBottom: 16 }}>
          <button className={`chip ${rain ? 'on' : ''}`} onClick={() => setRain(!rain)}>{rain ? '■ Stop storm' : '▶ Start storm'}</button>
          <button className="chip" onClick={() => { setRain(false); setWater(0.08) }}>Reset water</button>
        </div>
        <div className="grid g2" style={{ gap: 10 }}>
          <div className="card soft stat" style={{ padding: 14 }}><div className="serif" style={{ fontSize: 34 }}>{stats.inundated.toFixed(1)}%</div><div className="small muted">of tile below water</div></div>
          <div className="card soft stat" style={{ padding: 14 }}><div className="serif" style={{ fontSize: 34 }}>{stats.maxDepth.toFixed(0)} m</div><div className="small muted">maximum depth</div></div>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>A "bathtub" model: every cell below the water surface counts as flooded. Real flood mapping uses hydraulic models such as HEC-RAS with calibrated flows.</p>
      </div>
    </div>
  )
}

function RockfallLab() {
  const [p, setP] = useState({ slopeDeg: 62, heightM: 45, dia: 0.8, capacityKJ: 1000, barrierH: 4, barrierDist: 8, n: 40, roughness: 10 })
  const [key, setKey] = useState(0)
  const set = (k: keyof typeof p) => (v: number) => setP((o) => ({ ...o, [k]: v }))
  const res = useMemo(() => simulate(p), [p])
  const s = res.stats
  const total = p.n
  const eHist = useMemo(() => {
    const e = res.trajs.filter((t) => t.eBarrier > 0).map((t) => t.eBarrier)
    const bins = [0, 250, 500, 1000, 2000, 3000, 5000, 10000, 1e9]
    return bins.slice(0, -1).map((b, i) => ({ label: i === bins.length - 2 ? `>${b / 1000}k` : `${b}-${bins[i + 1]}`, values: [e.filter((x) => x >= b && x < bins[i + 1]).length] }))
  }, [res])
  const mass = Math.round((4 / 3) * Math.PI * (p.dia / 2) ** 3 * 2600)
  return (
    <>
      <div className="note" style={{ marginBottom: 14 }}>Simplified 2D ballistic model: plane slope + flat bench, generic restitution, random impact scatter ({p.roughness}°). It illustrates how slope, block size, barrier height and energy class interact. It is <b>not</b> RocFall, RAMMS or a design check. PFEPL's real rockfall design uses validated trajectory software and field calibration.</div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.9fr) minmax(0,1fr)' }}>
        <div>
          <Rockfall3D result={res} slopeDeg={p.slopeDeg} heightM={p.heightM} barrierH={p.barrierH} capacityKJ={p.capacityKJ} dia={p.dia} playKey={key} height={500} />
          <div className="legend" style={{ marginTop: 8 }}><span><i style={{ background: '#3d8b57' }} />caught</span><span><i style={{ background: '#c0392b' }} />passed barrier</span><span><i style={{ background: '#d08a2a' }} />stopped before barrier</span></div>
        </div>
        <div className="card">
          <Slider label="Slope angle" value={p.slopeDeg} min={35} max={80} step={1} unit="°" onChange={set('slopeDeg')} />
          <Slider label="Slope height" value={p.heightM} min={15} max={90} step={1} unit=" m" onChange={set('heightM')} />
          <Slider label={`Block diameter (≈ ${mass.toLocaleString()} kg)`} value={p.dia} min={0.3} max={1.6} step={0.1} unit=" m" onChange={set('dia')} />
          <Slider label="Barrier energy class" value={p.capacityKJ} min={250} max={10000} step={250} unit=" kJ" onChange={set('capacityKJ')} />
          <Slider label="Barrier height" value={p.barrierH} min={2} max={8} step={0.5} unit=" m" onChange={set('barrierH')} />
          <Slider label="Barrier distance from toe" value={p.barrierDist} min={2} max={30} step={1} unit=" m" onChange={set('barrierDist')} />
          <Slider label="Surface roughness scatter" value={p.roughness} min={0} max={25} step={1} unit="°" onChange={set('roughness')} />
          <Slider label="Blocks simulated" value={p.n} min={10} max={80} step={5} onChange={set('n')} />
          <button className="chip" onClick={() => setKey(key + 1)}>↻ Replay animation</button>
        </div>
      </div>
      <div className="grid g4" style={{ marginTop: 16 }}>
        <div className="card stat"><div className="n">{Math.round((s.caught / total) * 100)}%</div><div className="d">blocks caught by barrier</div></div>
        <div className="card stat"><div className="n">{Math.round((s.passed / total) * 100)}%</div><div className="d">passed ({s.overtopped} over the top, {s.broke} exceeded energy class)</div></div>
        <div className="card stat"><div className="n">{Math.round(s.maxE).toLocaleString()}</div><div className="d">max energy at barrier (kJ)</div></div>
        <div className="card stat"><div className="n">{s.maxBounce.toFixed(1)}</div><div className="d">max rock height at barrier (m)</div></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <b>Energy at the barrier line (kJ), blocks that reached it</b>
        <BarChart height={200} fmt={(v) => v.toFixed(0)} groups={[{ name: 'Blocks', color: '#b4492f' }]} data={eHist} />
        <p className="small muted" style={{ margin: 0 }}>Compare with the selected energy class ({p.capacityKJ.toLocaleString()} kJ). Barriers are tested in the field to energy classes; this model only shows the trend.</p>
      </div>
    </>
  )
}

function DamLab() {
  const [pool, setPool] = useState(0.7)
  const [anom, setAnom] = useState(false)
  const H = 40, hw = pool * H, tw = 1.5
  const pz = [0.12, 0.3, 0.55, 0.8].map((f, i) => ({ id: `P${i + 1}`, base: headAt(f, hw, tw, 1), cur: headAt(f, hw, tw, anom ? 1.55 : 1) }))
  return (
    <>
      <div className="note" style={{ marginBottom: 14 }}>Illustrative masonry gravity dam section with a simplified seepage line. The numbers show how piezometer readings respond to reservoir level and to a seepage anomaly. It is not a seepage or stability analysis.</div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.9fr) minmax(0,1fr)' }}>
        <Dam3D pool={pool} anomaly={anom} height={500} />
        <div className="card">
          <Slider label="Reservoir level (share of dam height)" value={pool} min={0.1} max={0.95} step={0.01} onChange={setPool} />
          <label className="row" style={{ gap: 10, cursor: 'pointer', marginBottom: 16 }}><input type="checkbox" checked={anom} onChange={(e) => setAnom(e.target.checked)} /> Simulate seepage anomaly (seepage line rises downstream)</label>
          <div className="eyebrow">Piezometer heads (m above base)</div>
          <div style={{ marginTop: 10 }}>
            <HBars color={anom ? '#b4492f' : '#4f7d5b'} fmt={(v) => v.toFixed(1)} items={pz.map((p) => ({ label: p.id, value: p.cur }))} />
          </div>
          <div style={{ marginTop: 14 }}>
            {pz.filter((p) => p.cur > p.base * 1.15 + 0.3).map((p) => <div key={p.id} className="note rust" style={{ marginBottom: 6 }}>⚠ {p.id} is {(((p.cur - p.base) / Math.max(0.1, p.base)) * 100).toFixed(0)}% above the expected reading for this pool level: an engineer should review.</div>)}
            {!pz.some((p) => p.cur > p.base * 1.15 + 0.3) && <div className="note green">All piezometers within expected range for this reservoir level.</div>}
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>This is the idea behind the anomaly detection demonstrated on the Synthetic & real data page: compare each reading with what the reservoir level predicts.</p>
        </div>
      </div>
    </>
  )
}
