import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { npcCast, npcIds, createNpc, isNpc, poseNpc } from '../src/models/npc'
import { type GameState, type MapId, POINTS, ROLES } from '../shared/game'
import { landPoints } from '../shared/lands'
import { recruit } from '../shared/roles'
import { FIGHTS } from '../shared/balance'
import { initialState } from '../server/journey'
import { actor } from '../server/party'

function frame(g: T.Group, move: string) {
  poseNpc(g, move, 0.473, 1.131)
  g.updateMatrixWorld(true)
  const values: number[] = []
  g.traverse((n) => {
    values.push(...n.matrixWorld.elements, Number(n.visible))
  })
  assert.ok(values.every(Number.isFinite))
  return values
}
function check(g: T.Group) {
  let count = 0
  for (const n of g.children) {
    if (!(n instanceof T.SkinnedMesh)) continue
    const geo = n.geometry as T.BufferGeometry
    count += geo.index!.count / 3
    for (const a of Object.values(geo.attributes)) assert.ok(a.array.every(Number.isFinite))
    assert.ok(geo.index!.array.every((x) => x < geo.attributes.position.count))
    assert.ok(geo.attributes.skinIndex.array.every((x: number) => x < n.skeleton.bones.length))
  }
  return count
}
for (const id of npcIds)
  test(id + ' · 远近两档独立骨架及站、走、答话、工作复位', () => {
    const near = createNpc(id, { kind: id, id, quality: 'near' }),
      field = createNpc(id)
    const high = check(near),
      low = check(field)
    assert.ok(high > low * 1.6 && low < 31000, id + ' ' + high + '/' + low)
    for (const key of [
      'Root',
      'Tool',
      'Head',
      'Jaw',
      'GripL',
      'EyeR',
      'LidL',
      'BrowR',
      'ElbowL',
      'Finger0L',
      'Tip4R',
      'KneeL',
      'BootR'
    ]) {
      assert.ok(field.getObjectByName(key), key)
      assert.notEqual(field.getObjectByName(key), near.getObjectByName(key))
    }
    const idle = frame(field, 'Idle')
    const before = frame(near, 'Idle')
    for (const key of ['Talk', 'Work', 'Walk', 'Sit', 'Bed']) {
      const pose = frame(field, key)
      assert.notDeepEqual(pose, idle)
      assert.deepEqual(frame(field, 'Idle'), idle)
      assert.deepEqual(frame(field, key), pose)
    }
    assert.deepEqual(frame(near, 'Idle'), before)
  })
function state(map: MapId, flags: string[] = []): GameState {
  return {
    ...initialState(),
    map,
    party: [actor('hero'), actor('mage'), actor('healer'), actor('ranger')],
    flags: { dawn: true, ridgeOpen: true, ...Object.fromEntries(flags.map((key) => [key, true])) },
    journey: {
      visited: [map],
      nodes: [],
      regions: ['harbor', 'grove'],
      choices: { harbor: 'ship', grove: 'post' },
      relays: []
    }
  }
}
function people(s: GameState) {
  const persons = npcCast(s, landPoints(s.map))
  assert.equal(new Set(persons.map((p) => p.id)).size, persons.length)
  for (const p of persons) assert.ok(isNpc(p.variant))
  return persons
}
test('真实职业、敌人、鸟、商铺门和设备不命中人物模型', () => {
  const kinds = Object.values(FIGHTS).flatMap((f) => f.pack.map(([id]) => id))
  const props = Object.values(POINTS)
    .filter((p) => p.kind !== 'npc' && p.kind !== 'shop')
    .map((p) => p.id)
  for (const id of [
    ...kinds,
    ...props,
    ...Object.keys(ROLES),
    'net',
    'ridgeBirds',
    'constructor',
    '__proto__'
  ])
    assert.equal(isNpc(id), false, id)
  for (const id of Object.keys(ROLES)) {
    const s = state('forest')
    s.party.sort((a, b) => Number(b.id === id) - Number(a.id === id))
    const seats = [id, recruit(s, 'net'), recruit(s, 'mage'), recruit(s, 'healer')]
    assert.equal(new Set(seats).size, 4)
    assert.ok(!seats.some(isNpc))
  }
})
test('晨曦村室内、早餐、铜片记忆的五岁小孩与奶奶分开复原', () => {
  const s = state('village')
  const marks = ['elder', 'shop', 'gate', 'baker', 'ridgeBreakfast'].map((id) => ({ id, x: 0, z: 0 }))
  const ids = () => npcCast(s, marks).map((p) => p.id)
  assert.deepEqual(ids(), ['elder', 'gate', 'baker'])
  s.room = 'shop'
  assert.deepEqual(ids(), ['shop'])
  s.room = 'chime'
  assert.deepEqual(ids(), ['chime'])
  delete s.room
  s.flags.dawn = false
  s.panel = { point: 'seal', step: 3 } as GameState['panel']
  assert.deepEqual(ids(), ['elder', 'gate', 'chime', 'childhood:hero'])
  s.panel!.step = 7
  assert.deepEqual(ids(), ['elder', 'gate'])
})
test('林海四人按高低索和进度上筐、换乘、读档及撤离', () => {
  const s = state('grove', ['groveSafe', 'groveSisters', 'groveBed'])
  const ids = (anchor: string) =>
    people(s)
      .filter((p) => p.anchor === anchor)
      .map((p) => p.id)
  assert.deepEqual(ids('GroveHighSeat'), ['groveElder', 'groveYounger'])
  assert.deepEqual(ids('GroveLowSeat'), ['groveCoal'])
  s.battle = { id: 'groveRescue', field: { high: 2, low: 0, progress: 2 } } as GameState['battle']
  const reset = structuredClone(s)
  assert.deepEqual(ids('GroveLowSeat'), ['groveTao'])
  assert.deepEqual(ids('GroveHighSeat'), [])
  assert.equal(people(s).length, 5)
  assert.ok(people(s).some((p) => p.id === 'groveQing'))
  Object.assign(s.battle!.field!, { low: 2, high: 1, progress: 1 })
  assert.deepEqual(ids('GroveLowSeat'), [])
  assert.deepEqual(ids('GroveHighSeat'), ['groveElder', 'groveYounger'])
  assert.equal(people(reset).find((p) => p.id === 'groveTao')!.move, 'Sit')
  s.battle = null
  s.flags.groveRescue = true
  assert.equal(people(s).filter((p) => p.anchor).length, 0)
})
test('盐原迁徙返回、帐内惯用手及闻砚两把钳口', () => {
  const s = state('salt', ['saltCups', 'saltChop', 'saltHat', 'saltWind'])
  s.entry = 'saltLan'
  assert.equal(people(s).find((p) => p.id === 'saltJi')!.yaw, 0)
  assert.equal(people(s).find((p) => p.id === 'saltLiang')!.move, 'Bare')
  s.entry = ''
  s.journey!.choices.salt = 'roam'
  assert.deepEqual(
    people(s)
      .filter((p) => p.point === 'saltFamily')
      .map((p) => p.id),
    ['saltLiang', 'saltJi', 'saltLan']
  )
  const w = createNpc('capitalWen')
  frame(w, 'Cut')
  assert.ok(!w.getObjectByName('Pot')!.visible && !w.getObjectByName('Weld')!.visible)
  frame(w, 'Splice')
  assert.ok(w.getObjectByName('Weld')!.visible)
  frame(w, 'Idle')
  assert.ok(w.getObjectByName('Pot')!.visible && !w.getObjectByName('Pliers')!.visible)
})
test('终章战斗按两地接应顺序和实际接力而非固定队列入场', () => {
  const s = state('summit')
  s.journey!.regions.push('salt')
  s.journey!.choices.salt = 'roam'
  s.puzzle.summitFirst = 3
  s.puzzle.summitSecond = 2
  s.battle = { id: 'summitRoad' } as GameState['battle']
  const ids = () => people(s).map((p) => p.id)
  assert.deepEqual(ids(), ['saltShuo', 'groveQing'])
  s.journey!.relays = ['grove', 'harbor']
  s.battle = { id: 'chorusDrum' } as GameState['battle']
  assert.deepEqual(ids(), ['groveQing', 'harborLan'])
})

test('终章只接纳已结识者，进村后移除路上的接应队伍', () => {
  const s = state('summit', ['summitRoll', 'summitBeam'])
  s.journey!.finale = 'road'
  const ids = () => people(s).map((p) => p.id)
  assert.ok(ids().includes('harborLan') && ids().includes('groveQing') && !ids().includes('saltShuo'))
  s.journey!.regions.push('salt')
  assert.ok(!ids().includes('saltShuo'))
  s.journey!.choices.salt = 'station'
  assert.ok(ids().includes('saltShuo'))
  s.flags.summitVillage = true
  assert.deepEqual(ids(), ['ridgeCourier', 'baker'])
  s.flags.summitPalm = true
  assert.equal(people(s)[0].point, 'summitDoor')
})
test('闻砚根据钳片页次开合长柄，未进林海时保持值班人匿名，徽牌复原才出现照月', () => {
  const s = state('capital', ['capitalKeeper', 'capitalWall', 'capitalLock'])
  s.panel = { point: 'capitalShears', step: 2 } as GameState['panel']
  const wen = () => people(s).find((p) => p.id === 'capitalWen')!
  assert.equal(wen().move, 'Cut')
  assert.ok(people(s).some((p) => p.id === 'groveCen'))
  s.journey!.regions = ['harbor', 'salt']
  assert.ok(people(s).some((p) => p.id === 'capitalRelief'))
  assert.ok(!people(s).some((p) => p.id === 'groveCen'))
  s.panel!.step = 3
  assert.equal(wen().move, 'Splice')
  const g = createNpc('capitalWen')
  const clip = frame(g, 'Cut')
  poseNpc(g, 'Cut', 0, 0.432)
  const opening = g.getObjectByName('BladeR')!.rotation.z
  poseNpc(g, 'Cut', 0.52, 0.432)
  assert.notEqual(g.getObjectByName('BladeR')!.rotation.z, opening)
  frame(g, 'Idle')
  assert.deepEqual(frame(g, 'Cut'), clip)
  s.panel!.point = 'capitalTrack'
  assert.ok(!people(s).some((p) => p.id === 'capitalMoon'))
  s.flags.capitalOrder = true
  assert.ok(people(s).some((p) => p.id === 'capitalMoon'))
})
test('王城花盆在交给孩子、搬去试窗、留在南窗和复玩接球之间互斥', () => {
  const s = state('capital', ['capitalKeeper', 'capitalWall', 'capitalLock', 'capitalGuardian'])
  const child = () => people(s).find((p) => p.id === 'capitalChild')!
  assert.equal(child().point, 'capitalCatch')
  s.flags.capitalPot = true
  assert.equal(child().move, 'Carry')
  assert.equal(people(s).find((p) => p.id === 'capitalWen')!.move, 'Empty')
  const g = createNpc(child().variant)
  frame(g, 'Carry')
  assert.ok(g.getObjectByName('Pot')!.visible && !g.getObjectByName('Prop')!.visible)
  for (const point of ['capitalSun', 'capitalShaft', 'capitalWindow']) {
    s.panel = { point } as GameState['panel']
    frame(g, child().move)
    assert.ok(!g.getObjectByName('Pot')!.visible && !g.getObjectByName('Prop')!.visible)
  }
  s.panel = null
  s.flags.capitalFlower = true
  assert.equal(child().move, 'Empty')
  s.panel = { point: 'capitalCatch' } as GameState['panel']
  assert.equal(child().point, 'capitalCatch')
})
test('阿谷换驿站和护车时脱下信件，载具复位后恢复', () => {
  const s = state('ridge')
  const courier = () => people(s).find((p) => p.id === 'ridgeCourier')!
  assert.equal(courier().point, 'ridgeCourier')
  s.flags.ridgeLadder = true
  assert.equal(courier().point, 'ridgeFire')
  s.flags.ridgeBell = true
  assert.equal(courier().point, 'ridgeCable')
  s.battle = { id: 'ridgeEscort' } as GameState['battle']
  assert.equal(courier().anchor, 'MailCoach')
  const g = createNpc(courier().variant)
  frame(g, courier().move)
  assert.ok(g.getObjectByName('RouteFlag')!.visible && !g.getObjectByName('Prop')!.visible)
  s.battle = null
  s.flags.ridgeEscort = true
  frame(g, courier().move)
  assert.ok(!g.getObjectByName('RouteFlag')!.visible && g.getObjectByName('Prop')!.visible)
  assert.equal(courier().point, 'ridgeSeat')
})
