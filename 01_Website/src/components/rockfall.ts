// Simplified 2D ballistic rockfall model used for the teaching simulator.
// NOT a substitute for RocFall / RAMMS: restitution values are generic, terrain is a plane + flat bench.

export type RockParams = {
  slopeDeg: number; heightM: number; dia: number; capacityKJ: number
  barrierH: number; barrierDist: number; n: number; roughness: number
}
export type Traj = { pts: number[]; z: number; outcome: 'caught' | 'overtopped' | 'brokethrough' | 'stopped-before' | 'passed' ; eBarrier: number; hBarrier: number; stopX: number; maxSpeed: number }
export type Result = { trajs: Traj[]; toeX: number; barrierX: number; stats: { caught: number; overtopped: number; broke: number; before: number; passed: number; maxE: number; maxBounce: number; meanE: number } }

function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())

export function simulate(p: RockParams): Result {
  const r = rng(7)
  const th = (p.slopeDeg * Math.PI) / 180
  const tan = Math.tan(th), sin = Math.sin(th), cos = Math.cos(th)
  const H = p.heightM, toeX = H / tan, bx = toeX + p.barrierDist
  const rad = p.dia / 2, mass = (4 / 3) * Math.PI * rad ** 3 * 2600
  const g = 9.81, dt = 0.01
  const trajs: Traj[] = []
  const st = { caught: 0, overtopped: 0, broke: 0, before: 0, passed: 0, maxE: 0, maxBounce: 0, sumE: 0, nE: 0 }
  for (let i = 0; i < p.n; i++) {
    let x = 0.4 + r() * 0.6, y = H + rad + 0.05, vx = 0.3 + r() * 1.0, vy = 0
    const pts: number[] = []
    let outcome: Traj['outcome'] = 'passed', eB = 0, hB = 0, stopped = false, maxV = 0
    let passedBarrier = false
    for (let k = 0; k < 6000 && !stopped; k++) {
      const px = x
      vy -= g * dt
      x += vx * dt; y += vy * dt
      // ground contact
      let nx = 0, ny = 1, dist: number
      if (x < toeX) { nx = sin; ny = cos; dist = (y - (H - x * tan)) * cos } else dist = y
      if (x < 0) { dist = y - H }
      if (dist <= rad) {
        const jit = gauss(r) * (p.roughness * Math.PI) / 180
        const c = Math.cos(jit), s = Math.sin(jit)
        const rx = nx * c - ny * s, ry = nx * s + ny * c
        const vn = vx * rx + vy * ry
        if (vn < 0) {
          const onSlope = x < toeX
          const en = onSlope ? 0.45 : 0.3, et = onSlope ? 0.82 : 0.7
          const tx = vx - vn * rx, ty = vy - vn * ry
          vx = -en * vn * rx + et * tx; vy = -en * vn * ry + et * ty
        }
        if (x < toeX) { y += (rad - dist) / cos } else y = rad
        if (x >= toeX && Math.hypot(vx, vy) < 0.35) stopped = true
      }
      const sp = Math.hypot(vx, vy)
      maxV = Math.max(maxV, sp)
      // barrier crossing
      if (!passedBarrier && px < bx && x >= bx) {
        passedBarrier = true
        const E = (0.5 * mass * sp * sp) / 1000
        eB = E; hB = Math.max(0, y - rad)
        st.maxBounce = Math.max(st.maxBounce, y)
        st.maxE = Math.max(st.maxE, E); st.sumE += E; st.nE++
        if (y - rad > p.barrierH) { outcome = 'overtopped'; st.overtopped++ }
        else if (E <= p.capacityKJ) { outcome = 'caught'; st.caught++; stopped = true; x = bx - 0.05; vx = vy = 0 }
        else { outcome = 'brokethrough'; st.broke++; const f = Math.sqrt(Math.max(0.05, 1 - p.capacityKJ / E)); vx *= f; vy *= f }
      }
      if (k % 3 === 0) pts.push(x, y)
      if (x > bx + 60) stopped = true
    }
    if (!passedBarrier) { outcome = 'stopped-before'; st.before++ }
    pts.push(x, y)
    trajs.push({ pts, z: (r() - 0.5) * 24, outcome, eBarrier: eB, hBarrier: hB, stopX: x, maxSpeed: maxV })
  }
  st.passed = st.overtopped + st.broke
  return { trajs, toeX, barrierX: bx, stats: { caught: st.caught, overtopped: st.overtopped, broke: st.broke, before: st.before, passed: st.passed, maxE: st.maxE, maxBounce: st.maxBounce, meanE: st.nE ? st.sumE / st.nE : 0 } }
}
