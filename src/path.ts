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
  const key = (x: number, z: number) => Math.round(x / unit) * 10000 + Math.round(z / unit)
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
      if (visited.has(k) || !walk(x, z)) continue
      if (a && b && (!walk(x, point.z) || !walk(point.x, z))) continue
      visited.add(k)
      queue.push({ x, z, prev: i })
    }
  }
  return []
}
