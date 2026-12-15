import { useState } from 'react'
import { R } from '../data'
import { PageHead, Seg, Ext, Vf, SearchBox, match } from '../components/ui'
import { BarChart } from '../components/charts'

export default function References({ sub }: { sub?: string }) {
  const [tab, setTab] = useState<'papers' | 'cases'>('papers')
  const [q, setQ] = useState(sub || '')
  const [mod, setMod] = useState('all')
  const [vf, setVf] = useState('all')
  const items = tab === 'papers' ? R.papers : R.cases
  const modOf = (x: { pfepl_module?: string; category?: string }) => (x.pfepl_module || x.category) as string
  const mods = [...new Set(items.map(modOf))].sort()
  const flag = (v: string) => (v.includes('[V]') ? 'V' : v.includes('[P]') ? 'P' : 'K')
  const papers = R.papers.filter((p) => (mod === 'all' || p.pfepl_module === mod) && (vf === 'all' || flag(p.verified) === vf) && match(q, p.title, p.authors, p.venue, p.key_result, p.algorithm, p.study_location))
  const cases = R.cases.filter((c) => (mod === 'all' || c.category === mod) && (vf === 'all' || flag(c.verified) === vf) && match(q, c.project, c.organisation, c.ai_tech, c.country, c.problem))
  const countBy = (arr: { verified: string }[]) => ['V', 'P', 'K'].map((f) => arr.filter((a) => flag(a.verified) === f).length)
  const pc = countBy(R.papers), cc = countBy(R.cases)
  const byYear = Object.entries(R.papers.reduce<Record<string, number>>((a, p) => { const y = String(p.year); a[y] = (a[y] || 0) + 1; return a }, {})).sort()
  return (
    <>
      <PageHead eyebrow="Plan" title="Research & references"
        lede="Peer-reviewed papers and documented case studies. Titles, authors, years and DOIs were checked against Crossref, arXiv or the publisher. Results are as published: they are not PFEPL results or targets."
        right={<Seg value={tab} onChange={(t) => { setTab(t); setMod('all'); setVf('all') }} options={[{ v: 'papers', label: `Papers (${R.papers.length})` }, { v: 'cases', label: `Case studies (${R.cases.length})` }]} />} />

      <div className="grid g3" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="eyebrow">Verification status</div>
          {[['Papers', pc], ['Case studies', cc]].map(([l, c]) => (
            <div key={l as string} style={{ marginTop: 10 }}>
              <div className="row between small"><span>{l as string}</span><span className="mono">{(c as number[]).join(' / ')}</span></div>
              <div style={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 4 }}>
                {(c as number[]).map((n, k) => <i key={k} style={{ width: `${(n / (c as number[]).reduce((a, b) => a + b, 0)) * 100}%`, background: ['#4f7d5b', '#b7862c', '#b4492f'][k] }} />)}
              </div>
            </div>
          ))}
          <div className="legend" style={{ marginTop: 10 }}><span><i style={{ background: '#4f7d5b' }} />[V] verified</span><span><i style={{ background: '#b7862c' }} />[P] partial</span><span><i style={{ background: '#b4492f' }} />[K] to check</span></div>
        </div>
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="eyebrow">Papers by publication year</div>
          <BarChart height={150} fmt={(v) => v.toFixed(0)} groups={[{ name: 'Papers', color: '#1c1b19' }]} data={byYear.map(([y, n]) => ({ label: y, values: [n] }))} />
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '2fr 1.2fr 1fr', marginBottom: 12 }}>
        <SearchBox value={q} onChange={setQ} placeholder={tab === 'papers' ? 'Search title, author, algorithm, location…' : 'Search project, organisation, technology…'} />
        <select className="select" value={mod} onChange={(e) => setMod(e.target.value)}><option value="all">All modules</option>{mods.map((m) => <option key={m}>{m}</option>)}</select>
        <select className="select" value={vf} onChange={(e) => setVf(e.target.value)}><option value="all">Any status</option><option value="V">[V] Verified</option><option value="P">[P] Partial</option><option value="K">[K] To check</option></select>
      </div>
      <div className="small muted" style={{ marginBottom: 8 }}>{tab === 'papers' ? papers.length : cases.length} shown</div>

      <div className="tbl-wrap" style={{ maxHeight: 720 }}>
        {tab === 'papers' ? (
          <table className="tbl">
            <thead><tr><th>ID</th><th>Paper</th><th>Method & data</th><th>Key quantitative result (as published)</th><th>Module</th><th>Link</th><th>Ver.</th></tr></thead>
            <tbody>{papers.map((p) => (
              <tr key={p.id}><td className="mono">{p.id}</td>
                <td style={{ minWidth: 280 }}><b style={{ fontWeight: 500 }}>{p.title}</b><div className="sub">{p.authors} · {p.year} · {p.venue}</div></td>
                <td className="small" style={{ minWidth: 220 }}>{p.algorithm}<div className="sub">{p.study_location}</div></td>
                <td className="small" style={{ minWidth: 220 }}>{p.key_result}</td><td className="small">{p.pfepl_module}</td>
                <td className="small"><Ext href={p.doi_url}>DOI</Ext>{p.alt_url && <><br /><Ext href={p.alt_url}>alt</Ext></>}</td><td><Vf v={p.verified} /></td></tr>
            ))}</tbody>
          </table>
        ) : (
          <table className="tbl">
            <thead><tr><th>ID</th><th>Project</th><th>AI technology</th><th>Key result (as stated)</th><th>Relevance to PFEPL</th><th>Source</th><th>Ver.</th></tr></thead>
            <tbody>{cases.map((c) => (
              <tr key={c.id}><td className="mono">{c.id}</td>
                <td style={{ minWidth: 260 }}><b style={{ fontWeight: 500 }}>{c.project}</b><div className="sub">{c.organisation} · {c.country} · {c.category}</div></td>
                <td className="small" style={{ minWidth: 200 }}>{c.ai_tech}</td><td className="small" style={{ minWidth: 220 }}>{c.key_result}</td><td className="small" style={{ minWidth: 200 }}>{c.relevance}</td>
                <td className="small"><Ext href={c.url}>{c.source_type}</Ext></td><td><Vf v={c.verified} /></td></tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <div className="note" style={{ marginTop: 18 }}>Some case studies are vendor or press reports with self-reported figures, and a few describe monitoring or GIS automation rather than AI. Each entry's "AI technology" field says so. See the Excel workbook for source type and alternate links.</div>
    </>
  )
}
