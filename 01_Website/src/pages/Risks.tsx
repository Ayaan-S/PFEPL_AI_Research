import { useState } from 'react'
import { R } from '../data'
import { PageHead, Sev, Seg, SearchBox, match } from '../components/ui'

export default function Risks() {
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const cats = [...new Set(R.risks.map((r) => r.category))]
  const rows = R.risks.filter((r) => (cat === 'all' || r.category === cat) && match(q, r.desc, r.mitigation, r.category))
  const lv = ['Low', 'Medium', 'High']
  return (
    <>
      <PageHead eyebrow="Plan" title="Risks & limitations"
        lede="What could stop AI from delivering at PFEPL, how to reduce each risk and how to validate. The impact × probability grid is the research team's qualitative judgement." />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.6fr)' }}>
        <div className="card">
          <div className="eyebrow">Risk grid (click a cell to filter)</div>
          <div style={{ display: 'grid', gridTemplateColumns: '50px repeat(3,1fr)', gap: 6, marginTop: 12, alignItems: 'stretch' }}>
            {[...lv].reverse().map((imp) => (
              <>
                <div key={imp} className="small muted" style={{ alignSelf: 'center' }}>{imp}</div>
                {lv.map((pr) => {
                  const n = R.risks.filter((r) => r.impact === imp && r.prob === pr).length
                  const s = lv.indexOf(imp) + lv.indexOf(pr)
                  return <div key={pr} style={{ background: ['#eef5f0', '#f3f1e2', '#fcf6e8', '#f8e3d9', '#f0cfc5'][s], borderRadius: 10, minHeight: 64, display: 'grid', placeItems: 'center', fontFamily: 'var(--serif)', fontSize: 28 }}>{n || ''}</div>
                })}
              </>
            ))}
            <div />{lv.map((p) => <div key={p} className="small muted" style={{ textAlign: 'center' }}>{p}</div>)}
          </div>
          <div className="small muted" style={{ textAlign: 'center', marginTop: 6 }}>Rows: impact · Columns: probability</div>
        </div>
        <div className="card">
          <div className="eyebrow">Risks by category</div>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {cats.map((c) => {
              const n = R.risks.filter((r) => r.category === c).length
              return (
                <div key={c} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 24px', gap: 10, alignItems: 'center', fontSize: 13, cursor: 'pointer' }} onClick={() => setCat(cat === c ? 'all' : c)}>
                  <span style={{ fontWeight: cat === c ? 600 : 400 }}>{c}</span>
                  <div className="bar-bg"><i style={{ width: `${(n / 6) * 100}%`, background: cat === c ? '#b4492f' : '#1c1b19' }} /></div><span className="mono">{n}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="row wrap" style={{ margin: '22px 0 10px' }}>
        <div style={{ flex: '1 1 300px' }}><SearchBox value={q} onChange={setQ} placeholder="Search risks…" /></div>
        <Seg value={cat} onChange={setCat} options={[{ v: 'all', label: 'All' }, ...cats.slice(0, 4).map((c) => ({ v: c, label: c }))]} />
      </div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>ID</th><th>Category</th><th>Risk</th><th>Impact</th><th>Probability</th><th>Mitigation</th><th>Validation</th><th>Owner</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.id}><td className="mono">{r.id}</td><td>{r.category}</td><td style={{ minWidth: 240 }}>{r.desc}</td><td><Sev s={r.impact} /></td><td><Sev s={r.prob} /></td><td style={{ minWidth: 240 }}>{r.mitigation}</td><td className="small">{r.validation}</td><td className="small">{r.team}</td></tr>)}
          </tbody>
        </table>
        {!rows.length && <div className="empty">No risks match.</div>}
      </div>
      <h2 className="sec">Model validation principles</h2>
      <div className="grid g3">
        {[['Independent test data', 'Spatial or temporal hold-out, never random splits for geospatial or time-series data.'], ['Baselines first', 'Compare against a simple baseline (persistence, existing method, expert) before claiming improvement.'], ['Engineer sign-off', 'AI output is decision support. A qualified engineer reviews and signs every design or safety conclusion.']].map(([t, d]) => (
          <div className="card" key={t}><h3>{t}</h3><p className="muted" style={{ margin: '6px 0 0' }}>{d}</p></div>
        ))}
      </div>
    </>
  )
}
