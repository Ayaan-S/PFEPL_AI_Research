import { useCallback, useEffect, useRef, useState } from 'react'
import domains from './domains.json'
import { Scene, LEVEL_COLORS } from './scene'

const LEVELS = ['Easy', 'Medium', 'Advanced']
const STEP_MS = 4200
const N = domains.length

function Count({ to }: { to: number }) {
  const [v, setV] = useState(0)
  useEffect(() => { const t0 = performance.now(); let r = 0; const f = (t: number) => { const k = Math.min(1, (t - t0) / 1200); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) r = requestAnimationFrame(f) }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r) }, [to])
  return <>{v}</>
}

export default function App() {
  const [sel, setSel] = useState(0)
  const [lvl, setLvl] = useState(0)
  const [filter, setFilter] = useState(-1)
  const [auto, setAuto] = useState(true)
  const [hover, setHover] = useState<{ d: number; l: number; x: number; y: number } | null>(null)
  const overPanel = useRef(false)
  const idle = useRef<number>(0)

  // automatic tour: each domain shows Easy -> Medium -> Advanced, then moves on
  useEffect(() => {
    if (!auto || filter >= 0) return
    const id = setInterval(() => {
      if (overPanel.current) return
      setLvl((l) => { if (l < 2) return l + 1; setSel((s) => (s + 1) % N); return 0 })
    }, STEP_MS)
    return () => clearInterval(id)
  }, [auto, filter])

  const userAct = useCallback(() => {
    setAuto(false)
    window.clearTimeout(idle.current)
    idle.current = window.setTimeout(() => setAuto(true), 25000)
  }, [])
  const pick = useCallback((d: number, l: number) => { setSel(d); setLvl(l); userAct() }, [userAct])
  const go = (dir: number) => { setSel((s) => (s + dir + N) % N); setLvl(0); userAct() }
  const setF = (f: number) => { setFilter(f); if (f >= 0) setLvl(f); userAct() }

  const d = domains[sel]
  const hd = hover ? domains[hover.d] : null

  return (
    <div className="app">
      <header className="top">
        <div>
          <div className="brand">PIONEER FOUNDATION ENGINEERS</div>
          <h1>AI &amp; ML for PFEPL</h1>
        </div>
        <div className="stats">
          <div><b><Count to={N} /></b><span>domains</span></div>
          <div><b><Count to={3} /></b><span>levels</span></div>
          <div><b><Count to={N * 3} /></b><span>ways to implement</span></div>
        </div>
      </header>

      <main className="main">
        <section className="stage">
          <Scene sel={sel} lvl={lvl} filter={filter} onPick={pick} onHover={setHover} />
          {hd && hover && (
            <div className="tipbox" style={{ left: hover.x + 14, top: hover.y + 14 }}>
              <b style={{ color: LEVEL_COLORS[hover.l] }}>{LEVELS[hover.l]}</b> · {hd.short}
              <div>{hd.ways[hover.l]}</div>
            </div>
          )}
          <div className="legend">
            {LEVELS.map((l, i) => <span key={l}><i style={{ background: LEVEL_COLORS[i] }} />{l}</span>)}
            <em>Drag to rotate · click a block</em>
          </div>
          <button className={`autobtn ${auto ? 'on' : ''}`} onClick={() => { if (auto) setAuto(false); else { setAuto(true); setFilter(-1) } }}>{auto ? '❚❚ Auto tour' : '▶ Auto tour'}</button>
        </section>

        <aside className="panel" onMouseEnter={() => (overPanel.current = true)} onMouseLeave={() => (overPanel.current = false)}>
          <div className="filters">
            <button className={filter < 0 ? 'on' : ''} onClick={() => setF(-1)}>All levels</button>
            {LEVELS.map((l, i) => <button key={l} className={filter === i ? 'on' : ''} style={filter === i ? { background: LEVEL_COLORS[i], color: '#06101e' } : undefined} onClick={() => setF(i)}>{l}</button>)}
          </div>

          {filter < 0 ? (
            <div key={sel} className="dom">
              <div className="nav">
                <button onClick={() => go(-1)} aria-label="Previous domain">←</button>
                <span>{String(sel + 1).padStart(2, '0')} / {N}</span>
                <button onClick={() => go(1)} aria-label="Next domain">→</button>
              </div>
              <h2>{d.name}</h2>
              <div className="ways">
                {LEVELS.map((l, i) => (
                  <button key={l} className={`way ${lvl === i ? 'on' : ''}`} style={{ ['--c' as string]: LEVEL_COLORS[i] }} onClick={() => pick(sel, i)}>
                    <div className="wh"><i />{l}<small>Level {i + 1}</small></div>
                    <p>{d.ways[i]}</p>
                    {auto && lvl === i && <div className="bar"><u key={sel + '-' + lvl} style={{ animationDuration: STEP_MS + 'ms' }} /></div>}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="dom" key={'f' + filter}>
              <h2 style={{ color: LEVEL_COLORS[filter] }}>{LEVELS[filter]} · {N} domains</h2>
              <div className="list">
                {domains.map((x, i) => (
                  <button key={x.id} className={i === sel ? 'on' : ''} style={{ ['--c' as string]: LEVEL_COLORS[filter], animationDelay: i * 35 + 'ms' }} onClick={() => pick(i, filter)}>
                    <b>{x.short}</b><span>{x.ways[filter]}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>

      <nav className="strip">
        {domains.map((x, i) => (
          <button key={x.id} className={i === sel ? 'on' : ''} onClick={() => pick(i, 0)}>
            {x.short}<span>{LEVEL_COLORS.map((c, k) => <i key={k} style={{ background: c, opacity: filter < 0 || filter === k ? 1 : 0.2 }} />)}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
