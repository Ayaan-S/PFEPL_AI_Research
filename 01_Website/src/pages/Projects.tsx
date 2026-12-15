import { useState } from 'react'
import { Nav } from '../App'
import { R, LEVELS, levelColor } from '../data'
import { PageHead, Lv, Sev, Icon, Ext } from '../components/ui'
import { Pipeline } from '../components/diagram'
import { toolsForArea } from '../components/projectuse'

export default function Projects({ go, sub, reviewed, toggleReviewed }: Nav) {
  const idx0 = Math.max(0, R.areas.findIndex((a) => a.id === sub))
  const [i, setI] = useState(idx0)
  const a = R.areas[i]
  const highs = (k: number) => R.areas[k].hurdles.filter((h) => h.sev === 'High').length
  const sites = R.sites.filter((s) => a.linked_projects.includes(s.id))
  const papers = R.papers.filter((p) => matchModule(a.id, p.pfepl_module)).slice(0, 6)
  const done = reviewed.includes('a:' + a.id)
  const select = (k: number) => { setI(k); history.replaceState(null, '', `#/projects/${R.areas[k].id}`) }
  return (
    <>
      <PageHead eyebrow="PFEPL" title="Project research"
        lede="For each kind of PFEPL work: how it is done today, how AI would change it, what data it needs, what can be done at each level, and the hurdles to expect. Click an area." />

      <div className="card" style={{ padding: '18px 22px' }}>
        <div className="stages">
          {R.areas.map((x, k) => (
            <button key={x.id} className={`stage ${k === i ? 'on' : ''}`} onClick={() => select(k)}>
              {reviewed.includes('a:' + x.id) && <span className="done">✓</span>}
              <span className="dot">{k}</span>
              <span className="nm">{SHORT[x.id] ?? x.name}</span>
              <span className="sub">{highs(k)} high</span>
            </button>
          ))}
        </div>
      </div>

      <div className="row between wrap" style={{ margin: '26px 0 6px' }}>
        <div>
          <div className="eyebrow">Area {i} · {a.source === 'website' ? 'From PFEPL website' : a.source === 'brief' ? 'From research brief' : 'Cross-cutting'}</div>
          <h2 className="serif" style={{ fontSize: 38, margin: '2px 0 0' }}>{a.name}</h2>
        </div>
        <div className="row wrap">
          <Lv l={a.difficulty} /> <span className="badge sev-Medium" style={{ background: '#fff', color: 'var(--ink-2)', borderColor: 'var(--line)' }}>Priority: {a.priority}</span>
          <button className={`reviewed-btn ${done ? 'on' : ''}`} onClick={() => toggleReviewed('a:' + a.id)}><Icon n="check" size={14} /> {done ? 'Reviewed' : 'Mark as reviewed'}</button>
        </div>
      </div>
      <p className="muted" style={{ marginTop: 6 }}>{a.site_note}</p>
      {sites.length > 0 && (
        <div className="chips" style={{ marginBottom: 8 }}>
          <span className="small muted" style={{ alignSelf: 'center' }}>Linked PFEPL projects:</span>
          {sites.map((s) => <button key={s.id} className="chip" onClick={() => go('services')}>{s.name}</button>)}
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }} key={'pl' + a.id}>
        <div className="eyebrow">Data-to-decision pipeline</div>
        <Pipeline steps={[
          { title: 'Capture', text: a.data_real[0] },
          { title: 'Process', text: a.ai[0] },
          { title: 'Model', text: a.tech.slice(0, 3).join(', ') },
          { title: 'Review', text: 'Engineer checks flagged results and signs off' },
          { title: 'Output', text: a.outputs[0] },
        ]} />
      </div>

      <div className="card" style={{ marginTop: 16 }} key={'tl' + a.id}>
        <div className="eyebrow">Tools that map to this work ({toolsForArea(a.id).length})</div>
        <p className="small muted" style={{ margin: '4px 0 10px' }}>Click a tool to see how it would be used across PFEPL's projects.</p>
        <div className="chips">{toolsForArea(a.id).map((t) => <button className="chip" key={t.name} onClick={() => go('tools', t.name)}>{t.name}</button>)}</div>
      </div>

      <div className="grid g2" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="eyebrow">Existing workflow</div>
          <ol className="steps" style={{ marginTop: 12 }}>{a.existing.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
        <div className="card" style={{ borderColor: '#d9d3c7' }}>
          <div className="eyebrow">Proposed AI workflow</div>
          <ol className="steps ai" style={{ marginTop: 12 }}>{a.ai.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
      </div>

      <h2 className="sec">What can be done at each level</h2>
      <div className="grid g3">
        {LEVELS.map((l) => (
          <div className="lvl-col" key={l} style={{ borderTop: `3px solid ${levelColor[l]}`, background: l === a.difficulty ? '#faf9f6' : '#fff' }}>
            <div className="h"><b>{l}</b>{l === a.difficulty && <span className="small muted">overall level</span>}</div>
            <div style={{ fontSize: 14 }}>{a.levels[l]}</div>
          </div>
        ))}
      </div>

      <h2 className="sec">Technologies, data and outputs</h2>
      <div className="grid g4">
        <div className="card"><div className="eyebrow">Recommended tools</div><div className="chips" style={{ marginTop: 8 }}>{a.tech.map((t) => <button className="chip" key={t} onClick={() => go('tools', t.split(' ')[0])}>{t}</button>)}</div></div>
        <div className="card"><div className="eyebrow">Real data needed</div><ul style={{ paddingLeft: 18, margin: '8px 0 0', fontSize: 14 }}>{a.data_real.map((t) => <li key={t}>{t}</li>)}</ul></div>
        <div className="card"><div className="eyebrow">Synthetic data options</div><ul style={{ paddingLeft: 18, margin: '8px 0 0', fontSize: 14 }}>{a.data_syn.map((t) => <li key={t}>{t}</li>)}</ul></div>
        <div className="card"><div className="eyebrow">Expected outputs</div><ul style={{ paddingLeft: 18, margin: '8px 0 0', fontSize: 14 }}>{a.outputs.map((t) => <li key={t}>{t}</li>)}</ul></div>
      </div>
      <div className="grid g2" style={{ marginTop: 16 }}>
        <div className="ask"><b>Accuracy validation: </b>{a.validation}</div>
        <div className="ask"><b>Business value: </b>{a.value}</div>
      </div>

      <h2 className="sec">Likely hurdles</h2>
      {a.hurdles.map((h) => (
        <div className="flow" key={h.hurdle}>
          <div className="cell"><div className="k">Step</div><b>{h.step}</b><div className="muted small">{h.detail}</div></div>
          <div className="arrow"><Icon n="arrowR" size={22} /></div>
          <div className={`cell hurdle ${h.sev}`}><div className="k">Hurdle <Sev s={h.sev} /></div>{h.hurdle}</div>
          <div className="arrow"><Icon n="arrowR" size={22} /></div>
          <div className="cell resp"><div className="k">Our response</div>{h.response}</div>
        </div>
      ))}

      {papers.length > 0 && (
        <>
          <h2 className="sec">Supporting research</h2>
          <div className="tbl-wrap">
            <table className="tbl">
              <tbody>
                {papers.map((p) => (
                  <tr key={p.id}><td className="mono">{p.id}</td><td>{p.title}<div className="sub">{p.authors} · {p.year} · {p.venue}</div></td><td className="small">{p.key_result}</td><td><Ext href={p.doi_url}>DOI</Ext></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="row" style={{ justifyContent: 'center', gap: 10, marginTop: 22 }}>
        <button className="chip" disabled={i === 0} onClick={() => select(i - 1)}><Icon n="arrowL" size={13} /> Previous area</button>
        <button className="chip" disabled={i === R.areas.length - 1} onClick={() => select(i + 1)}>Next area <Icon n="arrowR" size={13} /></button>
      </div>
    </>
  )
}

const MOD: Record<string, string[]> = {
  lidar: ['LiDAR'], river: ['Flood'], dam: ['Dam', 'Digital Twin'], rockfall: ['Rockfall'], landslide: ['Landslide'],
  railway: ['Roads'], highway: ['Roads', 'Landslide'], drone: ['Foundation', 'LiDAR'], gis: ['Foundation'],
  geotech: ['Geotechnical'], construction: ['Dam', 'Digital Twin'], water: ['Flood', 'Physics'], documents: ['LLM'],
}
const matchModule = (area: string, mod: string) => (MOD[area] || []).some((m) => mod.includes(m))

const SHORT: Record<string, string> = {
  lidar: 'LiDAR', river: 'River linking', dam: 'Dams', rockfall: 'Rockfall', landslide: 'Landslide', railway: 'Railway',
  highway: 'Highway', drone: 'Drone survey', gis: 'GIS', geotech: 'Geotech', construction: 'Construction', water: 'Water', documents: 'Documents',
}
