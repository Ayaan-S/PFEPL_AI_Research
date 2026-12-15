import { ReactNode, useEffect, useState } from 'react'
import { vfClass, vfShort } from '../data'

const P = (d: string) => <path d={d} />
const ICONS: Record<string, ReactNode> = {
  grid: <>{P('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z')}</>,
  building: <>{P('M4 21V7l8-4 8 4v14M9 21v-5h6v5M8 10h.01M12 10h.01M16 10h.01')}</>,
  map: <>{P('M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z')}<circle cx="12" cy="9.5" r="2.5" /></>,
  cpu: <><rect x="6" y="6" width="12" height="12" rx="2" />{P('M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4')}</>,
  box: <>{P('M12 3 3 7.5v9L12 21l9-4.5v-9L12 3zM3 7.5 12 12l9-4.5M12 12v9')}</>,
  db: <><ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" />{P('M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5')}</>,
  tool: <>{P('M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4 2.5-2.5z')}</>,
  route: <><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="5" r="2.5" />{P('M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5')}</>,
  book: <>{P('M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13')}</>,
  warn: <>{P('M12 3 2 20h20L12 3zM12 10v4M12 17h.01')}</>,
  arrowL: <>{P('M19 12H5M11 6l-6 6 6 6')}</>,
  arrowR: <>{P('M5 12h14M13 6l6 6-6 6')}</>,
  caret: <>{P('M6 9l6 6 6-6')}</>,
  check: <>{P('M5 12.5l4.5 4.5L19 7.5')}</>,
  ext: <>{P('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5')}</>,
  menu: <>{P('M4 7h16M4 12h16M4 17h16')}</>,
  search: <><circle cx="11" cy="11" r="6.5" />{P('M20 20l-4.2-4.2')}</>,
  cube: <>{P('M12 3 3 7.5v9L12 21l9-4.5v-9L12 3zM3 7.5 12 12l9-4.5M12 12v9')}</>,
}
export function Icon({ n, size = 16 }: { n: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[n]}
    </svg>
  )
}

export function PageHead({ eyebrow, title, lede, right }: { eyebrow: string; title: string; lede?: ReactNode; right?: ReactNode }) {
  return (
    <div className="row between" style={{ alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 520px' }}>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="title">{title}</h1>
        {lede && <p className="lede">{lede}</p>}
      </div>
      {right && <div style={{ marginBottom: 26 }}>{right}</div>}
    </div>
  )
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.v} role="tab" aria-selected={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const Lv = ({ l }: { l: string }) => <span className={`badge lv-${l}`}>{l}</span>
export const Sev = ({ s }: { s: string }) => <span className={`badge sev-${s}`}>{s}</span>
export const Vf = ({ v }: { v: string }) => <span className={vfClass(v || '')} title={v}>{vfShort(v || '')}</span>
export const Syn = ({ children = 'Synthetic demonstration data' }: { children?: ReactNode }) => <span className="syn-tag">◆ {children}</span>
export const Real = ({ children = 'Real public data' }: { children?: ReactNode }) => <span className="real-tag">● {children}</span>

export function Ext({ href, children }: { href: string; children?: ReactNode }) {
  if (!href) return <span className="muted">—</span>
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children ?? href.replace(/^https?:\/\//, '').slice(0, 60)}
    </a>
  )
}

/** Small global tooltip used by charts */
let setTipGlobal: ((t: { x: number; y: number; html: string } | null) => void) | null = null
export function TipHost() {
  const [t, setT] = useState<{ x: number; y: number; html: string } | null>(null)
  useEffect(() => {
    setTipGlobal = setT
    return () => {
      setTipGlobal = null
    }
  }, [])
  if (!t) return null
  return <div className="tip" style={{ left: t.x + 14, top: t.y + 14 }} dangerouslySetInnerHTML={{ __html: t.html }} />
}
export const tip = {
  show: (e: { clientX: number; clientY: number }, html: string) => setTipGlobal?.({ x: e.clientX, y: e.clientY, html }),
  hide: () => setTipGlobal?.(null),
}
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export function Expand({ head, children, defaultOpen = false }: { head: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="card">
      <div className="exp-head" style={{ cursor: 'pointer' }} onClick={() => setOpen(!open)} role="button" aria-expanded={open}>
        <div style={{ flex: 1 }}>{head}</div>
        <span className={`caret ${open ? 'open' : ''}`}>
          <Icon n="caret" size={18} />
        </span>
      </div>
      {open && <div className="exp-body" style={{ marginTop: 14 }}>{children}</div>}
    </div>
  )
}

export function useLocal<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try {
      const s = localStorage.getItem(key)
      return s ? (JSON.parse(s) as T) : init
    } catch {
      return init
    }
  })
  const set = (nv: T) => {
    setV(nv)
    try {
      localStorage.setItem(key, JSON.stringify(nv))
    } catch {
      /* storage unavailable */
    }
  }
  return [v, set]
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (s: string) => void; placeholder: string }) {
  return <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
}

export const match = (q: string, ...fields: (string | number | undefined)[]) => {
  if (!q.trim()) return true
  const hay = fields.join(' ').toLowerCase()
  return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))
}
