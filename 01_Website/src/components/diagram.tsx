import { useState } from 'react'
import { R } from '../data'
import { tip, esc } from './ui'

const LC = ['#e7e3db', '#9bb4c8', '#d79a7c', '#b4492f']

/** Interactive bipartite diagram: project areas <-> technology categories (matrix 0-3). Hover to trace links. */
export function RelationDiagram({ onArea, onTech }: { onArea: (id: string) => void; onTech: (id: string) => void }) {
  const [hov, setHov] = useState<{ kind: 'a' | 't'; id: string } | null>(null)
  const M = (R as unknown as { matrix: Record<string, Record<string, number>> }).matrix
  const W = 900, rowA = 34, rowT = (R.areas.length * rowA) / R.tech.length
  const H = R.areas.length * rowA + 20
  const ya = (i: number) => 24 + i * rowA, yt = (i: number) => 24 + i * rowT + (rowT - rowA) / 2
  const xa = 250, xt = W - 250
  const links = R.areas.flatMap((a, i) => R.tech.map((t, j) => ({ a, t, i, j, v: M[a.id]?.[t.id] ?? 0 }))).filter((l) => l.v > 0)
  const on = (l: { a: { id: string }; t: { id: string } }) => !hov || (hov.kind === 'a' ? hov.id === l.a.id : hov.id === l.t.id)
  const short = (s: string) => (s.length > 30 ? s.slice(0, 29) + '…' : s)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" style={{ width: '100%', height: 'auto' }}>
      {links.map((l) => {
        const y1 = ya(l.i) + 4, y2 = yt(l.j) + 4
        return (
          <path key={l.a.id + l.t.id} d={`M${xa},${y1} C${xa + 190},${y1} ${xt - 190},${y2} ${xt},${y2}`} fill="none"
            stroke={on(l) ? LC[l.v] : '#eee'} strokeWidth={l.v * 1.1 + 0.4} opacity={on(l) ? 1 : 0.35}
            strokeDasharray={hov && on(l) ? '6 5' : undefined} style={{ transition: 'all .25s' }}
            className={hov && on(l) ? 'flowline' : ''}
            onMouseMove={(e) => tip.show(e, `<b>${esc(l.a.name)}</b> → ${esc(l.t.name)}<br/>${['', 'supporting', 'useful', 'core'][l.v]}`)} onMouseLeave={tip.hide} />
        )
      })}
      {R.areas.map((a, i) => (
        <g key={a.id} style={{ cursor: 'pointer' }} onMouseEnter={() => setHov({ kind: 'a', id: a.id })} onMouseLeave={() => setHov(null)} onClick={() => onArea(a.id)}>
          <text x={xa - 14} y={ya(i) + 8} textAnchor="end" style={{ fill: hov?.id === a.id ? '#1c1b19' : '#3d3b37', fontSize: 12.5, fontWeight: hov?.id === a.id ? 600 : 400 }}>{short(a.name)}</text>
          <circle cx={xa} cy={ya(i) + 4} r={hov?.id === a.id ? 7 : 5} fill="#1c1b19" style={{ transition: 'r .2s' }} />
        </g>
      ))}
      {R.tech.map((t, j) => (
        <g key={t.id} style={{ cursor: 'pointer' }} onMouseEnter={() => setHov({ kind: 't', id: t.id })} onMouseLeave={() => setHov(null)} onClick={() => onTech(t.id)}>
          <circle cx={xt} cy={yt(j) + 4} r={hov?.id === t.id ? 9 : 7} fill="#b4492f" style={{ transition: 'r .2s' }} />
          <text x={xt + 16} y={yt(j) + 8} style={{ fill: hov?.id === t.id ? '#1c1b19' : '#3d3b37', fontSize: 12.5, fontWeight: hov?.id === t.id ? 600 : 400 }}>{short(t.name)}</text>
        </g>
      ))}
    </svg>
  )
}

/** Animated radar chart; values 1-5 per axis */
export function Radar({ axes, series, size = 360 }: { axes: string[]; series: { name: string; color: string; values: number[] }[]; size?: number }) {
  const c = size / 2, r = size / 2 - 52, n = axes.length
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (i / n) * 2 * Math.PI; return [c + Math.cos(a) * r * (v / 5), c + Math.sin(a) * r * (v / 5)] }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="chart" style={{ width: '100%', maxWidth: size }}>
      {[1, 2, 3, 4, 5].map((k) => <polygon key={k} points={axes.map((_, i) => pt(i, k).join(',')).join(' ')} fill="none" stroke="#e7e3db" />)}
      {axes.map((a, i) => { const [x, y] = pt(i, 5.7); return <g key={a}><line x1={c} y1={c} x2={pt(i, 5)[0]} y2={pt(i, 5)[1]} stroke="#e7e3db" /><text x={x} y={y} textAnchor="middle" style={{ fontSize: 10.5 }}>{a}</text></g> })}
      {series.map((s) => (
        <g key={s.name}>
          <polygon points={s.values.map((v, i) => pt(i, v).join(',')).join(' ')} fill={s.color} fillOpacity={0.16} stroke={s.color} strokeWidth={2} className="radar-poly" />
          {s.values.map((v, i) => <circle key={i} cx={pt(i, v)[0]} cy={pt(i, v)[1]} r={3.5} fill={s.color} onMouseMove={(e) => tip.show(e, `<b>${esc(s.name)}</b><br/>${esc(axes[i])}: ${v}/5`)} onMouseLeave={tip.hide} />)}
        </g>
      ))}
    </svg>
  )
}

/** Animated data -> output pipeline for a project area */
export function Pipeline({ steps }: { steps: { title: string; text: string }[] }) {
  const W = 1000, bw = 168, gap = (W - bw * steps.length) / (steps.length - 1), y = 28
  const wrap = (s: string, n = 24) => { const w = s.split(' '); const out: string[] = []; let cur = ''; for (const x of w) { if ((cur + ' ' + x).trim().length > n) { out.push(cur); cur = x } else cur = (cur + ' ' + x).trim() } out.push(cur); return out.slice(0, 3).map((l, i, a) => (i === 2 && w.join(' ').length > n * 3 ? l.slice(0, -1) + '…' : l)) }
  return (
    <svg viewBox={`0 0 ${W} 130`} className="chart" style={{ width: '100%', height: 'auto' }}>
      <path id="pipe" d={`M${bw / 2},${y + 36} L${W - bw / 2},${y + 36}`} stroke="#e7e3db" strokeWidth={3} />
      {steps.map((s, i) => {
        const x = i * (bw + gap)
        return (
          <g key={s.title} className="pipe-node" style={{ animationDelay: `${i * 0.12}s` }}>
            <rect x={x} y={y} width={bw} height={72} rx={12} fill={i === steps.length - 1 ? '#1c1b19' : '#fff'} stroke="#d9d3c7" />
            <text x={x + 12} y={y + 18} style={{ fontSize: 10, letterSpacing: 1.2, fill: i === steps.length - 1 ? '#bbb' : '#8a867e' }}>{s.title.toUpperCase()}</text>
            {wrap(s.text).map((l, k) => <text key={k} x={x + 12} y={y + 36 + k * 13} style={{ fontSize: 11.5, fill: i === steps.length - 1 ? '#fff' : '#1c1b19' }}>{l}</text>)}
          </g>
        )
      })}
      {[0, 1, 2].map((k) => (
        <circle key={k} r={5} fill="#b4492f">
          <animateMotion dur="5s" begin={`${k * 1.66}s`} repeatCount="indefinite"><mpath href="#pipe" /></animateMotion>
        </circle>
      ))}
    </svg>
  )
}
