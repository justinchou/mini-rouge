import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pathTo, distance } from '../src/path'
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
