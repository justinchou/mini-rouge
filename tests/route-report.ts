// 在隔离 API 容器中单独执行，沿服务端动作重放前端场景和寻路，输出可供人工复核的分章指标。
import assert from 'node:assert/strict'
import { advance, initialAccount } from '../server/engine'
import { distance, pathTo } from '../src/path'
import { createWorld, type World } from '../src/world'
import type { Pos } from '../shared/game'
import type { Story } from '../shared/journey'
import {
  Route,
  chapterOne,
  ridge,
  district,
  capital,
  conclude,
  investigate,
  relay,
  orders,
  roles
} from './route-play'

// 只测地形和行走路线，天空材质不渲染。
Object.assign(globalThis, {
  document: {
    createElement: () => ({
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {},
        strokeRect() {},
        fillText() {}
      })
    })
  }
})

function walk(r: Route) {
  const s = initialAccount()
  const travel: Record<string, { distance: number; seconds: number }> = {}
  let w: World | undefined
  let at: Pos = { x: 0, z: 0 }
  try {
    for (const [i, command] of r.actions.entries()) {
      const step = r.steps[i]
      const t = (travel[step.chapter] ??= { distance: 0, seconds: 0 })
      const old = structuredClone(s)
      const action = { ...command }
      if (action.type === 'interact') {
        if (!w) {
          w = createWorld(s.map, 'explore', s.room, s)
          at = s.position ?? w.entries?.[s.entry] ?? w.spawn
        }
        const p = w.points.find((p) => p.id === action.id)
        const progress =
          i + 1 + ' ' + step.chapter + ' ' + step.map + ' ' + action.id + ' ' + JSON.stringify(at)
        assert.ok(p, progress)
        if (distance(at, p) > 2.5) {
          let path = pathTo(at, p, w.canWalk, 1.72)
          if (!path.length) path = pathTo(at, p, w.canWalk, 2.45)
          assert.ok(path.length, progress)
          for (const [j, next] of path.entries()) {
            const d = distance(at, next)
            t.distance += d
            t.seconds += d / (path.length - j > 2 ? 4.6 : 2.12)
            at = next
          }
        }
        assert.ok(distance(at, p) <= 2.5, progress)
        action.position = { x: +at.x.toFixed(2), z: +at.z.toFixed(2) }
      }
      advance(s, action)
      if (w) {
        if (
          s.map !== old.map ||
          s.flags.summitVillage !== old.flags.summitVillage ||
          s.plays !== old.plays ||
          (s.position === null && (old.position !== null || s.entry !== old.entry))
        ) {
          w.dispose()
          w = undefined
        } else {
          w.syncState?.(s, old, action)
          w.update(0.1, i)
        }
      }
    }
    assert.deepEqual(s.journey, r.state.journey)
    return Object.entries(r.stats).map(([chapter, t]) => ({
      chapter,
      ...t,
      distance: Math.round(travel[chapter].distance),
      seconds: Math.round(travel[chapter].seconds)
    }))
  } finally {
    w?.dispose()
  }
}

for (const [i, [a, b]] of orders.entries()) {
  const r = new Route()
  const role = roles[i % 4]
  const story: Story = (['road', 'tide', 'watch'] as const)[i % 3]
  const core = story === 'road' || (story === 'watch' && i === 2) ? 'ferry' : 'relay'
  chapterOne(r, role)
  ridge(r, !!(i % 2))
  district(r, a, !!(i % 2))
  district(r, b, !(i % 2))
  capital(r, core)
  conclude(r, story)
  console.log('MAIN ' + JSON.stringify({ role, a, b, core, story, stats: walk(r) }))
  if (i < 3) {
    r.chapter = '再启程'
    r.act({ type: 'replay', story, node: 'finale' })
    investigate(r)
    relay(r, b)
    relay(r, a)
    conclude(r, 'chorus')
    console.log('EXTRA ' + JSON.stringify({ story, stats: walk(r).slice(6) }))
    if (!i)
      for (const [n, action] of r.actions.entries())
        console.log('STEP ' + JSON.stringify({ n: n + 1, ...r.steps[n], action }))
  }
}
