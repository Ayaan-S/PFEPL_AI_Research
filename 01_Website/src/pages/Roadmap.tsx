import { useState } from 'react'
import { Nav } from '../App'
import { R, LEVELS, levelColor } from '../data'
import { PageHead, Lv, Seg, Icon } from '../components/ui'
import { Gantt } from '../components/charts'

export default function Roadmap({ go }: Nav) {
  const [lv, setLv] = useState<string>('all')
  const [open, setOpen] = useState(0)
  const rows = R.roadmap.map((p) => { const [s, e] = p.months.split('-').map(Number); return { label: p.phase.replace(/Phase \d - /, ''), start: s, end: e, color: levelColor[p.level], sub: p.effort } })
  const prods = R.products.filter((p) => lv === 'all' || p.level === lv)
  return (
    <>
      <PageHead eyebrow="Plan" title="Implementation roadmap"
        lede="A phased route from quick wins to advanced systems. Durations and team sizes are indicative planning estimates, not commitments; they should be confirmed with PFEPL management."
        right={<Seg value={lv} onChange={setLv} options={[{ v: 'all', label: 'All levels' }, ...LEVELS.map((l) => ({ v: l, label: l }))]} />} />

      <div className="card"><Gantt rows={rows} total={30} /></div>

      <h2 className="sec">Phases</h2>
      <div style={{ display: 'grid', gap: 10 }}>
        {R.roadmap.filter((p) => lv === 'all' || p.level === lv).map((p, i) => (
          <div className="card" key={p.phase} style={{ borderLeft: `3px solid ${levelColor[p.level]}` }}>
            <div className="exp-head" style={{ cursor: 'pointer' }} onClick={() => setOpen(open === i ? -1 : i)}>
              <div className="row wrap"><h3 style={{ margin: 0 }}>{p.phase}</h3><Lv l={p.level} /><span className="mono muted">months {p.months}</span></div>
              <span className={`caret ${open === i ? 'open' : ''}`}><Icon n="caret" size={18} /></span>
            </div>
            {open === i && (
              <div className="grid g3 exp-body" style={{ marginTop: 14 }}>
                <div><div className="eyebrow">Deliverables</div><ul style={{ paddingLeft: 18, fontSize: 14 }}>{p.items.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div><div className="eyebrow">Depends on</div>{p.depends.length ? <ul style={{ paddingLeft: 18, fontSize: 14 }}>{p.depends.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="small muted">Nothing: this is the starting point.</p>}</div>
                <div><div className="eyebrow">Estimated effort</div><p style={{ fontSize: 14 }}>{p.effort}</p></div>
              </div>
            )}
          </div>
        ))}
      </div>

      <h2 className="sec">Products by level</h2>
      <div className="grid g3">
        {LEVELS.filter((l) => lv === 'all' || lv === l).map((l) => (
          <div className="lvl-col" key={l} style={{ borderTop: `3px solid ${levelColor[l]}` }}>
            <div className="h"><b>{l}</b><span className="small muted">{R.products.filter((p) => p.level === l).length} products</span></div>
            <p className="small muted" style={{ marginTop: 0 }}>{R.levels[l]}</p>
            {prods.filter((p) => p.level === l).map((p) => <button key={p.id} className="chip" style={{ margin: '0 6px 6px 0' }} onClick={() => go('build')}>{p.name.split(' - ')[0].replace('PFEPL ', '')}</button>)}
          </div>
        ))}
      </div>

      <h2 className="sec">Infrastructure and hardware</h2>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Item</th><th>Indicative specification</th><th>Purpose</th><th>When</th></tr></thead>
          <tbody>{R.hardware.map((h) => <tr key={h[0]}><td><b style={{ fontWeight: 500 }}>{h[0]}</b></td><td>{h[1]}</td><td>{h[2]}</td><td>{h[3]}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  )
}
