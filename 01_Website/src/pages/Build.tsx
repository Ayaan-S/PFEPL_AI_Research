import { useState } from 'react'
import { Nav } from '../App'
import { R, LEVELS, levelColor } from '../data'
import { PageHead, Lv, Icon, Seg } from '../components/ui'

export default function Build({ go, reviewed, toggleReviewed }: Nav) {
  const [lv, setLv] = useState<string>('all')
  const [open, setOpen] = useState<string | null>(null)
  const list = R.products.filter((p) => lv === 'all' || p.level === lv).sort((a, b) => a.priority - b.priority)
  return (
    <>
      <PageHead eyebrow="AI research" title="What we can build"
        lede="Eleven product directions PFEPL could develop from its own engineering experience. They are research proposals, not existing or confirmed products. Durations are indicative."
        right={<Seg value={lv} onChange={setLv} options={[{ v: 'all', label: 'All' }, ...LEVELS.map((l) => ({ v: l, label: l }))]} />} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="eyebrow">Build sequence (by priority and indicative development months)</div>
        <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
          {R.products.slice().sort((a, b) => a.priority - b.priority).map((p) => {
            const [s, e] = p.months.split('-').map(Number)
            return (
              <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '28px 300px 1fr', alignItems: 'center', gap: 10, fontSize: 13, cursor: 'pointer' }} onClick={() => setOpen(p.id)}>
                <span className="mono muted">{p.priority}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                <div className="bar-bg" style={{ height: 14, position: 'relative', background: 'transparent' }}>
                  <i style={{ position: 'absolute', left: 0, width: `${(e / 24) * 100}%`, background: levelColor[p.level], opacity: 0.25 }} />
                  <i style={{ position: 'absolute', left: 0, width: `${(s / 24) * 100}%`, background: levelColor[p.level] }} />
                </div>
              </div>
            )
          })}
        </div>
        <div className="legend" style={{ marginTop: 10 }}>
          {LEVELS.map((l) => <span key={l}><i style={{ background: levelColor[l] }} />{l}</span>)}
          <span className="muted">Solid = minimum months, faded = upper estimate (scale 0-24 months)</span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {list.map((p) => {
          const isOpen = open === p.id
          const done = reviewed.includes('p:' + p.id)
          return (
            <div className="card" key={p.id} style={{ borderLeft: `3px solid ${levelColor[p.level]}` }}>
              <div className="exp-head" style={{ cursor: 'pointer' }} onClick={() => setOpen(isOpen ? null : p.id)}>
                <div>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <span className="mono muted">#{p.priority}</span><h3 style={{ margin: 0 }}>{p.name}</h3><Lv l={p.level} />
                    {done && <span className="badge lv-Easy">✓ reviewed</span>}
                  </div>
                  <p className="muted" style={{ margin: '6px 0 0' }}>{p.what}</p>
                </div>
                <span className={`caret ${isOpen ? 'open' : ''}`}><Icon n="caret" size={18} /></span>
              </div>
              {isOpen && (
                <div className="exp-body" style={{ marginTop: 16 }}>
                  <div className="grid g2">
                    <dl className="kv">
                      <dt>Users</dt><dd>{p.users}</dd>
                      <dt>Problem solved</dt><dd>{p.problem}</dd>
                      <dt>Required data</dt><dd>{p.data}</dd>
                      <dt>AI models</dt><dd>{p.models}</dd>
                    </dl>
                    <dl className="kv">
                      <dt>Technology stack</dt><dd>{p.stack}</dd>
                      <dt>Outputs</dt><dd>{p.outputs}</dd>
                      <dt>Commercial use</dt><dd>{p.commercial}</dd>
                      <dt>Development</dt><dd>{p.months} months (indicative), {p.level.toLowerCase()} complexity</dd>
                    </dl>
                  </div>
                  <div className="row wrap" style={{ marginTop: 14 }}>
                    <span className="small muted">Built on project research:</span>
                    {p.areas.map((a) => <button key={a} className="chip" onClick={() => go('projects', a)}>{R.areas.find((x) => x.id === a)?.name}</button>)}
                    <span style={{ flex: 1 }} />
                    <button className={`reviewed-btn ${done ? 'on' : ''}`} onClick={() => toggleReviewed('p:' + p.id)}><Icon n="check" size={14} /> {done ? 'Reviewed' : 'Mark as reviewed'}</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
