import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { begin, recover, turn } from '../server/battle'
import { initialState, advance } from '../server/engine'
import { actor } from '../server/party'
import { refreshRescue } from '../server/story'
import { POINTS, skillsFor, visible, type BattleEvent, type Move } from '../shared/game'
import { perform, warning } from '../src/audio/combat'
import type { Play } from '../src/audio/mix'
import { dressActor } from '../src/models'
import { Body } from '../src/motion/body'
import { dragon } from '../src/motion/combat'

function tower() {
  const s = initialState()
  s.party = [actor('hero', 5), actor('ranger', 5), actor('mage', 5), actor('healer', 5)]
  s.map = 'tower'
  s.flags.sentinel = true
  return s
}
const moves: Move[] = [
  { actor: 'hero', skill: 'untie', target: 'rope' },
  { actor: 'ranger', skill: 'shoot', target: 'rope' },
  { actor: 'mage', skill: 'spark', target: 'lock' },
  { actor: 'healer', skill: 'untie', target: 'lock' }
]

test('救援读档只刷新文案，强震仍落在原定位置，防御和掩护照常结算', () => {
  const s = tower()
  assert.equal(POINTS.dragon.kind, 'object')
  advance(s, { type: 'interact', id: 'dragon' })
  for (let step = 0; step < 10; step++) {
    assert.equal(s.panel?.step, step)
    if (step === 9) s.panel!.text = '冲锋时可掩护'
    refreshRescue(s)
    assert.doesNotMatch(s.panel!.text, /冲锋|挥爪/)
    if (step === 9) assert.match(s.panel!.text, /晨钟强震/)
    advance(s, { type: 'next' })
  }
  for (const a of s.party) {
    assert.ok(skillsFor(s, a.id).every((k) => k.targets.every((t) => t.id !== 'dragon0')))
  }
  const b = s.battle!
  const first = turn(s, moves)
  assert.deepEqual(
    first.slice(0, 4).map((e) => e.remaining),
    [10, 7, 8, 7]
  )
  const hazard = first.at(-1)!
  assert.deepEqual([hazard.kind, hazard.actor, hazard.skill, hazard.hp], ['hazard', 'bell', 'bellWave', -24])
  const old = structuredClone(s)
  const saved = old.battle!
  saved.hint = '小心冲锋！'
  Object.assign(saved.enemies[0], { name: '幼龙 · 束缚', intent: '低头冲锋' })
  refreshRescue(old)
  assert.deepEqual(old, s)
  assert.equal(b.enemies[0].intent, '晨钟强震')
  const surge = turn(old, [{ actor: 'hero', skill: 'cover', target: 'hero' }, ...moves.slice(1)]).at(-1)!
  assert.deepEqual(
    [surge.actor, surge.aim, surge.target, surge.skill],
    ['bell', 'ranger', 'hero', 'bellSurge']
  )
  assert.ok(surge.guarded && surge.covered)
  assert.equal(surge.hp, -16)
  assert.match(surge.text, /晨钟强震/)
  assert.ok(first.every((e) => !/攻击|重击|幼龙|挥爪|冲锋/.test(e.text)))
  turn(s, moves)
  const end = turn(s, moves)
  assert.ok(end.every((e) => e.kind === 'rescue'))
  assert.equal(s.panel?.title, '幼龙得救了')
  assert.equal(visible(s, 'dragon'), false)
  advance(s, { type: 'next' })
  assert.equal(s.panel?.point, 'ending')
})

test('旧阵型无站位也保留原目标，重试复位两处束缚，普通敌人继续攻击', () => {
  const s = tower()
  begin(s, 'dragon')
  const b = s.battle!
  delete b.formation
  b.enemies[0].target = 'mage'
  b.enemies[0].intent = '慌乱挥爪'
  refreshRescue(s)
  assert.equal(b.enemies[0].intent, '晨钟震荡')
  assert.equal(turn(s, moves).at(-1)?.target, 'mage')
  b.defeated = true
  refreshRescue(s)
  assert.match(b.hint, /钟声/)
  recover(s, true)
  assert.equal(s.battle!.rope, 11)
  assert.equal(s.battle!.lock, 11)
  const wolf = tower()
  begin(wolf, 'wolf')
  const before = structuredClone(wolf)
  refreshRescue(wolf)
  assert.deepEqual(wolf, before)
  assert.equal(
    turn(
      wolf,
      wolf.party.map(({ id }) => ({ actor: id, skill: 'guard', target: id }))
    ).at(-1)?.skill,
    'hit'
  )
})

test('轻重两次钟响均由悬槌触发，护翼后缩时四爪不动，强震摆幅更大', async () => {
  const data = await readFile('public/models/dragon.glb')
  const model = await new GLTFLoader().parseAsync(new Uint8Array(data).buffer, '')
  const look = { kind: 'dragon', id: 'dragon0', quality: 'field' as const }
  const rig = new Body(dressActor(model.scene, look), look, model.animations)
  const world = (name: string) => rig.b[name].getWorldPosition(new Vector3())
  const gap = () => world('BellHammer').distanceTo(world('BellRim'))
  const feet = () => ['Toe1L', 'Toe1R', 'HindToe1L', 'HindToe1R'].map(world)
  const planted = feet()
  dragon(rig, 'Idle', 0.36, 0.36, true)
  const head = world('Head')
  let arc = 0
  for (const key of ['Ready', 'bellWave', 'bellSurge']) {
    dragon(rig, key, 0.215, 0.215, true)
    assert.deepEqual(feet(), planted)
    if (key === 'Ready') continue
    assert.ok(gap() > arc + 0.11)
    arc = gap()
    dragon(rig, key, 0.36, 0.36, true)
    assert.ok(Math.abs(gap() - 0.106) < 0.001)
    assert.ok(world('Head').y < head.y - 0.08 && world('Head').z < head.z - 0.06)
    assert.deepEqual(feet(), planted)
    dragon(rig, key, 0.51, 0.51, true)
    assert.ok(gap() > 0.16)
  }
  rig.dispose()
})

test('预告和钟声来自钟轴与铜钟，强震增加低频余响', () => {
  const s = tower()
  begin(s, 'dragon')
  const sounds: string[] = []
  const play: Play = (id) => sounds.push(id)
  function cues(event: BattleEvent) {
    sounds.length = 0
    warning(play, s.battle!.enemies[0])
    perform(play, event, 'windup', s)
    assert.deepEqual(sounds.slice(-2), ['hinge', 'cord'])
    perform(play, event, 'release', s)
    perform(play, event, 'impact', s)
    assert.ok(sounds.includes('bronze') && sounds.includes('bell'))
    assert.ok(!sounds.includes('call') && !sounds.includes('swish'))
    return sounds.includes('rumble')
  }
  assert.equal(cues(turn(s, moves).at(-1)!), false)
  assert.equal(cues(turn(s, moves).at(-1)!), true)
})
