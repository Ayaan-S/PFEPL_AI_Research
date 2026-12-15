import { useState } from 'react'
import { Nav } from '../App'
import { R, serviceColor } from '../data'
import { PageHead, Seg, Ext, Icon } from '../components/ui'
import { SiteMap, BASEMAPS } from '../components/viz'

export default function Services({ go, sub }: Nav) {
  const [svc, setSvc] = useState<string>(sub && R.services.some((s) => s.id === sub) ? sub : 'all')
  const [sel, setSel] = useState<string | null>(null)
  const [base, setBase] = useState('topo')
  const sites = R.sites.filter((s) => svc === 'all' || s.service === svc)
  const site = R.sites.find((s) => s.id === sel)
  const services = svc === 'all' ? R.services : R.services.filter((s) => s.id === svc)
  return (
    <>
      <PageHead eyebrow="PFEPL" title="Company services"
        lede="The three service lines and 14 projects on PFEPL's website, the data each one already produces, and where AI fits. Click a project on the map or in the list."
        right={<Seg value={svc} onChange={(v) => { setSvc(v); setSel(null) }} options={[{ v: 'all', label: 'All' }, ...R.services.map((s) => ({ v: s.id, label: s.short }))]} />} />

      <div className="grid g3">
        {services.map((s) => (
          <div key={s.id} className="card" style={{ borderTop: `3px solid ${serviceColor[s.id]}` }}>
            <h3>{s.name}</h3>
            <ul style={{ paddingLeft: 18, margin: '8px 0', fontSize: 14 }}>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
            <div className="eyebrow" style={{ marginTop: 12 }}>Data already produced</div>
            <div className="chips">{s.data.map((d) => <span className="chip" key={d}>{d}</span>)}</div>
            <div className="ask" style={{ marginTop: 12 }}><b>AI focus: </b>{s.ai_focus}</div>
            <div className="small" style={{ marginTop: 10 }}><Ext href={s.url}>Official service page</Ext></div>
          </div>
        ))}
      </div>

      <h2 className="sec">Project locations</h2>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
        <div>
          <SiteMap sites={sites} selected={sel} onSelect={setSel} base={base} />
          <div className="row between wrap" style={{ marginTop: 10 }}>
            <div className="legend">{R.services.map((s) => <span key={s.id}><i style={{ background: serviceColor[s.id] }} />{s.short}</span>)}</div>
            <select className="select" style={{ width: 'auto', padding: '6px 10px' }} value={base} onChange={(e) => setBase(e.target.value)}>
              {Object.entries(BASEMAPS).map(([k, b]) => <option key={k} value={k}>{b.label}</option>)}
            </select>
          </div>
          <p className="small muted">Markers are approximate locality positions for orientation only; they are not surveyed site coordinates.</p>
        </div>
        <div className="card" style={{ maxHeight: 520, overflowY: 'auto', padding: 0 }}>
          {site ? (
            <div style={{ padding: 20 }}>
              <button className="chip" onClick={() => setSel(null)}><Icon n="arrowL" size={13} /> All projects</button>
              <h3 style={{ marginTop: 14 }}>{site.name}</h3>
              <dl className="kv" style={{ gridTemplateColumns: '90px 1fr' }}>
                <dt>Client</dt><dd>{site.client}</dd>
                <dt>Location</dt><dd>{site.location}</dd>
                <dt>Service</dt><dd>{R.services.find((s) => s.id === site.service)?.name}</dd>
                <dt>Scope</dt><dd>{site.scope}</dd>
                <dt>Source</dt><dd><Ext href={site.url}>Project page</Ext></dd>
              </dl>
              <div className="eyebrow" style={{ marginTop: 16 }}>AI research areas for this project</div>
              <div className="chips">
                {R.areas.filter((a) => a.linked_projects.includes(site.id)).map((a) => (
                  <button key={a.id} className="chip" onClick={() => go('projects', a.id)}>{a.name} <Icon n="arrowR" size={12} /></button>
                ))}
              </div>
            </div>
          ) : (
            <table className="tbl">
              <thead><tr><th>Project</th><th>Client</th></tr></thead>
              <tbody>
                {sites.map((s) => (
                  <tr key={s.id} className="clickable" onClick={() => setSel(s.id)}>
                    <td><span style={{ color: serviceColor[s.service] }}>●</span> {s.name}<div className="sub">{s.location}</div></td>
                    <td className="sub">{s.client}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <h2 className="sec">Stated capabilities vs gaps</h2>
      <div className="grid g2">
        <div className="card">
          <h3>Stated on the website</h3>
          <div className="chips" style={{ marginTop: 8 }}>{R.company.capabilities_stated.map((c) => <span className="chip" key={c}>{c}</span>)}</div>
        </div>
        <div className="card">
          <h3>Not stated on the website (confirm internally)</h3>
          <div className="chips" style={{ marginTop: 8 }}>{R.company.not_stated.map((c) => <span className="chip" key={c}>{c}</span>)}</div>
          <p className="small muted" style={{ marginBottom: 0 }}>LiDAR processing and river-linking are included in this research because the brief asks for them; the public site does not list them.</p>
        </div>
      </div>
    </>
  )
}
