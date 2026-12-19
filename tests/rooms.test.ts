import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { advance, initialState } from '../server/engine'
import { join } from '../server/party'
import { objective, visible, POINTS, type GameState, type Pos } from '../shared/game'
import { ROOM_IDS, ROOM_ITEMS, roomMap, mailQuest } from '../shared/rooms'
import { createWorld, type World } from '../src/world'
import { pathTo, distance } from '../src/path'

const interact = (s: GameState, id: string) => advance(s, { type: 'interact', id })
const choose = (s: GameState, id: string) => advance(s, { type: 'choose', id })
const close = (s: GameState) => advance(s, { type: 'close' })

test('八处室内均独立载入，进出、重连保持原屋，屋内外操作互斥', () => {
  assert.equal(ROOM_IDS.length, 8)
  for (const room of ROOM_IDS) {
    const s = initialState()
    s.map = roomMap(room)
    const door = room + 'Door',
      exit = room + 'Exit'
    const outside = Object.keys(POINTS).filter((id) => visible(s, id))
    assert.ok(outside.includes(door))
    assert.equal(visible(s, exit), false)
    assert.throws(() => interact(s, Object.keys(ROOM_ITEMS[room])[0]))
    advance(s, { type: 'interact', id: door, position: { x: -2, z: 6 } })
    assert.equal(s.room, room)
    assert.equal(s.position, null)
    assert.ok(!outside.some((id) => visible(s, id)))
    assert.throws(() => interact(s, s.map === 'mill' ? 'sluice' : 'elder'))
    advance(s, { type: 'save', position: { x: -0.5, z: 1.58 } })
    const next: GameState = JSON.parse(JSON.stringify(s))
    assert.equal(next.room, room)
    assert.deepEqual(next.position, { x: -0.5, z: 1.58 })
    assert.ok(objective(next).ids.every((id) => visible(next, id)))
    for (const id of Object.keys(ROOM_ITEMS[room])) {
      interact(next, id)
      assert.ok(next.panel?.text, room + ' ' + id)
      advance(next, { type: next.panel.canClose ? 'close' : 'next' })
    }
    interact(next, exit)
    assert.equal(next.room, undefined)
    assert.equal(next.entry, door)
    assert.equal(next.position, null)
    assert.ok(visible(next, door))
  }
})

test('月麦粉旧档先交付后回访，奖励只发一次', () => {
  const s = initialState()
  s.flags.flour = true
  s.items.flour = 1
  interact(s, 'bakerDoor')
  interact(s, 'baker')
  assert.equal(s.items.flour, undefined)
  assert.equal(s.items.herb, 6)
  assert.equal(s.gold, 50)
  const saved: GameState = JSON.parse(JSON.stringify(s))
  advance(saved, { type: 'next' })
  interact(saved, 'bakerExit')
  interact(saved, 'bakerDoor')
  interact(saved, 'baker')
  assert.match(saved.panel!.text, /早餐/)
  assert.deepEqual(saved.items, s.items)
  assert.equal(saved.gold, s.gold)
})

test('试衣镜按职业对比装备，试穿、换人和取消不扣钱、不改装备', () => {
  const s = initialState('mage')
  join(s, 'hero')
  const before = structuredClone(s.party)
  interact(s, 'shopDoor')
  interact(s, 'mirror')
  choose(s, 'staff')
  assert.equal(s.panel!.preview, 'staff')
  assert.match(s.panel!.text, /攻击 13 → 19/)
  choose(s, 'switch')
  choose(s, 'cape')
  assert.equal(s.panel!.preview, 'cape')
  assert.match(s.panel!.text, /防御 3 → 7/)
  choose(s, 'cancel')
  assert.equal(s.panel, null)
  assert.deepEqual(before, s.party)
  interact(s, 'shop')
  assert.throws(() => advance(s, { type: 'buy', id: 'staff' }))
  assert.equal(s.gold, 10)
  advance(s, { type: 'buy', id: 'herb' })
  assert.equal(s.gold, 5)
  assert.equal(s.items.herb, 4)
})

test('两声呼唤、三声回应可试听，送信和回访不影响主线', () => {
  const s = initialState()
  interact(s, 'postDoor')
  interact(s, 'mailbag')
  choose(s, 'take')
  close(s)
  assert.deepEqual(objective(s).ids, ['postExit'])
  assert.match(objective(s).text, /钟匠小屋/)
  interact(s, 'postExit')
  interact(s, 'chimeDoor')
  assert.deepEqual(objective(s).ids, ['letterTray'])
  interact(s, 'sampleBell')
  choose(s, 'call')
  assert.equal(s.panel!.cue, 'call')
  assert.match(s.panel!.text, /两声/)
  choose(s, 'answer')
  assert.equal(s.panel!.cue, 'answer')
  assert.match(s.panel!.text, /三声/)
  close(s)
  interact(s, 'letterTray')
  choose(s, 'deliver')
  assert.ok(mailQuest(s).done)
  close(s)
  interact(s, 'letterTray')
  assert.equal(s.panel!.choices.length, 0)
  close(s)
  interact(s, 'chimeExit')
  assert.deepEqual(objective(s).ids, ['elder'])
})

test('旅人之家仅与在队角色交谈，主角重开后回到广场', () => {
  const s = initialState('ranger')
  interact(s, 'innDoor')
  interact(s, 'hearth')
  assert.equal(s.panel!.choices.length, 0)
  close(s)
  join(s, 'hero')
  interact(s, 'hearth')
  assert.deepEqual(s.panel!.choices, [{ id: 'hero', label: '雷恩' }])
  choose(s, 'hero')
  assert.match(s.panel!.text, /雷恩/)
  close(s)
  advance(s, { type: 'restart', name: '秋禾', role: 'healer' })
  assert.equal(s.room, undefined)
  assert.equal(s.entry, '')
})

test('机房和粮仓可提前探索，不提前完成主线', () => {
  const s = initialState()
  s.map = 'mill'
  interact(s, 'machineDoor')
  interact(s, 'gears')
  choose(s, 'plus')
  choose(s, 'plus')
  assert.equal(s.panel!.step, 0)
  close(s)
  interact(s, 'machineExit')
  interact(s, 'grainDoor')
  interact(s, 'pawMarks')
  close(s)
  interact(s, 'gnawed')
  close(s)
  interact(s, 'grainExit')
  assert.equal(s.puzzle.wheel, undefined)
  for (const flag of ['rat', 'sluice', 'wheel', 'mage', 'armor']) assert.ok(!s.flags[flag])
  assert.deepEqual(objective(s).ids, ['mage'])
})

test('Blender 陈设包含八个不同的室内模型', async () => {
  const glb = await readFile('public/models/rooms.glb')
  const model = await new GLTFLoader().parseAsync(new Uint8Array(glb).buffer, '')
  for (const room of ROOM_IDS) assert.ok(model.scene.getObjectByName(room), room)
})

function walkTo(w: World, from: Pos, id: string) {
  const p = w.points.find((p) => p.id === id)!
  if (distance(from, p) < 2.28) return from
  const path = pathTo(from, p, w.canWalk, 1.72)
  assert.ok(path.length, id + ' 无法寻路')
  let previous = from
  for (const step of path) {
    assert.ok(w.canWalk(step.x, step.z))
    assert.ok(w.canWalk((previous.x + step.x) / 2, (previous.z + step.z) / 2), id + ' 路径穿过障碍')
    previous = step
  }
  return previous
}

test('从出生点自动寻路到八扇门，室内可依次操作并走回门外', () => {
  // 三维场景中唯一依赖 DOM 的部分是光晕贴图。
  Object.assign(globalThis, {
    document: {
      createElement: () => ({
        getContext: () => ({
          createRadialGradient: () => ({ addColorStop() {} }),
          fillRect() {}
        })
      })
    }
  })
  try {
    for (const map of ['village', 'mill'] as const) {
      const w = createWorld(map, 'explore')
      try {
        let from = w.spawn
        for (const id of ROOM_IDS.filter((id) => roomMap(id) === map)) {
          walkTo(w, from, id + 'Door')
          const inside = createWorld(map, 'explore', id)
          try {
            let at = inside.spawn
            assert.ok(inside.canWalk(at.x, at.z))
            for (const point of [...Object.keys(ROOM_ITEMS[id]), id + 'Exit']) at = walkTo(inside, at, point)
          } finally {
            inside.dispose()
          }
          from = w.entries[id + 'Door']
          assert.ok(w.canWalk(from.x, from.z), id + ' 门外被遮挡')
        }
        walkTo(w, from, map === 'village' ? 'forestExit' : 'millBack')
        if (map === 'mill') {
          assert.ok(w.canWalk(-0.84, -8.2))
          assert.ok(!w.canWalk(1, -8.2))
        }
      } finally {
        w.dispose()
      }
    }
  } finally {
    Reflect.deleteProperty(globalThis, 'document')
  }
})
