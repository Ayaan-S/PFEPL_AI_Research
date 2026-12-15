import { useState } from 'react'
import { Nav } from '../App'
import { R } from '../data'
import { PageHead, Lv, Ext } from '../components/ui'
import { BarChart } from '../components/charts'
import { Radar } from '../components/diagram'
import { ProjectUse } from '../components/projectuse'

// Research team's qualitative assessment (1 = low, 5 = high). Not measured data.
const SCORES: Record<string, number[]> = {
  ml: [2, 3, 1, 5, 5], dl: [4, 5, 3, 4, 4], cv: [3, 4, 2, 4, 5], geo: [3, 3, 2, 5, 5],
  llm: [2, 2, 2, 5, 4], genvid: [1, 1, 2, 1, 3], twin: [5, 4, 4, 4, 3], sim: [4, 3, 5, 3, 5],
}
const DIMS = [
  { name: 'Implementation complexity', color: '#b4492f' },
  { name: 'Data requirement', color: '#b7862c' },
  { name: 'Cost (licences + hardware)', color: '#6b88a3' },
  { name: 'Product potential for PFEPL', color: '#4f7d5b' },
  { name: 'Technology maturity', color: '#1c1b19' },
]
const TOOLCAT: Record<string, string[]> = {
  ml: ['ML framework'], dl: ['ML framework', 'Foundation model'], cv: ['Computer vision', 'Foundation model'],
  geo: ['GIS & Remote Sensing', 'Point cloud & LiDAR', 'Photogrammetry', 'Web visualisation'], llm: ['LLM & GenAI', 'Document AI/OCR'],
  genvid: ['AI video & image', 'Synthetic data/3D'], twin: ['Digital twin', 'Web visualisation'], sim: ['Engineering simulation'],
}

export default function Technologies({ go, sub }: Nav) {
  const [id, setId] = useState(R.tech.some((t) => t.id === sub) ? sub! : R.tech[0].id)
  const [dims, setDims] = useState([0, 1, 3])
  const [cmp, setCmp] = useState<string[]>([])
  const t = R.tech.find((x) => x.id === id)!
  const tools = R.tools.filter((x) => TOOLCAT[id].includes(x.category))
  return (
    <>
      <PageHead eyebrow="AI research" title="AI technologies"
        lede="Eight technology categories, explained for engineers: what each does, how it works, where it fits in PFEPL work, and its limits." />

      <div className="chips" style={{ marginBottom: 18 }}>
        {R.tech.map((x) => <button key={x.id} className={`chip ${x.id === id ? 'on' : ''}`} onClick={() => { setId(x.id); history.replaceState(null, '', `#/tech/${x.id}`) }}>{x.name}</button>)}
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)' }} key={id}>
        <div className="card">
          <div className="row between"><h2 className="serif" style={{ fontSize: 34, margin: 0 }}>{t.name}</h2><Lv l={t.level} /></div>
          <p>{t.what}</p>
          <div className="eyebrow" style={{ marginTop: 16 }}>How it works</div>
          <p style={{ marginTop: 4 }}>{t.how}</p>
          <div className="eyebrow" style={{ marginTop: 16 }}>PFEPL applications</div>
          <div className="chips" style={{ marginTop: 6 }}>{t.apps.map((a) => <span className="chip" key={a}>{a}</span>)}</div>
          {t.id === 'genvid' && (
            <div className="note rust" style={{ marginTop: 16 }}>
              AI video and image tools (Higgsfield, Runway, Kling, Veo, Midjourney, Firefly and others) make <b>illustrative visuals</b> for proposals and marketing.
              They do not model physics. They must never be presented as rockfall, landslide, flood or structural simulations. Engineering analysis stays in tools such as RocFall, PLAXIS or HEC-RAS.
            </div>
          )}
        </div>
        <div className="card soft">
          <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
            <dt>Input</dt><dd>{t.input}</dd>
            <dt>Output</dt><dd>{t.output}</dd>
            <dt>Data</dt><dd>{t.data}</dd>
            <dt>Cost</dt><dd>{t.cost}</dd>
            <dt>Hardware</dt><dd>{t.hardware}</dd>
            <dt>Limitations</dt><dd>{t.limits}</dd>
            <dt>Product potential</dt><dd>{t.product}</dd>
          </dl>
        </div>
      </div>

      <h2 className="sec">Where PFEPL can use {t.name.split(',')[0]} in its projects</h2>
      <div className="card" key={'use' + id}>
        <p className="small muted" style={{ marginTop: 0 }}>Project areas linked to this technology, strongest first, with the PFEPL projects each applies to ({new Set(t.uses.map((u) => u.project_id)).size} of {R.sites.length}). These are proposed uses from the research team, not completed PFEPL work.</p>
        <ProjectUse uses={t.uses} go={go} showLevel />
      </div>

      <h2 className="sec">Tools in this category ({tools.length})</h2>
      <div className="grid g3">
        {tools.slice(0, 9).map((x) => (
          <div className="card" key={x.name}>
            <div className="row between"><h3>{x.name}</h3><Lv l={x.difficulty} /></div>
            <div className="small muted">{x.developer} · {x.licence_type}</div>
            <p className="small" style={{ margin: '8px 0' }}>{x.function}</p>
            <Ext href={x.url}>Official site</Ext>
          </div>
        ))}
      </div>
      {tools.length > 9 && <button className="chip" style={{ marginTop: 12 }} onClick={() => go('tools')}>See all tools</button>}

      <h2 className="sec">Compare technologies on a radar</h2>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>Select up to four technologies. Axes: complexity, data need, cost, product potential, maturity (1-5, research-team assessment, not measured data).</p>
        <div className="chips" style={{ marginBottom: 14 }}>
          {R.tech.map((x) => <button key={x.id} className={`chip ${[id, ...cmp].includes(x.id) ? 'on' : ''}`} onClick={() => x.id !== id && setCmp(cmp.includes(x.id) ? cmp.filter((c) => c !== x.id) : [...cmp, x.id].slice(-3))}>{x.name.split(',')[0]}</button>)}
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 30, flexWrap: 'wrap' }} key={[id, ...cmp].join()}>
          <Radar size={420} axes={DIMS.map((d) => d.name.split(' ')[0].replace('Product', 'Product potential'))} series={[id, ...cmp].map((tid, k) => ({ name: R.tech.find((x) => x.id === tid)!.name, color: ['#b4492f', '#6b88a3', '#4f7d5b', '#b7862c'][k], values: SCORES[tid] }))} />
          <div className="legend" style={{ flexDirection: 'column', gap: 8 }}>{[id, ...cmp].map((tid, k) => <span key={tid}><i style={{ background: ['#b4492f', '#6b88a3', '#4f7d5b', '#b7862c'][k] }} />{R.tech.find((x) => x.id === tid)!.name}</span>)}</div>
        </div>
      </div>

      <h2 className="sec">Technology comparison</h2>
      <div className="card">
        <div className="row between wrap" style={{ marginBottom: 10 }}>
          <div className="chips">
            {DIMS.map((d, k) => (
              <button key={d.name} className={`chip ${dims.includes(k) ? 'on' : ''}`} onClick={() => setDims(dims.includes(k) ? dims.filter((x) => x !== k) : [...dims, k].sort())}>{d.name}</button>
            ))}
          </div>
          <span className="small muted">Qualitative assessment by the research team, 1-5. Not measured data.</span>
        </div>
        {dims.length ? (
          <BarChart max={5} fmt={(v) => v.toFixed(0)} groups={dims.map((k) => DIMS[k])}
            data={R.tech.map((x) => ({ label: x.name.split(/[ ,&]/)[0] === 'AI' ? 'AI video' : x.name.split(' ')[0] === 'Engineering' ? 'Simulation' : x.name.split(',')[0].replace('Large ', ''), values: dims.map((k) => SCORES[x.id][k]) }))} />
        ) : <div className="empty">Pick at least one dimension.</div>}
      </div>
    </>
  )
}
