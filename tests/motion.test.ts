import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Pawn } from '../src/actor'
import { Body } from '../src/motion/body'
import { combat, dragon } from '../src/motion/combat'
import { impactLevel } from '../src/motion/events'
import { Travel } from '../src/motion/travel'
import { tasks } from '../src/motion/tasks'
import { dressActor } from '../src/models'
import { actor } from '../server/party'
import { begin } from '../server/battle'
import { initialState } from '../server/engine'
import { type BattleEvent, type Role } from '../shared/game'
import { EXTRA_FIGHTS } from '../shared/balance'
import { extraSkills } from '../shared/combat'

async function body(kind: string) {
  const gltf = await new GLTFLoader().parseAsync(
    new Uint8Array(await readFile('public/models/' + kind + '.glb')).buffer,
    ''
  )
  const look = { kind, id: kind, lead: true, quality: 'field' as const }
  return new Body(dressActor(gltf.scene, look), look, gltf.animations)
}
const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']

for (const kind of roles) {
  test(kind + ' 的动作按绝对进度复现，职业攻击、道具和受力有独立剪影', async () => {
    const b = await body(kind)
    const signature = (key: string, p: number) => {
      combat(b, key, p)
      return ['Root', 'Torso', 'Head', 'GripL', 'GripR', 'WeaponTip', 'AnkleL', 'AnkleR']
        .flatMap((name) => {
          const pos = b.b[name].getWorldPosition(new T.Vector3())
          assert.ok(pos.toArray().every(Number.isFinite))
          return pos.toArray().map((n) => n.toFixed(4))
        })
        .join(',')
    }
    const variants = new Set<string>()
    const specials = {
      hero: ['Slash', 'Cover'],
      ranger: ['Arrow', 'Shoot', 'towArrow'],
      mage: ['Lightning', 'Spark'],
      healer: ['Glow', 'Prayer']
    }
    const moves = [
      'Attack',
      'Guard',
      'Hurt',
      'Heavy',
      'Blocked',
      'Fall',
      'Rise',
      'Item',
      'Untie',
      ...specials[kind]
    ]
    for (const move of moves) {
      const launch = signature(move, 0.36)
      const impact = signature(move, 0.56)
      const pair = launch + '/' + impact
      assert.ok(!variants.has(pair), move + ' 姿态重复')
      variants.add(pair)
      assert.equal(signature(move, 0.36), launch)
      signature('Fall', 1)
      assert.equal(signature(move, 0.56), impact)
    }
    assert.equal(signature('Down', 1), signature('Fall', 1))
    assert.equal(signature('Rise', 0), signature('Fall', 1))
    combat(b, 'Idle', 0)
    const smile = () => ['LipR', 'LipL'].map((joint) => b.b[joint].position.y - b.b.Lip.position.y)
    const resting = smile()
    assert.ok(resting.every((y) => y > 0))
    for (const hit of ['Hurt', 'Heavy', 'Blocked', 'Down']) {
      combat(b, hit, 0.37)
      assert.equal(b.b.LidL.scale.y, 1)
      assert.equal(b.b.LidR.scale.y, 1)
      if (hit === 'Blocked' && (kind === 'mage' || kind === 'healer')) {
        const tip = b.b.WeaponTip.getWorldPosition(new T.Vector3())
        const hand = b.b.GripL.getWorldPosition(new T.Vector3())
        assert.ok(tip.x > hand.x && tip.y > hand.y)
      }
      assert.ok(
        smile().every((y) => y < 0),
        hit + ' 仍在微笑'
      )
    }
    combat(b, 'Rise', 1)
    assert.deepEqual(smile(), resting)
    b.dispose()
  })
}

test('剑刃对准实际目标，压杆时握点匹配机关高度', async () => {
  const rig = await body('hero')
  const aim = new T.Vector3(0, 0.9, 1.3)
  const pos = (name: string) => rig.b[name].getWorldPosition(new T.Vector3())
  for (const move of ['Attack', 'Slash']) {
    combat(rig, move, 0.56, undefined, aim)
    const from = pos('GripR'),
      blade = pos('WeaponTip').sub(from).normalize(),
      direction = aim.clone().sub(from).normalize()
    assert.ok(blade.dot(direction) > 0.999, move + ' 接触时未指向目标')
  }
  combat(rig, 'lever', 0.56, 'ridgeRivets0', aim)
  const hand = rig.b.GripR.localToWorld(new T.Vector3(0, 0.017, 0.061))
  assert.ok(Math.abs(aim.y - hand.y) < 0.01)
  rig.dispose()
})

test('脚底随位移轮换，起跳、腾空、落地各触发一次', async () => {
  const rig = await body('hero')
  const travel = new Travel()
  const touches = []
  for (const running of [false, true]) {
    const speed = running ? 4.6 : 1.9
    for (let i = 0; i < 120; i++) {
      const event = travel.advance(1 / 60, speed / 60, true, running)
      travel.pose(rig)
      if (event.foot) {
        const last = touches.at(-1)
        assert.notEqual(event.foot, last)
        touches.push(event.foot)
        const sole = rig.b['Ankle' + event.foot]
        const heel = sole.localToWorld(new T.Vector3(0, -0.144, -0.105))
        const toe = sole.localToWorld(new T.Vector3(0, -0.144, 0.197))
        assert.ok(Math.abs(Math.min(heel.y, toe.y)) < 0.011, '脚步未落地')
      }
    }
  }
  assert.ok(touches.length > 14)
  const jumps = []
  for (let i = 0; i < 24; i++) {
    if (i < 20) travel.jump()
    const e = travel.advance(0.042, 0.1, true, false)
    travel.pose(rig)
    if (e.jump) jumps.push('蹬地')
    if (e.air) jumps.push('腾空')
    if (e.land) jumps.push('落地')
    if (travel.jumping) assert.equal(e.foot, undefined)
  }
  assert.deepEqual(jumps, ['蹬地', '腾空', '落地'])
})

test('战场职业和场地动作覆盖全章开放的战术位', () => {
  const s = initialState()
  s.party = roles.map((id) => actor(id, 13))
  s.flags = { ridgeAnchor: true, ridgeArrow: true, harborMist: true }
  const seen = new Set()
  for (const id of Object.keys(EXTRA_FIGHTS)) {
    begin(s, id)
    for (const role of roles) {
      for (const spec of extraSkills(s, role)) {
        assert.ok(spec.id === 'towArrow' || Object.hasOwn(tasks, spec.id), id + ' 缺少 ' + spec.id)
        seen.add(spec.id)
      }
    }
  }
  assert.ok(seen.has('mist') && seen.has('steady') && seen.has('towArrow'))
})

test('受击轻重取受害者体力、蓄力、破甲，多重状态以力竭和苏醒优先', () => {
  const state = initialState()
  state.party = [actor('ranger', 1)]
  const level = (extra: Partial<BattleEvent>) =>
    impactLevel(
      { target: 'ranger', actor: 'wolf0', kind: 'attack', skill: 'hit', hp: -1, mp: 0, text: '', ...extra },
      state
    )
  assert.equal(level({}), 'light')
  assert.equal(level({ skill: 'charge' }), 'heavy')
  assert.equal(level({ hp: -14 }), 'heavy')
  assert.equal(level({ armorBefore: 3, armorAfter: 0 }), 'heavy')
  assert.equal(level({ guarded: true, skill: 'charge' }), 'block')
  assert.equal(level({ guarded: true, fell: true }), 'fall')
  assert.equal(level({ hp: 24, revived: true }), 'rise')
  assert.equal(level({ kind: 'rescue' }), 'none')
})

test('幼龙解绳后左翼舒展，首领实际身份与挂点独立', async () => {
  const rig = await body('dragon')
  dragon(rig, 'Idle', 0.47, 2, true)
  const folded = rig.b.WingTipL.rotation.y
  dragon(rig, 'Idle', 0.47, 2, false)
  assert.notEqual(rig.b.WingTipL.rotation.y, folded)
  const a = new Pawn('watcher', 1, { kind: 'watcher', id: 'watcher0', quality: 'field' })
  const b = new Pawn('watcher', 1, { kind: 'watcher', id: 'watcher1', quality: 'near' })
  a.tick(0.02, 2)
  b.tick(0.02, 2)
  assert.ok(a.getObjectByName('watcher0') && b.getObjectByName('watcher1'))
  const tip = a.anchor('Tip')
  a.pose('charge', 0.56)
  assert.ok(a.anchor('Tip').distanceTo(tip) > 0.01)
  a.dispose()
  b.dispose()
})

test('石伯反复示意三指和空掌，回到旗语时复位，其他人物重复赋值保持进度', () => {
  const keeper = new Pawn('ridgeLetter')
  const mark = (joint: string) => keeper.getObjectByName(joint)!.rotation
  for (let i = 0; i < 3; i++) {
    keeper.npcMove = 'CountBeats'
    keeper.tick(0.35, 1)
    const raised = keeper.anchor('GripR')
    assert.ok(mark('Finger4R').y > 1 && mark('Finger0R').x > 1)
    for (const j of [1, 2, 3]) assert.equal(mark('Finger' + j + 'R').y, 0)
    keeper.tick(0.5, 1.5)
    const open = keeper.anchor('GripR')
    assert.ok(open.x < raised.x && keeper.anchor('GripR', 1).z - open.z > 0.8)
    assert.ok(mark('Finger4R').y === 0 && mark('Finger0R').x < 0)
  }
  keeper.npcMove = 'Signal'
  keeper.tick(0.3, 2)
  for (let j = 0; j < 5; j++) assert.ok(mark('Finger' + j + 'R').equals(new T.Euler()))
  keeper.dispose()
  const other = new Pawn('harborLan')
  other.npcMove = 'Signal'
  other.tick(0.3, 2)
  const first = other.anchor('GripL')
  other.npcMove = 'Signal'
  other.tick(0.3, 2)
  assert.ok(first.distanceTo(other.anchor('GripL')) > 0.001)
  other.dispose()
})

test('挂载乘客随载具隐藏影子，销毁时不触碰同台资源', () => {
  const scene = new T.Scene(),
    seat = new T.Group()
  scene.add(seat)
  const rider = new Pawn('ridgeCourier'),
    other = new Pawn('ridgeCourier')
  seat.add(rider)
  scene.add(other)
  rider.npcMove = 'Ride'
  rider.tick(0.03, 1)
  other.tick(0.03, 1)
  const shadow = rider.getObjectByName('Ground') as T.Mesh
  assert.equal(shadow.visible, false)
  assert.equal(other.getObjectByName('Ground')!.visible, true)
  let shared = 0,
    released = 0
  shadow.geometry.addEventListener('dispose', () => shared++)
  const skins: T.SkinnedMesh[] = []
  rider.traverse((node) => {
    if (node instanceof T.SkinnedMesh) skins.push(node)
  })
  assert.ok(skins.length)
  const material = skins[0].material as T.Material
  material.addEventListener('dispose', () => released++)
  rider.dispose()
  rider.dispose()
  assert.equal(released, 1)
  assert.equal(shared, 0)
  assert.equal(rider.parent, null)
  assert.equal(other.parent, scene)
  other.dispose()
})
