import { useEffect, useMemo, useRef, useState } from 'react'
import { R } from '../data'
import { Icon } from './ui'

/** Scroll-reveal + count-up for everything inside .page. Re-runs on route change. */
export function usePageFx(routeKey: string) {
  useEffect(() => {
    const root = document.querySelector('.page')
    if (!root) return
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return
        const el = e.target as HTMLElement
        el.classList.add('in')
        io.unobserve(el)
        el.querySelectorAll<HTMLElement>('.stat .n, .count-up').forEach(countUp)
        if (el.matches('.stat')) { const n = el.querySelector<HTMLElement>('.n'); if (n) countUp(n) }
        el.querySelectorAll<HTMLElement>('.bar-bg > i').forEach((b) => { b.style.transition = 'width .9s ease'; const w = b.dataset.w; if (w) b.style.width = w })
      })
    }, { threshold: 0.08 })
    const tag = () => {
      root.querySelectorAll<HTMLElement>('.card, .lvl-col, h2.sec, .flow, .tbl-wrap, .note, .stages, .hero, .map').forEach((el, i) => {
        if (el.dataset.rv) return
        el.dataset.rv = '1'
        if (el.closest('.card.exp-open')) return
        el.classList.add('rv')
        el.style.transitionDelay = `${(i % 4) * 35}ms`
        io.observe(el)
      })
    }
    tag()
    const mo = new MutationObserver(tag)
    mo.observe(root, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect() }
  }, [routeKey])
}

function countUp(el: HTMLElement) {
  if (el.dataset.cu) return
  el.dataset.cu = '1'
  const m = el.textContent?.match(/^([^0-9]*)([\d,]+(?:\.\d+)?)(.*)$/)
  if (!m) return
  const [, pre, num, post] = m
  const target = parseFloat(num.replace(/,/g, '')), dec = num.includes('.') ? num.split('.')[1].length : 0
  const t0 = performance.now(), dur = 900
  const step = (t: number) => {
    const f = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - f, 3)
    el.textContent = pre + (target * e).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + post
    if (f < 1) requestAnimationFrame(step)
    else el.textContent = pre + num + post
  }
  requestAnimationFrame(step)
}

type Item = { label: string; sub: string; kind: string; page: string; arg?: string }

/** Ctrl+K command palette searching pages, areas, products, technologies, tools, papers, datasets, projects */
export function CommandPalette({ open, onClose, go, pages }: { open: boolean; onClose: () => void; go: (id: string, sub?: string) => void; pages: { id: string; label: string }[] }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inp = useRef<HTMLInputElement>(null)
  const items = useMemo<Item[]>(() => [
    ...pages.map((p) => ({ label: p.label, sub: 'Page', kind: 'Page', page: p.id })),
    ...R.areas.map((a) => ({ label: a.name, sub: a.site_note.slice(0, 80), kind: 'Project area', page: 'projects', arg: a.id })),
    ...R.products.map((p) => ({ label: p.name, sub: p.what.slice(0, 80), kind: 'Product', page: 'build' })),
    ...R.tech.map((t) => ({ label: t.name, sub: t.what.slice(0, 80), kind: 'Technology', page: 'tech', arg: t.id })),
    ...R.sites.map((s) => ({ label: s.name, sub: s.client, kind: 'PFEPL project', page: 'services' })),
    ...R.tools.map((t) => ({ label: t.name, sub: t.function.slice(0, 80), kind: 'Tool', page: 'tools', arg: t.name })),
    ...R.papers.map((p) => ({ label: p.title, sub: `${p.authors} · ${p.year}`, kind: 'Paper', page: 'refs', arg: p.title.split(' ').slice(0, 4).join(' ') })),
    ...R.datasets.map((d) => ({ label: d.name, sub: d.source_org, kind: 'Dataset', page: 'data', arg: 'explorer' })),
  ], [pages])
  const res = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean)
    const r = w.length ? items.filter((i) => w.every((x) => (i.label + ' ' + i.sub + ' ' + i.kind).toLowerCase().includes(x))) : items.slice(0, 14)
    return r.slice(0, 40)
  }, [q, items])
  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => inp.current?.focus(), 30) } }, [open])
  useEffect(() => setSel(0), [q])
  if (!open) return null
  const pick = (i: Item) => { onClose(); go(i.page, i.arg) }
  return (
    <div className="cp-back" onClick={onClose}>
      <div className="cp" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
        if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(res.length - 1, s + 1)) }
        if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
        if (e.key === 'Enter' && res[sel]) pick(res[sel])
      }}>
        <div className="cp-in"><Icon n="search" /><input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages, projects, technologies, tools, papers, datasets…" /><kbd>esc</kbd></div>
        <div className="cp-list">
          {res.map((r, i) => (
            <button key={r.kind + r.label + i} className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => pick(r)}>
              <span className="cp-kind">{r.kind}</span><span className="cp-lab">{r.label}</span><span className="cp-sub">{r.sub}</span>
            </button>
          ))}
          {!res.length && <div className="empty">Nothing found</div>}
        </div>
      </div>
    </div>
  )
}
