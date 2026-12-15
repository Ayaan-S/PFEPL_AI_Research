// Lightweight SVG charts (no chart library) with tooltips.
import { useRef, useState, useEffect } from 'react'
import { tip, esc } from './ui'

function useWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null)
  const [w, setW] = useState(600)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver((e) => setW(Math.max(260, e[0].contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export type Series = { name: string; color: string; values: number[]; dash?: string; width?: number }

export function LineChart({ series, height = 240, xLabel, yLabel, marks, xFmt }: {
  series: Series[]; height?: number; xLabel?: string; yLabel?: string
  marks?: { i: number; color: string }[]; xFmt?: (i: number) => string
}) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const m = { l: 46, r: 12, t: 10, b: 30 }
  const n = Math.max(...series.map((s) => s.values.length))
  const all = series.flatMap((s) => s.values)
  let lo = Math.min(...all), hi = Math.max(...all)
  const pad = (hi - lo) * 0.06 || 1
  lo -= pad; hi += pad
  const X = (i: number) => m.l + (i / (n - 1)) * (w - m.l - m.r)
  const Y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * (height - m.t - m.b)
  const ticks = 4
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg className="chart" width={w} height={height}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
          const i = Math.round(((e.clientX - r.left - m.l) / (w - m.l - m.r)) * (n - 1))
          if (i < 0 || i >= n) return
          setHover(i)
          tip.show(e, `<b>${xFmt ? xFmt(i) : 'Index ' + i}</b><br/>` + series.map((s) => `<span style="color:${s.color}">■</span> ${esc(s.name)}: ${s.values[i]?.toFixed(2)}`).join('<br/>'))
        }}
        onMouseLeave={() => { setHover(null); tip.hide() }}>
        {Array.from({ length: ticks + 1 }, (_, k) => lo + ((hi - lo) * k) / ticks).map((v, k) => (
          <g key={k}>
            <line className="axis" x1={m.l} x2={w - m.r} y1={Y(v)} y2={Y(v)} strokeDasharray={k ? '2 4' : ''} />
            <text x={m.l - 6} y={Y(v) + 4} textAnchor="end">{v.toFixed(Math.abs(hi - lo) < 10 ? 1 : 0)}</text>
          </g>
        ))}
        {marks?.map((mk, k) => <rect key={k} x={X(mk.i) - 1.5} y={m.t} width={3} height={height - m.t - m.b} fill={mk.color} opacity={0.25} />)}
        {series.map((s) => (
          <path key={s.name} d={s.values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')} fill="none" stroke={s.color} strokeWidth={s.width ?? 1.6} strokeDasharray={s.dash} />
        ))}
        {hover !== null && <line x1={X(hover)} x2={X(hover)} y1={m.t} y2={height - m.b} stroke="#1c1b19" strokeOpacity={0.3} />}
        {xLabel && <text x={(w + m.l) / 2} y={height - 6} textAnchor="middle">{xLabel}</text>}
        {yLabel && <text transform={`translate(12,${height / 2}) rotate(-90)`} textAnchor="middle">{yLabel}</text>}
      </svg>
    </div>
  )
}

export function BarChart({ data, height = 260, max, fmt = (v: number) => v.toFixed(2), groups }: {
  data: { label: string; values: number[] }[]; height?: number; max?: number; fmt?: (v: number) => string
  groups: { name: string; color: string }[]
}) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const m = { l: 40, r: 10, t: 14, b: 44 }
  const hi = max ?? Math.max(...data.flatMap((d) => d.values)) * 1.1
  const bw = (w - m.l - m.r) / data.length
  const inner = Math.min(34, (bw * 0.7) / groups.length)
  const Y = (v: number) => m.t + (1 - v / hi) * (height - m.t - m.b)
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg className="chart" width={w} height={height}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line className="axis" x1={m.l} x2={w - m.r} y1={Y(hi * f)} y2={Y(hi * f)} strokeDasharray={f ? '2 4' : ''} />
            <text x={m.l - 6} y={Y(hi * f) + 4} textAnchor="end">{fmt(hi * f)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x0 = m.l + i * bw + (bw - inner * groups.length) / 2
          return (
            <g key={d.label}>
              {d.values.map((v, j) => (
                <rect key={j} x={x0 + j * inner + 1} width={inner - 2} y={Y(v)} height={Y(0) - Y(v)} rx={3} fill={groups[j].color}
                  style={{ transition: 'all .5s' }}
                  onMouseMove={(e) => tip.show(e, `<b>${esc(d.label)}</b><br/>${esc(groups[j].name)}: ${fmt(v)}`)} onMouseLeave={tip.hide} />
              ))}
              <text x={m.l + i * bw + bw / 2} y={height - m.b + 16} textAnchor="middle" style={{ fill: '#3d3b37' }}>
                {d.label.length > 22 ? d.label.slice(0, 21) + '…' : d.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/** Horizontal bars, e.g. feature importance */
export function HBars({ items, color = '#1c1b19', fmt = (v: number) => v.toFixed(3) }: { items: { label: string; value: number }[]; color?: string; fmt?: (v: number) => string }) {
  const hi = Math.max(...items.map((i) => i.value))
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {items.map((it) => (
        <div key={it.label} style={{ display: 'grid', gridTemplateColumns: '150px 1fr 54px', gap: 10, alignItems: 'center', fontSize: 13 }}>
          <span className="muted">{it.label}</span>
          <div className="bar-bg"><i style={{ width: `${(it.value / hi) * 100}%`, background: color }} /></div>
          <span className="mono">{fmt(it.value)}</span>
        </div>
      ))}
    </div>
  )
}

/** Gantt-style roadmap */
export function Gantt({ rows, total }: { rows: { label: string; start: number; end: number; color: string; sub?: string }[]; total: number }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const l = 210, rr = 16, rh = 44
  const X = (mth: number) => l + (mth / total) * (w - l - rr)
  const h = rows.length * rh + 34
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg className="chart" width={w} height={h}>
        {Array.from({ length: total / 3 + 1 }, (_, k) => k * 3).map((mth) => (
          <g key={mth}>
            <line className="axis" x1={X(mth)} x2={X(mth)} y1={8} y2={h - 22} strokeDasharray="2 4" />
            <text x={X(mth)} y={h - 6} textAnchor="middle">M{mth}</text>
          </g>
        ))}
        {rows.map((r, i) => (
          <g key={r.label}>
            <text x={0} y={i * rh + 30} style={{ fill: '#1c1b19', fontSize: 13 }}>{r.label}</text>
            <rect x={X(r.start)} y={i * rh + 14} width={Math.max(4, X(r.end) - X(r.start))} height={24} rx={7} fill={r.color} opacity={0.9}
              onMouseMove={(e) => tip.show(e, `<b>${esc(r.label)}</b><br/>Months ${r.start}-${r.end}${r.sub ? '<br/>' + esc(r.sub) : ''}`)} onMouseLeave={tip.hide}>
              <animate attributeName="width" from="0" to={Math.max(4, X(r.end) - X(r.start))} dur="0.7s" fill="freeze" />
            </rect>
          </g>
        ))}
      </svg>
    </div>
  )
}

/** Colour ramps */
export function ramp(stops: string[], t: number) {
  t = Math.max(0, Math.min(1, t))
  const n = stops.length - 1
  const i = Math.min(n - 1, Math.floor(t * n))
  const f = t * n - i
  const a = hex(stops[i]), b = hex(stops[i + 1])
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(',')})`
}
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const RAMPS = {
  risk: ['#2f7d4f', '#9cc27a', '#f2d17a', '#e48a4f', '#b4302a'],
  terrain: ['#2c5d3f', '#7fa36b', '#d8cc93', '#b88d62', '#8a6a55', '#f1ede6'],
  water: ['#f7f4ee', '#bcd3e3', '#5f8fb5', '#1f4e79'],
  diverge: ['#b4302a', '#f3d9d1', '#f7f5f0', '#cfe0ea', '#2f5f8a'],
}
