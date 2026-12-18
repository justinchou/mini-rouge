import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pathTo, distance, PartyTrail } from '../src/path'
test('path follows the only opening in a wall', () => {
  const from = { x: 0, z: 0 },
    to = { x: 6, z: 1 }
  const walk = (x: number, z: number) => Math.abs(x) < 10 && Math.abs(z) < 8 && (x < 2 || x > 4 || z > 4)
  const p = pathTo(from, to, walk, 0.45)
  assert.ok(p.some(({ z }) => z > 4))
  assert.ok(p.every(({ x, z }) => walk(x, z)))
  assert.ok(distance(p.at(-1)!, to) <= 0.45)
  assert.deepEqual(
    pathTo(from, to, (x, z) => walk(x, z) && z < 3, 0.45),
    []
  )
})

test('保存点落在半格边界时寻路仍然连通', () => {
  const start = { x: 8.31, z: 1.8 }
  const target = { x: 0, z: -14.7 }
  const walk = (x: number, z: number) =>
    Math.abs(x) <= 11.44 && Math.abs(z) <= 15.61 && (z >= 0.34 || z <= -5.34 || Math.abs(x) < 1.19)
  const path = pathTo(start, target, walk, 1.72)
  assert.ok(path.length > 0)
  assert.ok(distance(path.at(-1)!, target) <= 1.72)
})
test('四人队伍沿拐角的足迹前进，不穿过墙角', () => {
  const trail = new PartyTrail()
  const walk = (x: number, z: number) => Math.abs(z) < 0.09 || Math.abs(x) < 0.09
  trail.start({ x: 0, z: 2 }, walk)
  for (let i = 1; i <= 80; i++) {
    trail.advance({ x: Math.max(0, (i - 40) / 20), z: Math.max(0, (40 - i) / 20) })
    for (const slot of [1, 2, 3]) {
      const { x, z } = trail.behind(slot)
      assert.ok(walk(x, z))
    }
  }
  assert.ok(distance(trail.behind(3), { x: 0, z: 1.24 }) < 0.001)
})
