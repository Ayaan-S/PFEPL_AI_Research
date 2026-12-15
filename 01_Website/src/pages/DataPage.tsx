import { useMemo, useState } from 'react'
import { Nav } from '../App'
import { R, S } from '../data'
import { PageHead, Seg, Syn, Real, Ext, Vf, SearchBox, match } from '../components/ui'
import { LineChart, BarChart, HBars, RAMPS, ramp } from '../components/charts'
import { GridCanvas, PointCloud, RampLegend, SwipeMap, LIDAR_COLORS } from '../components/viz'

type Tab = 'demos' | 'explorer' | 'methods' | 'compare'
const DEMOS = [
  ['terrain', 'Terrain & flood index'], ['landslide', 'Landslide ML'], ['lidar', 'LiDAR 3D'], ['rockfall', 'Rockfall change'],
  ['hydro', 'Water level forecast'], ['dam', 'Dam anomaly'], ['bore', 'Boreholes'], ['sat', 'Satellite vs terrain (real)'],
] as const

export default function DataPage({ sub }: Nav) {
  const [tab, setTab] = useState<Tab>((['explorer', 'methods', 'compare'] as string[]).includes(sub || '') ? (sub as Tab) : 'demos')
  return (
    <>
      <PageHead eyebrow="Data & tools" title="Synthetic & real data"
        lede={<>Working demonstrations of the AI workflows on <b>synthetic</b> data, plus an explorer of the <b>real</b> public datasets PFEPL can use. Synthetic results show how a method works. They are not PFEPL results or expected field accuracy.</>}
        right={<Seg value={tab} onChange={setTab} options={[{ v: 'demos', label: 'Demonstrations' }, { v: 'explorer', label: 'Dataset explorer' }, { v: 'methods', label: 'Synthetic methods' }, { v: 'compare', label: 'Synthetic vs real' }]} />} />
      {tab === 'demos' && <Demos />}
      {tab === 'explorer' && <Explorer />}
      {tab === 'methods' && <Methods />}
      {tab === 'compare' && <Compare />}
    </>
  )
}

function Demos() {
  const [d, setD] = useState<string>('terrain')
  return (
    <>
      <div className="chips" style={{ marginBottom: 16 }}>
        {DEMOS.map(([k, l]) => <button key={k} className={`chip ${d === k ? 'on' : ''}`} onClick={() => setD(k)}>{l}</button>)}
      </div>
      <div key={d} style={{ animation: 'fade .3s ease' }}>
        {d === 'terrain' && <Terrain />}
        {d === 'landslide' && <Landslide />}
        {d === 'lidar' && <Lidar />}
        {d === 'rockfall' && <Rockfall />}
        {d === 'hydro' && <Hydro />}
        {d === 'dam' && <Dam />}
        {d === 'bore' && <Bore />}
        {d === 'sat' && <Sat />}
      </div>
    </>
  )
}

function DemoHead({ title, text, real }: { title: string; text: string; real?: boolean }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div className="row wrap">{real ? <Real>Real public basemap tiles</Real> : <Syn />}<span className="small muted">{real ? 'Live tiles from public map services' : S.label}</span></div>
      <h2 className="serif" style={{ fontSize: 32, margin: '8px 0 4px' }}>{title}</h2>
      <p className="muted" style={{ margin: 0, maxWidth: 860 }}>{text}</p>
    </div>
  )
}

function Terrain() {
  const [layer, setLayer] = useState<'dem' | 'slope' | 'flood'>('dem')
  const [h, setH] = useState<[number, number] | null>(null)
  const G = S.grids
  const stops = layer === 'dem' ? RAMPS.terrain : layer === 'slope' ? ['#f7f4ee', '#e9c46a', '#e76f51', '#7a1f1f'] : RAMPS.water
  return (
    <>
      <DemoHead title="Terrain analysis and flood-susceptibility index" text="A fractal DEM with a meandering valley is processed the way a real Copernicus GLO-30 or drone DSM would be: slope, D8 flow accumulation, height above nearest drainage (HAND) and the topographic wetness index (TWI). The flood index combines HAND (65%) and TWI (35%). It is a rule-based screening layer, not a hydraulic model." />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr)' }}>
        <div className="card">
          <Seg value={layer} onChange={setLayer} options={[{ v: 'dem', label: 'Elevation' }, { v: 'slope', label: 'Slope' }, { v: 'flood', label: 'Flood index' }]} />
          <div style={{ marginTop: 12 }}><GridCanvas grid={G[layer]} stops={stops} shade={G.dem} onHover={(r, c) => setH([r, c])} /></div>
          <RampLegend stops={stops} lo="low" hi="high" label={layer === 'dem' ? 'Elevation (m)' : layer === 'slope' ? 'Slope (deg)' : 'Flood-susceptibility index (0-1)'} />
        </div>
        <div className="card soft">
          <div className="eyebrow">Cell inspector</div>
          {h && G.dem[h[0]]?.[h[1]] !== undefined ? (
            <dl className="kv" style={{ gridTemplateColumns: '150px 1fr', marginTop: 8 }}>
              <dt>Cell (row, col)</dt><dd className="mono">{h[0]}, {h[1]} · {G.cell_m} m cells</dd>
              <dt>Elevation</dt><dd>{G.dem[h[0]][h[1]].toFixed(1)} m</dd>
              <dt>Slope</dt><dd>{G.slope[h[0]][h[1]].toFixed(1)}°</dd>
              <dt>Flood index</dt><dd>{G.flood[h[0]][h[1]].toFixed(2)}</dd>
              <dt>Landslide susceptibility</dt><dd>{(G.susceptibility[h[0]][h[1]] * 100).toFixed(1)}%</dd>
            </dl>
          ) : <p className="muted">Move the pointer over the map to read the values in each cell.</p>}
          <div className="eyebrow" style={{ marginTop: 18 }}>Real-data equivalent</div>
          <p className="small" style={{ marginTop: 4 }}>Replace the synthetic DEM with Copernicus DEM GLO-30 or CartoDEM for corridor studies, or a drone DSM for site work. Calibrate the flood index against Sentinel-1 flood extents before using it for decisions.</p>
        </div>
      </div>
    </>
  )
}

function Landslide() {
  const L = S.landslide
  const [split, setSplit] = useState<'random' | 'spatial'>('spatial')
  const [show, setShow] = useState(true)
  const imp = Object.entries(L.rf_feature_importance as Record<string, number>).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
  return (
    <>
      <DemoHead title="Landslide susceptibility with machine learning" text={`${L.n_cells.toLocaleString()} cells with 11 conditioning factors (slope, aspect, curvature, TWI, distance to channel, NDVI, rainfall, lithology, elevation). ${L.positives.toLocaleString()} landslide cells come from a known rule plus randomness. Three models are compared on a random split and on a spatial block hold-out (the eastern 30% of the area is held out).`} />
      <div className="grid g2">
        <div className="card">
          <div className="row between wrap"><b>Random forest susceptibility</b><label className="small"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> overlay inventory</label></div>
          <div style={{ marginTop: 10 }}><GridCanvas grid={S.grids.susceptibility} stops={RAMPS.risk} vmin={0} vmax={0.6} shade={S.grids.dem} overlay={show ? S.grids.landslides : undefined} /></div>
          <RampLegend stops={RAMPS.risk} lo="0" hi="≥ 0.6" label="Predicted probability" />
        </div>
        <div className="card">
          <div className="row between wrap"><b>Model performance</b><Seg value={split} onChange={setSplit} options={[{ v: 'random', label: 'Random split' }, { v: 'spatial', label: 'Spatial hold-out' }]} /></div>
          <div style={{ marginTop: 10 }}>
            <BarChart max={1} groups={[{ name: 'AUC', color: '#1c1b19' }, { name: 'F1', color: '#b4492f' }, { name: 'Recall', color: '#b7862c' }]}
              data={L.performance.map((p: Record<string, number | string>) => ({ label: String(p.model), values: [p[`auc_${split}`], p[`f1_${split}`], p[`recall_${split}`]] as number[] }))} />
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>{L.note} On real data the gap between random and spatial validation is usually larger, because nearby cells are correlated.</p>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <b>Random forest feature importance</b>
        <div style={{ marginTop: 12 }}><HBars items={imp} /></div>
      </div>
    </>
  )
}

function Lidar() {
  const L = S.lidar
  const [vis, setVis] = useState<Record<string, boolean>>({ '2': true, '5': true, '6': true, '7': true, '14': true })
  const [by, setBy] = useState<'class' | 'height'>('class')
  const total = Object.values(L.counts as Record<string, number>).reduce((a, b) => a + b, 0)
  return (
    <>
      <DemoHead title="Classified LiDAR point cloud" text="A 200 m × 200 m synthetic scan with ground, buildings, trees, a power line and noise, labelled with ASPRS classes. An AI classifier would produce this output from an unclassified cloud. Here the labels are exact because the scene was generated. 22,000 of the points are shown." />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <PointCloud points={L.points} visible={vis} colorBy={by} />
        <div className="card">
          <Seg value={by} onChange={setBy} options={[{ v: 'class', label: 'Colour by class' }, { v: 'height', label: 'Colour by height' }]} />
          <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
            {Object.entries(L.classes as Record<string, string>).map(([k, name]) => (
              <label key={k} className="row between" style={{ fontSize: 14, cursor: 'pointer' }}>
                <span className="row" style={{ gap: 8 }}><input type="checkbox" checked={vis[k]} onChange={() => setVis({ ...vis, [k]: !vis[k] })} /><i style={{ width: 11, height: 11, borderRadius: 3, background: LIDAR_COLORS[k], display: 'inline-block' }} />{name} <span className="mono muted">({k})</span></span>
                <span className="mono">{((L.counts[k] / total) * 100).toFixed(1)}%</span>
              </label>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: 14 }}>Real-data route: PDAL ground filtering (SMRF / CSF) and then a point-cloud network such as KPConv or RandLA-Net, fine-tuned on PFEPL tiles. Validate with per-class IoU on hand-labelled tiles.</p>
        </div>
      </div>
    </>
  )
}

function Rockfall() {
  const R2 = S.rockfall
  const [lod, setLod] = useState(R2.lod_m)
  const det = useMemo(() => (R2.diff as number[][]).flat().filter((v) => v < -lod).length, [lod, R2.diff])
  return (
    <>
      <DemoHead title="Rockfall detection by multi-epoch change detection" text={`Two synthetic surveys of a ${R2.width_m} m × ${R2.height_m} m cliff face. Five blocks detach between the two epochs. Cells whose surface moved back by more than the level of detection (LoD) are flagged, as M3C2 does in CloudCompare or py4dgeo on real scans.`} />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
        <div className="card">
          <GridCanvas grid={R2.diff.map((r: number[]) => r.map((v) => (v < -lod ? v : Math.abs(v) < lod ? 0 : v)))} stops={RAMPS.diverge} vmin={-1} vmax={1} pixel={8} />
          <RampLegend stops={RAMPS.diverge} lo="-1 m (loss)" hi="+1 m" label="Surface change, epoch 2 minus epoch 1" />
        </div>
        <div className="card soft">
          <label className="small">Level of detection: <b>{lod.toFixed(3)} m</b></label>
          <input type="range" min={0.02} max={0.6} step={0.005} value={lod} onChange={(e) => setLod(+e.target.value)} style={{ width: '100%', accentColor: '#1c1b19' }} />
          <p className="small muted">Default LoD = 3 × registration noise × √2 = {R2.lod_m} m. Raising it removes noise but misses shallow detachments.</p>
          <div className="serif" style={{ fontSize: 40 }}>{det}</div><div className="small muted">cells flagged as loss (shown at half resolution)</div>
          <table className="tbl" style={{ marginTop: 12 }}>
            <thead><tr><th>Event</th><th>x, z (m)</th><th>Volume (m³)</th></tr></thead>
            <tbody>{R2.events.map((e: { x: number; z: number; volume_m3: number }, k: number) => <tr key={k}><td>{k + 1}</td><td className="mono">{e.x}, {e.z}</td><td className="mono">{e.volume_m3}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </>
  )
}

function Hydro() {
  const H = S.hydro
  const [win, setWin] = useState<[number, number]>([150, 260])
  const sl = (a: number[]) => a.slice(win[0], win[1])
  return (
    <>
      <DemoHead title={`River level forecast, ${H.horizon_days} days ahead`} text="Three years of synthetic monsoon rainfall drive a conceptual catchment that also has unobserved upstream releases and noise. A lagged regression uses recent levels and forecast rain (with 30% error) and is trained on years 1-2. It is tested on year 3 against a persistence baseline (tomorrow = today). An LSTM would replace the regression on real IMD / India-WRIS data." />
      <div className="grid g4" style={{ marginBottom: 16 }}>
        {[['Model RMSE', H.metrics.rmse_model + ' m'], ['Persistence RMSE', H.metrics.rmse_persistence + ' m'], ['Model NSE', H.metrics.nse_model], ['Persistence NSE', H.metrics.nse_persistence]].map(([l, v]) => (
          <div className="card stat" key={l as string}><div className="n" style={{ fontSize: 34 }}>{v}</div><div className="d">{l} · test year (synthetic)</div></div>
        ))}
      </div>
      <div className="card">
        <div className="row between wrap">
          <div className="legend"><span><i style={{ background: '#1c1b19' }} />Observed</span><span><i style={{ background: '#b4492f' }} />Model forecast</span><span><i style={{ background: '#b8b2a6' }} />Persistence</span></div>
          <Seg value={`${win[0]}`} onChange={(v) => setWin(v === '0' ? [0, H.level.length] : [+v, +v + 110])} options={[{ v: '0', label: 'Full year' }, { v: '150', label: 'Monsoon' }, { v: '20', label: 'Dry season' }]} />
        </div>
        <LineChart height={260} yLabel="Level (m)" xFmt={(i) => `Test day ${i + win[0]}`}
          series={[{ name: 'Persistence', color: '#b8b2a6', values: sl(H.persistence), dash: '4 3' }, { name: 'Observed', color: '#1c1b19', values: sl(H.level), width: 2 }, { name: 'Forecast', color: '#b4492f', values: sl(H.forecast) }]} />
        <LineChart height={110} yLabel="Rain (mm)" xFmt={(i) => `Test day ${i + win[0]}`} series={[{ name: 'Rainfall', color: '#6b88a3', values: sl(H.rain) }]} />
      </div>
    </>
  )
}

function Dam() {
  const D = S.dam
  const [view, setView] = useState<'piezo' | 'resid'>('piezo')
  const marks = (D.flag as number[]).map((f, i) => (f ? { i, color: '#b4492f' } : null)).filter(Boolean) as { i: number; color: string }[]
  const resid = (D.piezo as number[]).map((v, i) => v - D.fit[i])
  return (
    <>
      <DemoHead title="Dam piezometer anomaly detection (HST model)" text={`Four years of a synthetic piezometer that responds to reservoir level, season and slow drift. A hydrostatic-seasonal-time (HST) regression is fitted on the first ${D.train_days} days. Readings whose residual exceeds ${D.threshold_sd} standard deviations are flagged. One spike and a 40-day seepage rise were injected.`} />
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <div className="card stat"><div className="n">{D.anomalous_days}</div><div className="d">injected anomalous days</div></div>
        <div className="card stat"><div className="n">{D.detected_true}</div><div className="d">anomalous days flagged</div></div>
        <div className="card stat"><div className="n">{D.false_alarms}</div><div className="d">false alarms on normal days</div></div>
      </div>
      <div className="card">
        <div className="row between wrap">
          <div className="legend"><span><i style={{ background: '#1c1b19' }} />Measured</span><span><i style={{ background: '#4f7d5b' }} />HST expected</span><span><i style={{ background: '#f0cfc5' }} />Flagged</span></div>
          <Seg value={view} onChange={setView} options={[{ v: 'piezo', label: 'Piezometric head' }, { v: 'resid', label: 'Residual' }]} />
        </div>
        {view === 'piezo'
          ? <LineChart height={260} yLabel="Head (m)" marks={marks} xFmt={(i) => `Day ${i * D.step_days}`} series={[{ name: 'HST expected', color: '#4f7d5b', values: D.fit }, { name: 'Measured', color: '#1c1b19', values: D.piezo }]} />
          : <LineChart height={260} yLabel="Residual (m)" marks={marks} xFmt={(i) => `Day ${i * D.step_days}`} series={[{ name: 'Residual', color: '#b4492f', values: resid }]} />}
        <LineChart height={100} yLabel="Pool (m)" xFmt={(i) => `Day ${i * D.step_days}`} series={[{ name: 'Reservoir level', color: '#6b88a3', values: D.pool }]} />
        <p className="small muted">The partial detection of the gradual rise is expected: slow drifts start inside the noise band. Real systems add trend tests (e.g. CUSUM) and engineer review.</p>
      </div>
    </>
  )
}

function Bore() {
  const B = S.boreholes as [number, number, string, number][]
  const strata = [...new Set(B.map((b) => b[2]))]
  const cols = ['#d9c7a3', '#b59a6d', '#e6d28a', '#9a8f86', '#5b5d63']
  const ids = [...new Set(B.map((b) => b[0]))]
  const [sel, setSel] = useState(1)
  const W = 46, Hpx = 16
  return (
    <>
      <DemoHead title="Borehole logs for the report generator" text="Twelve synthetic boreholes, each with five strata and SPT N values that rise with depth. A geotechnical report generator would turn data like this into bore-log figures and tables, and an ML or kriging model would interpolate between holes with uncertainty." />
      <div className="card" style={{ overflowX: 'auto' }}>
        <svg width={ids.length * (W + 14) + 60} height={13 * Hpx + 40} className="chart">
          {Array.from({ length: 13 }, (_, k) => k * 1.5).map((d) => <text key={d} x={30} y={24 + (d / 1.5) * Hpx} textAnchor="end">{d}m</text>)}
          {ids.map((id, k) => (
            <g key={id} transform={`translate(${44 + k * (W + 14)},0)`} style={{ cursor: 'pointer' }} onClick={() => setSel(id)}>
              <text x={W / 2} y={12} textAnchor="middle" style={{ fill: id === sel ? '#1c1b19' : undefined, fontWeight: id === sel ? 600 : 400 }}>BH-{String(id).padStart(2, '0')}</text>
              {B.filter((b) => b[0] === id).map((b, j) => (
                <rect key={j} x={0} y={20 + (b[1] / 1.5 - 1) * Hpx} width={W} height={Hpx} fill={cols[strata.indexOf(b[2])]} stroke={id === sel ? '#1c1b19' : '#fff'} strokeWidth={id === sel ? 1.2 : 0.6} />
              ))}
            </g>
          ))}
        </svg>
        <div className="legend" style={{ marginTop: 8 }}>{strata.map((s, k) => <span key={s}><i style={{ background: cols[k] }} />{s}</span>)}</div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <b>BH-{String(sel).padStart(2, '0')}: SPT N with depth</b>
        <BarChart height={220} max={100} fmt={(v) => v.toFixed(0)} groups={[{ name: 'SPT N', color: '#b7862c' }]} data={B.filter((b) => b[0] === sel).map((b) => ({ label: `${b[1]} m`, values: [b[3]] }))} />
        <p className="small muted" style={{ margin: 0 }}>N = 100 marks refusal. Synthetic values must never be used for design.</p>
      </div>
    </>
  )
}

function Sat() {
  const sites = R.sites.filter((s) => ['bhatsa', 'mpew', 'malshej', 'atal', 'tindharia', 'dhamani'].includes(s.id))
  const [id, setId] = useState('bhatsa')
  const s = sites.find((x) => x.id === id)!
  return (
    <>
      <DemoHead real title="Satellite imagery vs terrain map at PFEPL project areas" text="Drag the slider to compare current satellite imagery with a terrain map around the approximate project locality. This is the starting view for imagery-based AI tasks such as landslide-scar mapping, water-spread tracking and slope change. Tiles load live from Esri World Imagery and OpenTopoMap under their terms." />
      <div className="chips" style={{ marginBottom: 12 }}>{sites.map((x) => <button key={x.id} className={`chip ${x.id === id ? 'on' : ''}`} onClick={() => setId(x.id)}>{x.name.split(' - ')[0]}</button>)}</div>
      <SwipeMap center={[s.lat, s.lng]} zoom={13} />
      <p className="small muted">Markers are approximate. For analysis use Sentinel-2 (10 m, free) or Bhoonidhi / Cartosat data through the Dataset explorer.</p>
    </>
  )
}

function Explorer() {
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('all')
  const [cat, setCat] = useState('all')
  const kinds = [...new Set(R.datasets.map((d) => d.kind || ''))]
  const cats = [...new Set(R.datasets.map((d) => d.category))].sort()
  const rows = R.datasets.filter((d) => (kind === 'all' || d.kind === kind) && (cat === 'all' || d.category === cat) && match(q, d.name, d.source_org, d.application, d.pfepl_project, d.coverage))
  const kc: Record<string, string> = { 'Public real dataset': '#4f7d5b', Synthetic: '#b7862c', 'PFEPL-owned (inventory needed)': '#6b88a3', 'Proposed - to be collected': '#b4492f' }
  return (
    <>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        {kinds.map((k) => (
          <div key={k} className={`card stat click ${kind === k ? 'topline' : ''}`} style={{ borderTop: `3px solid ${kc[k]}` }} onClick={() => setKind(kind === k ? 'all' : k)}>
            <div className="n">{R.datasets.filter((d) => d.kind === k).length}</div>
            <div className="l">{k}</div>
            <div className="d">{k === 'Public real dataset' ? 'Open or registered public sources' : k === 'Synthetic' ? 'Generated in this research' : k.startsWith('PFEPL') ? 'Exists from past work; not inspected' : 'Needs to be collected in pilots'}</div>
          </div>
        ))}
      </div>
      <div className="grid" style={{ gridTemplateColumns: '2fr 1fr', marginBottom: 12 }}>
        <SearchBox value={q} onChange={setQ} placeholder="Search datasets, sources, applications…" />
        <select className="select" value={cat} onChange={(e) => setCat(e.target.value)}><option value="all">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="small muted" style={{ marginBottom: 8 }}>{rows.length} datasets{kind !== 'all' && <> · <button className="chip" onClick={() => setKind('all')}>clear type filter</button></>}</div>
      <div className="tbl-wrap" style={{ maxHeight: 640 }}>
        <table className="tbl">
          <thead><tr><th>Dataset</th><th>Type</th><th>Source</th><th>Coverage / resolution</th><th>Format · time</th><th>Licence</th><th>PFEPL use</th><th>Ver.</th></tr></thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.name}>
                <td><span style={{ color: kc[d.kind || ''] }}>●</span> <b style={{ fontWeight: 500 }}>{d.name}</b><div className="sub">{d.url?.startsWith('http') ? <Ext href={d.url}>{d.url.replace(/^https?:\/\//, '').slice(0, 40)}</Ext> : d.url}</div></td>
                <td className="sub">{d.kind}</td>
                <td>{d.source_org}</td>
                <td>{d.coverage}<div className="sub">{d.resolution}</div></td>
                <td>{d.format}<div className="sub">{d.temporal}</div></td>
                <td className="small" style={{ maxWidth: 220 }}>{d.licence}</td>
                <td className="small">{d.application}<div className="sub">{d.pfepl_project}</div></td>
                <td>{d.verified?.startsWith('[') ? <Vf v={d.verified} /> : <span className="sub">{d.verified}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <div className="empty">No datasets match.</div>}
      </div>
    </>
  )
}

function Methods() {
  return (
    <div className="grid g2">
      {R.synthetic_methods.map((m) => (
        <div className="card" key={m.type}>
          <div className="row between"><h3>{m.type}</h3>{m.demo ? <Syn>Demo included</Syn> : <span className="small muted">Method only</span>}</div>
          <dl className="kv" style={{ gridTemplateColumns: '90px 1fr', marginTop: 10, fontSize: 13.5 }}>
            <dt>Method</dt><dd>{m.method}</dd><dt>Tools</dt><dd>{m.tools}</dd><dt>Use</dt><dd>{m.use}</dd><dt>Caution</dt><dd style={{ color: 'var(--rust)' }}>{m.caution}</dd>
          </dl>
        </div>
      ))}
    </div>
  )
}

function Compare() {
  const rows = [
    ['Purpose', 'Develop, test and pre-train pipelines; balance rare classes', 'Train final models; measure accuracy; make decisions'],
    ['Labels', 'Exact and free (known by construction)', 'Expensive; need engineers; may be incomplete'],
    ['Realism', 'Simplified; misses sensor artefacts and real geology', 'Real noise, artefacts and site variability'],
    ['Availability', 'Unlimited, instant', 'Limited by access, permissions, monsoon cloud, cost'],
    ['Confidentiality', 'No restrictions', 'Client / PFEPL data may be confidential'],
    ['Accuracy claims', 'Never valid for field performance', 'Valid if test data is independent (spatial / temporal hold-out)'],
    ['Examples here', `${R.datasets.filter((d) => d.kind === 'Synthetic').length} generated datasets in 04_Datasets/Synthetic_Data`, `${R.datasets.filter((d) => d.kind === 'Public real dataset').length} public datasets in the explorer + PFEPL archives`],
  ]
  const share = [
    { label: 'Pipeline development', values: [80, 20] }, { label: 'Model pre-training', values: [50, 50] },
    { label: 'Fine-tuning', values: [15, 85] }, { label: 'Validation & accuracy', values: [0, 100] },
  ]
  return (
    <div className="grid g2">
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Aspect</th><th>◆ Synthetic</th><th>● Real</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]}><td><b style={{ fontWeight: 500 }}>{r[0]}</b></td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="card">
        <b>Recommended data mix by stage</b>
        <p className="small muted" style={{ marginTop: 4 }}>Planning guidance from the research team, as a percentage of training or evaluation data. Not measured data.</p>
        <BarChart max={100} fmt={(v) => v.toFixed(0) + '%'} groups={[{ name: 'Synthetic', color: '#b7862c' }, { name: 'Real', color: '#4f7d5b' }]} data={share} />
        <div className="note rust" style={{ marginTop: 10 }}>Accuracy reported to clients must come only from real, independent test data.</div>
        <div style={{ height: 8, marginTop: 10, borderRadius: 4, background: `linear-gradient(90deg, ${[0, .5, 1].map((t) => ramp(['#b7862c', '#4f7d5b'], t)).join(',')})` }} />
      </div>
    </div>
  )
}
