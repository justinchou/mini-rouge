import type { Pos } from '../shared/game'

export function distance(a: Pos, b: Pos) {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

// 搜索可走的路径，处理桥、转角和交互目标本身的碰撞体。
export function pathTo(from: Pos, to: Pos, walk: (x: number, z: number) => boolean, stop: number): Pos[] {
  if (distance(from, to) <= stop) return []
  const unit = 0.4,
    visited = new Set<number>()
  const queue = [{ ...from, prev: -1 }]
  const directions = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1]
  ]
  const key = (x: number, z: number) =>
    Math.round((x - from.x) / unit) * 10000 + Math.round((z - from.z) / unit)
  visited.add(key(from.x, from.z))
  for (let i = 0; i < queue.length && i < 35000; i++) {
    const point = queue[i]
    if (distance(to, point) <= stop) {
      const path: Pos[] = []
      for (let j = i; j > 0; j = queue[j].prev) path.push({ x: queue[j].x, z: queue[j].z })
      return path.reverse()
    }
    for (const [a, b] of directions) {
      const x = point.x + a * unit,
        z = point.z + b * unit
      const k = key(x, z)
      if (visited.has(k) || !walk(x, z) || !walk((point.x + x) / 2, (point.z + z) / 2)) continue
      if (a && b && (!walk(x, point.z) || !walk(point.x, z))) continue
      visited.add(k)
      queue.push({ x, z, prev: i })
    }
  }
  return []
}

// 记录最近几米的真实脚印，让队友按走过的距离排成一列。
export class PartyTrail {
  private points: Pos[] = []
  private spacing = 1.44

  start(at: Pos, walk: (x: number, z: number) => boolean) {
    this.points = [{ x: at.x, z: at.z }]
    // 读档时优先沿入口反方向排列，遇到窄道就选择可行的一侧。
    const count = Math.ceil((3 * this.spacing) / 0.09)
    for (const dir of [1, -1, 0, 2, -2, 3, -3, 4]) {
      const dx = Math.sin((dir * Math.PI) / 4),
        dz = Math.cos((dir * Math.PI) / 4)
      const line = [this.points[0]]
      for (let i = 1; i <= count; i++) {
        const x = at.x + i * 0.09 * dx,
          z = at.z + i * 0.09 * dz
        if (!walk(x, z)) break
        line.push({ x, z })
      }
      if (line.length > this.points.length) this.points = line
      if (line.length === count + 1) break
    }
  }
  advance(at: Pos) {
    const prev = this.points[0]
    if (!prev || distance(at, prev) < 1e-5) return
    this.points.unshift({ x: at.x, z: at.z })
    let len = 0
    for (let i = 1; i < this.points.length; i++) {
      len += distance(this.points[i - 1], this.points[i])
      if (len >= 3 * this.spacing) {
        this.points.length = i + 1
        break
      }
    }
  }
  // 急转折返时让同伴从足迹侧面让行。狭窄处没有落脚点，等队首通过再跟上。
  formation(size: number, walk: (x: number, z: number) => boolean) {
    const line: (Pos | undefined)[] = [this.points[0]]
    for (let i = 1; i < size; i++) {
      const at = this.behind(i)
      const gap = (mark: Pos) =>
        line.reduce<number>((d, p) => (p ? Math.min(d, distance(p, mark)) : d), Infinity)
      const d = gap(at)
      if (d >= 1.05 && walk(at.x, at.z)) {
        line.push(at)
        continue
      }
      const ahead = this.behind(i - 0.21)
      const yaw = Math.atan2(ahead.x - at.x, ahead.z - at.z)
      const step = Math.sqrt(Math.max(0, 1.05 ** 2 - d ** 2))
      let spot: Pos | undefined
      for (const sign of [1, -1]) {
        const x = at.x + sign * step * Math.cos(yaw),
          z = at.z - sign * step * Math.sin(yaw)
        if (gap({ x, z }) < 0.9) continue
        if ([0.25, 0.5, 0.75, 1].every((t) => walk(at.x + (x - at.x) * t, at.z + (z - at.z) * t))) {
          spot = { x, z }
          break
        }
      }
      line.push(spot)
    }
    return line
  }
  behind(slot: number): Pos {
    if (!slot) return this.points[0]
    let left = slot * this.spacing
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1],
        b = this.points[i]
      const d = distance(a, b)
      if (d >= left) return { x: a.x + ((b.x - a.x) * left) / d, z: a.z + ((b.z - a.z) * left) / d }
      left -= d
    }
    return this.points.at(-1)!
  }
}
