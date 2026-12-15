import { useEffect, useState } from 'react'
import { Icon, TipHost, useLocal } from './components/ui'
import { R } from './data'
import Summary from './pages/Summary'
import Services from './pages/Services'
import Projects from './pages/Projects'
import Technologies from './pages/Technologies'
import Build from './pages/Build'
import DataPage from './pages/DataPage'
import Tools from './pages/Tools'
import Roadmap from './pages/Roadmap'
import References from './pages/References'
import Risks from './pages/Risks'
import Lab from './pages/Lab'
import { CommandPalette, usePageFx } from './components/fx'

export type Nav = { go: (id: string, sub?: string) => void; sub?: string; reviewed: string[]; toggleReviewed: (id: string) => void }

export const PAGES = [
  { id: 'summary', label: 'Executive summary', icon: 'grid', group: 'Start', C: Summary },
  { id: 'services', label: 'Company services', icon: 'building', group: 'PFEPL', C: Services },
  { id: 'projects', label: 'Project research', icon: 'map', group: 'PFEPL', C: Projects },
  { id: 'tech', label: 'AI technologies', icon: 'cpu', group: 'AI research', C: Technologies },
  { id: 'build', label: 'What we can build', icon: 'box', group: 'AI research', C: Build },
  { id: 'lab', label: '3D lab', icon: 'cube', group: 'AI research', C: Lab },
  { id: 'data', label: 'Synthetic & real data', icon: 'db', group: 'Data & tools', C: DataPage },
  { id: 'tools', label: 'Tools & software', icon: 'tool', group: 'Data & tools', C: Tools },
  { id: 'roadmap', label: 'Implementation roadmap', icon: 'route', group: 'Plan', C: Roadmap },
  { id: 'refs', label: 'Research & references', icon: 'book', group: 'Plan', C: References },
  { id: 'risks', label: 'Risks & limitations', icon: 'warn', group: 'Plan', C: Risks },
]

const parse = () => {
  const [p, sub] = window.location.hash.replace(/^#\/?/, '').split('/')
  return { page: PAGES.some((x) => x.id === p) ? p : 'summary', sub: sub ? decodeURIComponent(sub) : undefined }
}

export default function App() {
  const [{ page, sub }, setRoute] = useState(parse)
  const [menu, setMenu] = useState(false)
  const [pal, setPal] = useState(false)
  const [reviewed, setReviewed] = useLocal<string[]>('pfepl-reviewed', [])
  useEffect(() => {
    const on = () => { setRoute(parse()); setMenu(false); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((v) => !v) } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  usePageFx(page + (sub || ''))
  const go = (id: string, s?: string) => { window.location.hash = `/${id}${s ? '/' + encodeURIComponent(s) : ''}` }
  const toggleReviewed = (id: string) => setReviewed(reviewed.includes(id) ? reviewed.filter((x) => x !== id) : [...reviewed, id])
  const idx = PAGES.findIndex((p) => p.id === page)
  const Cur = PAGES[idx].C
  const groups = [...new Set(PAGES.map((p) => p.group))]
  const reviewTotal = R.areas.length + R.products.length
  const reviewDone = reviewed.filter((r) => R.areas.some((a) => 'a:' + a.id === r) || R.products.some((p) => 'p:' + p.id === r)).length
  return (
    <div className="app">
      <div className="mobile-bar">
        <button onClick={() => setMenu(!menu)} aria-label="Menu"><Icon n="menu" /></button>
        <b>PFEPL AI Research</b>
      </div>
      <aside className={`side ${menu ? 'open' : ''}`}>
        <div className="brand">
          <b>PFEPL AI Research</b>
          <span>AI, ML & geospatial R&D platform</span>
        </div>
        <button className="search-btn" onClick={() => setPal(true)}><Icon n="search" /> Search everything <kbd>Ctrl K</kbd></button>
        {groups.map((g) => (
          <div className="nav-group" key={g}>
            <div className="nav-label">{g}</div>
            {PAGES.filter((p) => p.group === g).map((p) => (
              <button key={p.id} className={`nav-item ${p.id === page ? 'active' : ''}`} onClick={() => go(p.id)}>
                <Icon n={p.icon} /> {p.label}
              </button>
            ))}
          </div>
        ))}
        <div className="side-foot">
          <div className="row between"><span>Reviewed areas & products</span><span>{reviewDone} / {reviewTotal}</span></div>
          <div className="progress"><i style={{ width: `${(reviewDone / reviewTotal) * 100}%` }} /></div>
          <div>Progress is saved in this browser</div>
          {reviewDone > 0 && <button className="small" style={{ border: 0, background: 'none', padding: '6px 0 0', color: 'var(--muted)', textDecoration: 'underline' }} onClick={() => setReviewed([])}>Clear review progress</button>}
        </div>
      </aside>
      <main className="main">
        <div className="page" key={page}>
          <Cur go={go} sub={sub} reviewed={reviewed} toggleReviewed={toggleReviewed} />
          <div className="pager">
            {idx > 0 ? <button onClick={() => go(PAGES[idx - 1].id)}><Icon n="arrowL" /> {PAGES[idx - 1].label}</button> : <span />}
            <span className="count">{String(idx + 1).padStart(2, '0')} / {String(PAGES.length).padStart(2, '0')}</span>
            {idx < PAGES.length - 1 ? <button onClick={() => go(PAGES[idx + 1].id)}>{PAGES[idx + 1].label} <Icon n="arrowR" /></button> : <span />}
          </div>
          <p className="small muted" style={{ textAlign: 'center', marginTop: 28 }}>
            Research platform prepared for Pioneer Foundation Engineers Pvt. Ltd. · Company facts from pioneerfoundationengineers.com (fetched {R.meta.generated}) ·
            Synthetic data is labelled ◆ and is never PFEPL project data.
          </p>
        </div>
      </main>
      <TipHost />
      <CommandPalette open={pal} onClose={() => setPal(false)} go={go} pages={PAGES.map((p) => ({ id: p.id, label: p.label }))} />
    </div>
  )
}
