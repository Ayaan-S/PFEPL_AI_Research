import { Nav } from '../App'
import { R, LEVELS, levelColor, serviceColor } from '../data'
import { Lv, Icon, tip, esc } from '../components/ui'
import { Terrain3D } from '../components/three'
import { RelationDiagram } from '../components/diagram'

export default function Summary({ go }: Nav) {
  const c = R.company
  const counts = [
    { n: R.sites.length, l: 'PFEPL projects researched', d: 'Every project listed on the official website', to: 'services', cls: '' },
    { n: R.areas.length, l: 'Project research areas', d: 'Existing vs AI workflow, 3 levels each', to: 'projects', cls: 'rust' },
    { n: R.products.length, l: 'Proposed products', d: 'Research directions, not confirmed products', to: 'build', cls: 'amber' },
    { n: R.papers.length + R.cases.length, l: 'Papers & case studies', d: `${R.papers.length} papers, ${R.cases.length} case studies`, to: 'refs', cls: 'green' },
    { n: R.datasets.length + R.tools.length, l: 'Datasets & tools', d: `${R.datasets.length} datasets, ${R.tools.length} tools`, to: 'tools', cls: 'blue' },
  ]
  const byLevel = LEVELS.map((l) => ({ l, a: R.areas.filter((x) => x.difficulty === l).length, p: R.products.filter((x) => x.level === l).length }))
  const matrix = (R as unknown as { matrix: Record<string, Record<string, number>> }).matrix
  const shade = ['#f4f2ee', '#e9d9c9', '#d79a7c', '#b4492f']
  return (
    <>
      <div className="hero">
        <div className="txt">
          <div className="eyebrow">Start · PFEPL research platform</div>
          <h1>AI for dams, slopes and ground</h1>
          <p>Where AI, machine learning, computer vision, LLMs and geospatial analysis fit into PFEPL's dam, geohazard, survey and geotechnical work, and which of them could become PFEPL products.</p>
          <div className="chips">
            <button className="chip" onClick={() => go('lab')}>▶ Open the 3D lab</button>
            <button className="chip" onClick={() => go('projects')}>Explore project research</button>
            <button className="chip" onClick={() => go('build')}>What we can build</button>
          </div>
          <div className="tick">
            <div><b className="count-up">{R.sites.length}</b><span>projects studied</span></div>
            <div><b className="count-up">{R.papers.length}</b><span>papers verified</span></div>
            <div><b className="count-up">{R.tools.length}</b><span>tools compared</span></div>
          </div>
        </div>
        <div className="cv"><Terrain3D layer="susceptibility" exag={1.5} water={0.1} rain={false} height={400} auto /></div>
      </div>

      <div className="grid g5">
        {counts.map((k) => (
          <div key={k.l} className={`card stat topline ${k.cls} click`} onClick={() => go(k.to)}>
            <div className="n">{k.n}</div>
            <div className="l">{k.l}</div>
            <div className="d">{k.d}</div>
          </div>
        ))}
      </div>

      <h2 className="sec">Company overview</h2>
      <div className="grid g2">
        <div className="card">
          <h3>{c.name}</h3>
          <p style={{ marginTop: 6 }}>{c.summary}</p>
          <p className="small muted">HQ: {c.hq} · Branch: {c.branch}<br />{c.years}</p>
          <div className="chips" style={{ marginTop: 10 }}>
            {R.services.map((s) => (
              <button key={s.id} className="chip dot" style={{ ['--c' as string]: serviceColor[s.id] }} onClick={() => go('services', s.id)}>{s.name}</button>
            ))}
          </div>
        </div>
        <div className="grid g3" style={{ gap: 12 }}>
          {c.stats.map((s) => (
            <div key={s.label} className="card soft" style={{ padding: 16 }}>
              <div className="serif" style={{ fontSize: 32, lineHeight: 1 }}>{s.value}</div>
              <div className="small" style={{ marginTop: 6 }}>{s.label}</div>
              <div className="small muted">{s.note}</div>
            </div>
          ))}
        </div>
      </div>

      <h2 className="sec">Key findings</h2>
      <div className="grid g3">
        {[
          ['Start with documents and reports', 'Tender analysis, geotechnical report generation and a cited knowledge assistant need no new hardware or labelled data and pay back on every job.', 'Easy'],
          ['Drone and inspection imagery is the next asset', 'PFEPL already flies drones and inspects dams, slopes and barriers. Capturing that imagery to a standard enables crack, defect, asset and change detection.', 'Intermediate'],
          ['Geohazard monitoring is the differentiator', 'Rockfall change detection and landslide susceptibility turn one-off mitigation contracts into monitoring services for MSRDC, BRO, NHAI and PWD clients.', 'Advanced'],
        ].map(([t, d, l]) => (
          <div className="card" key={t}>
            <div className="row between"><h3>{t}</h3><Lv l={l} /></div>
            <p className="muted" style={{ margin: '6px 0 0' }}>{d}</p>
          </div>
        ))}
      </div>

      <h2 className="sec">Technology categories</h2>
      <div className="grid g4">
        {R.tech.map((t) => (
          <div key={t.id} className="card click" onClick={() => go('tech', t.id)}>
            <div className="row between"><h3>{t.name}</h3><Lv l={t.level} /></div>
            <p className="small muted" style={{ margin: '6px 0 0' }}>{t.what.slice(0, 120)}{t.what.length > 120 ? '…' : ''}</p>
          </div>
        ))}
      </div>

      <h2 className="sec">Project-to-technology relationships</h2>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>Hover a project area or technology to trace its links. Thicker, darker lines mean the technology is more central to that work. Click a node to open it.</p>
        <RelationDiagram onArea={(id) => go('projects', id)} onTech={(id) => go('tech', id)} />
      </div>

      <h2 className="sec">Project-to-technology matrix</h2>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>How strongly each technology category applies to each project area (research team's assessment: blank = not relevant, 1 = supporting, 2 = useful, 3 = core). Click a row to open the project research.</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl matrix" style={{ minWidth: 760 }}>
            <thead><tr><th>Project area</th>{R.tech.map((t) => <th key={t.id} style={{ textAlign: 'center', whiteSpace: 'normal', fontSize: 10.5 }}>{t.name}</th>)}</tr></thead>
            <tbody>
              {R.areas.map((a) => (
                <tr key={a.id} className="clickable" onClick={() => go('projects', a.id)}>
                  <td style={{ whiteSpace: 'nowrap' }}>{a.name}</td>
                  {R.tech.map((t) => {
                    const v = matrix?.[a.id]?.[t.id] ?? 0
                    return (
                      <td key={t.id} className="m">
                        <div className="cellm" style={{ background: shade[v] }}
                          onMouseMove={(e) => tip.show(e, `<b>${esc(a.name)}</b><br/>${esc(t.name)}: ${['not relevant', 'supporting', 'useful', 'core'][v]}`)} onMouseLeave={tip.hide} />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <h2 className="sec">Implementation levels</h2>
      <div className="grid g3">
        {byLevel.map((b) => (
          <div className="lvl-col" key={b.l} style={{ borderTop: `3px solid ${levelColor[b.l]}` }}>
            <div className="h"><span className="serif" style={{ fontSize: 28 }}>{b.l}</span><Lv l={b.l} /></div>
            <p className="small muted" style={{ marginTop: 0 }}>{R.levels[b.l]}</p>
            <div className="row" style={{ gap: 24 }}>
              <div><div className="serif" style={{ fontSize: 30 }}>{b.a}</div><div className="small muted">areas at this overall level</div></div>
              <div><div className="serif" style={{ fontSize: 30 }}>{b.p}</div><div className="small muted">products</div></div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="sec">Roadmap at a glance</h2>
      <div className="card click" onClick={() => go('roadmap')}>
        <div className="grid g5" style={{ gap: 10 }}>
          {R.roadmap.map((p, i) => (
            <div key={p.phase} style={{ borderLeft: `3px solid ${levelColor[p.level]}`, paddingLeft: 12 }}>
              <div className="mono muted">M{p.months}</div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{p.phase.replace(/Phase \d - /, `${i}. `)}</div>
              <div className="small muted">{p.items[0]}</div>
            </div>
          ))}
        </div>
        <div className="row small" style={{ marginTop: 14, color: 'var(--muted)' }}>Open the full roadmap <Icon n="arrowR" size={14} /></div>
      </div>

      <div className="note" style={{ marginTop: 26 }}>
        <b>How to read this platform.</b> Company facts come only from PFEPL's public website. Research papers and case studies carry a verification flag
        (<span className="vf vf-V">[V]</span> verified, <span className="vf vf-P">[P]</span> partly verified, <span className="vf vf-K">[K]</span> needs checking).
        Charts marked <span className="syn-tag">◆ Synthetic</span> are computed on generated data and say nothing about PFEPL projects or field accuracy. Durations are indicative planning estimates.
      </div>
    </>
  )
}
