import { R } from '../data'

export type Use = { project_id: string; project: string; area_id: string; area: string; how: string; level?: number }
const LV = ['', 'supporting', 'useful', 'core']

/** Groups uses by project area: area heading, how it would be used, and the PFEPL projects it applies to. */
export function ProjectUse({ uses, go, showLevel = false }: { uses: Use[]; go: (p: string, s?: string) => void; showLevel?: boolean }) {
  const by = new Map<string, { area: string; how: string; level?: number; projects: { id: string; name: string }[] }>()
  uses.forEach((u) => {
    const g = by.get(u.area_id) || { area: u.area, how: u.how, level: u.level, projects: [] }
    if (!g.projects.some((p) => p.id === u.project_id)) g.projects.push({ id: u.project_id, name: u.project })
    by.set(u.area_id, g)
  })
  const rows = [...by.entries()].sort((a, b) => (b[1].level ?? 0) - (a[1].level ?? 0))
  if (!rows.length) return <div className="small muted">No PFEPL project link identified yet.</div>
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {rows.map(([aid, g]) => (
        <div key={aid} className="card soft" style={{ padding: 14 }}>
          <div className="row between wrap" style={{ gap: 8 }}>
            <button className="linkbtn" onClick={() => go('projects', aid)}><b>{g.area}</b> →</button>
            {showLevel && g.level ? <span className="chip">{LV[g.level]}</span> : null}
          </div>
          <div className="small" style={{ margin: '6px 0 8px' }}>{g.how}</div>
          <div className="chips">{g.projects.map((p) => <button key={p.id} className="chip" onClick={() => go('services')} title="Open company projects">{p.name}</button>)}</div>
        </div>
      ))}
    </div>
  )
}

export const toolsForArea = (areaId: string) => R.tools.filter((t) => t.uses?.some((u) => u.area_id === areaId))
