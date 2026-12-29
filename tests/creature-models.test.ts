import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import * as T from 'three'
import { FIGHTS } from '../shared/balance'
import { createEnemy, isCreature, poseCreature } from '../src/world/creatures'

const cast = Object.entries(FIGHTS)
  .flatMap(([id, fight]) => fight.pack.map(([kind, name], i) => ({ id: id + i, kind, name })))
  .filter((m) => m.kind !== 'dragon')
const moves: Record<string, string[]> = {
  snowbird: ['dive', 'peck'],
  riveter: ['pry', 'ram'],
  bridgeGuard: ['swing', 'retract', 'gust', 'answer'],
  sailCrab: ['furl', 'taut'],
  winchBuoy: ['hook', 'bowWave', 'sternWave', 'rewind'],
  lynx: ['crouch', 'pounce'],
  craneArm: ['highSweep', 'lowSweep'],
  pulley: ['jam'],
  packBeast: ['rush', 'shelter'],
  saltClaw: ['claw', 'sand'],
  sluiceBeast: ['paw', 'pressure', 'flood'],
  echoShaft: ['stamp'],
  driveBelt: ['sweep', 'tighten'],
  sealKeeper: ['bash', 'snuff', 'shake'],
  ferryWinch: ['wash', 'unwind', 'crash'],
  tideGate: ['echo', 'wave', 'chain'],
  replyDrum: ['steal', 'crosswind', 'rock'],
  frostLamp: ['wind', 'snow', 'ice'],
  bellRig: ['slice', 'hook']
}

function inspect(group: T.Group) {
  const meshes = group.children.filter((c) => c instanceof T.SkinnedMesh)
  assert.equal(meshes.length, 1)
  const { geometry, skeleton } = meshes[0]
  assert.equal(skeleton.bones.length, new Set(skeleton.bones.map((b: T.Bone) => b.name)).size)
  for (const attr of Object.values((geometry as T.BufferGeometry).attributes))
    assert.ok(attr.array.every(Number.isFinite), attr.name)
  assert.ok(geometry.attributes.skinIndex.array.every((x: number) => x < skeleton.bones.length))
  assert.ok(geometry.index!.array.every((x: number) => x < geometry.attributes.position.count))
  const count = geometry.index!.count / 3
  return count
}

function signature(g: T.Group) {
  g.updateMatrixWorld(true)
  const data: string[] = []
  g.traverse((node) => {
    assert.ok(node.matrixWorld.elements.every(Number.isFinite))
    data.push(node.matrixWorld.elements.map((x) => x.toFixed(4)).join())
  })
  return data.join('/')
}
const shared = ['Ready', 'Attack', 'Charge', 'Recoil', 'Heavy', 'Guard', 'Fall', 'Blocked', 'Shift', 'Calm']
for (const { id, kind, name } of cast)
  test(name + ' · ' + id + ' 有独立模型、动作和可重复的击中位置', () => {
    assert.ok(isCreature(kind))
    const field = createEnemy(kind, { id, kind, quality: 'field' }),
      near = createEnemy(kind, { id, kind, quality: 'near' })
    const low = inspect(field),
      high = inspect(near)
    console.log(id, low, high)
    assert.ok(low < high * 0.81 && low < 55000)
    for (const part of ['Tip', 'Hit', 'Root']) {
      assert.ok(field.getObjectByName(part), part)
      assert.notEqual(field.getObjectByName(part), near.getObjectByName(part))
    }
    function at(key: string, p = 0.56) {
      poseCreature(field, kind, key, p, 1.07)
      return signature(field)
    }
    const idle = at('Idle')
    const initial = signature(near)
    for (const key of [...shared, ...(moves[kind] ?? [])]) {
      const hit = at(key)
      assert.ok(hit !== idle, key)
      at('Heavy', 0.32)
      assert.ok(hit === at(key), '倍速和跳过 ' + key)
      assert.ok(at('Idle') === idle, key)
    }
    assert.equal(new Set(shared.map((m) => at(m))).size, shared.length)
    assert.ok(signature(near) === initial)
  })
test('非战斗幼体和远古生物按个体构造，拒绝缺项', () => {
  for (const [kind, id] of [
    ['wolf', 'pup0'],
    ['snowbird', 'chick'],
    ['sailCrab', 'fry'],
    ['ancient', 'ancient']
  ]) {
    inspect(createEnemy(kind, { kind, id, quality: 'near' }))
  }
  assert.throws(() => createEnemy('???', { kind: '???', id: '?', quality: 'near' }))
  assert.ok(!isCreature('toString'))
})

test('潮闸上下两排闭合，驱动杆损坏与桥卫回铃可以同时恢复', () => {
  const gate = createEnemy('tideGate')
  const separation = (move: string, p: number) => {
    poseCreature(gate, 'tideGate', move, p, 0)
    const upper = gate.getObjectByName('Gate1')!.position.y,
      lower = gate.getObjectByName('Gate-1')!.position.y
    assert.ok(upper > 1 && lower > 0 && upper > lower)
    return upper - lower
  }
  assert.ok(separation('chain', 0.56) < separation('Idle', 0))
  const guard = createEnemy('bridgeGuard')
  const drive = guard.getObjectByName('Drive')!
  const elbow = guard.getObjectByName('Winch1')!
  poseCreature(guard, 'bridgeGuard', 'Idle', 0, 1, { broken: true, ally: true })
  assert.ok(drive.scale.y < 0.25)
  assert.ok(Math.abs(elbow.rotation.x) > 0.1)
  poseCreature(guard, 'bridgeGuard', 'Idle', 0, 1)
  assert.equal(drive.scale.y, 1)
  assert.equal(Math.abs(elbow.rotation.x), 0)
})

test('同种敌人在同一站姿下保有自己的配件与轮廓', () => {
  for (const kind of ['rat', 'ghost', 'watcher', 'snowbird', 'riveter']) {
    const variants = cast.filter((m) => m.kind === kind && m.id !== 'guard1')
    const geometry = variants.map((look) => {
      const model = createEnemy(look.kind, { ...look, quality: 'field' })
      return model.children.find((n) => n instanceof T.SkinnedMesh)!.geometry.attributes.position.array
    })
    for (let i = 0; i < geometry.length; i++)
      for (let j = i + 1; j < geometry.length; j++)
        assert.ok(
          geometry[i].length !== geometry[j].length ||
            geometry[i].some((v: number, k: number) => v !== geometry[j][k])
        )
  }
})
