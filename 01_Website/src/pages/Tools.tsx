import { useState } from 'react'
import { Nav } from '../App'
import { R, LEVELS } from '../data'
import { ProjectUse } from '../components/projectuse'
import { PageHead, Lv, Ext, Vf, SearchBox, match, Expand } from '../components/ui'

export default function Tools({ sub, go }: Nav) {
  const [q, setQ] = useState(sub || '')
  const [cat, setCat] = useState('all')
  const [lic, setLic] = useState('all')
  const [lv, setLv] = useState('all')
  const [pa, setPa] = useState('all')
  const cats = [...new Set(R.tools.map((t) => t.category))].sort()
  const lic3 = (t: string) => (/open source/i.test(t) ? 'Open source' : /free/i.test(t) && !/freemium/i.test(t) ? 'Free' : /freemium/i.test(t) ? 'Freemium' : 'Paid')
  const rows = R.tools.filter((t) => (cat === 'all' || t.category === cat) && (lic === 'all' || lic3(t.licence_type) === lic) && (lv === 'all' || t.difficulty === lv) && match(q, t.name, t.function, t.pfepl_project, t.developer, t.category))
  return (
    <>
      <PageHead eyebrow="Data & tools" title="Tools & software"
        lede={`${R.tools.length} AI, GIS, simulation and visualisation tools with licence type, pricing as published, hardware, difficulty and a recommendation for PFEPL. Prices change often: always check the vendor page.`} />
      <div className="grid" style={{ gridTemplateColumns: '2fr 1.3fr 1fr 1fr 1.4fr', marginBottom: 12 }}>
        <SearchBox value={q} onChange={setQ} placeholder="Search tools, e.g. LiDAR, YOLO, Higgsfield…" />
        <select className="select" value={cat} onChange={(e) => setCat(e.target.value)}><option value="all">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="select" value={lic} onChange={(e) => setLic(e.target.value)}>{['all', 'Open source', 'Free', 'Freemium', 'Paid'].map((c) => <option key={c} value={c}>{c === 'all' ? 'Any licence' : c}</option>)}</select>
        <select className="select" value={lv} onChange={(e) => setLv(e.target.value)}><option value="all">Any difficulty</option>{LEVELS.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="select" value={pa} onChange={(e) => setPa(e.target.value)}><option value="all">Any project area</option>{R.areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
      </div>
      <div className="small muted" style={{ marginBottom: 10 }}>{rows.length} of {R.tools.length} tools</div>
      <div style={{ display: 'grid', gap: 10 }}>
        {rows.map((t) => (
          <Expand key={t.name} head={
            <div className="row between wrap">
              <div><h3 style={{ margin: 0 }}>{t.name} <span className="small muted" style={{ fontWeight: 400 }}>· {t.developer}</span></h3><div className="small muted">{t.function}</div></div>
              <div className="row" style={{ gap: 8 }}><span className="chip">{t.category}</span><span className="chip">{t.licence_type}</span><Lv l={t.difficulty} /><Vf v={t.verified} /></div>
            </div>}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Where PFEPL could use it · {new Set(t.uses.map((u) => u.project_id)).size} projects</div>
            <ProjectUse uses={t.uses} go={go} />
            <div className="grid g2" style={{ marginTop: 14 }}>
              <dl className="kv"><dt>Used for</dt><dd>{t.pfepl_project}</dd><dt>Input</dt><dd>{t.input}</dd><dt>Output</dt><dd>{t.output}</dd><dt>Hardware</dt><dd>{t.hardware}</dd><dt>API</dt><dd>{t.api}</dd></dl>
              <dl className="kv"><dt>Pricing</dt><dd>{t.pricing}{t.pricing_url && <> · <Ext href={t.pricing_url}>pricing page</Ext></>}</dd><dt>Limitations</dt><dd>{t.limitations}</dd><dt>Recommendation</dt><dd><b>{t.recommendation}</b></dd><dt>Official site</dt><dd><Ext href={t.url} /></dd></dl>
            </div>
          </Expand>
        ))}
        {!rows.length && <div className="card empty">No tools match these filters.</div>}
      </div>
    </>
  )
}
