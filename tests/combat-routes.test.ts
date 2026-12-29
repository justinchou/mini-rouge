import test from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../server/battle'
import { advance, initialState } from '../server/engine'
import { actor } from '../server/party'
import { assignMove, orderFor, planHint } from '../shared/combat'
import { skillsFor, type GameState, type Move, type Role } from '../shared/game'
import type { ExtraFightId } from '../shared/balance'

const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']
function team(level = 7) {
  const s = initialState()
  s.party = roles.map((id) => actor(id, level, 51))
  s.map = 'ridge'
  s.flags = { ridgeArrow: true, ridgeAnchor: true }
  return s
}

function encounter(id: ExtraFightId, flags: GameState['flags'] = {}) {
  const s = team()
  Object.assign(s.flags, flags)
  begin(s, id)
  return s
}

function move(s: GameState, actor: Role, command: string): Move {
  const [skill, target] = command.split('/')
  const k = skillsFor(s, actor).find((k) => k.id === skill)
  assert.ok(k && !k.disabled, s.battle!.id + ' 第' + s.battle!.round + '轮 ' + actor + ' ' + command)
  return { actor, skill, target: target || k.targets[0].id }
}
function play(s: GameState, ...commands: string[]) {
  let moves: Move[] = []
  for (const [i, id] of roles.entries()) {
    const command = commands[i]
    if (command) moves = assignMove(s, moves, id, move(s, id, command))
  }
  for (const a of s.party) if (a.hp && !orderFor(s, moves, a.id)) moves.push(move(s, a.id, 'guard'))
  const events = advance(s, { type: 'turn', moves })
  // 每轮走持久层相同的 JSON 边界，丢弃临时对象身份。
  Object.assign(s, JSON.parse(JSON.stringify(s)))
  return events
}

function victory(s: GameState, id: ExtraFightId) {
  assert.equal(s.battle, null)
  assert.ok(s.flags[id])
  assert.equal(s.panel?.kind, 'victory')
  assert.throws(() => begin(s, id))
  advance(s, { type: 'next' })
  assert.equal(s.panel, null)
}

test('早餐到投信 · 低配旧档走完七幕与三场实战，只发一份胜果', () => {
  const s = team()
  s.map = 'tower'
  s.completed = true
  s.flags = { dragon: true, named: true, gate: true }
  advance(s, { type: 'continue' })
  function visit(id: string, ...choices: string[]) {
    advance(s, { type: 'interact', id })
    for (const id of choices) advance(s, id === 'next' ? { type: 'next' } : { type: 'choose', id })
    while (s.panel && !s.panel.choices.length) advance(s, { type: 'next' })
    assert.equal(s.panel, null)
  }
  visit('ridgeBreakfast', 'next', 'wheat')
  visit('ridgeGate')
  visit('ridgeCourier', 'letter')
  visit('ridgePass')
  visit('ridgePine', 'chalk')
  visit('ridgePass')
  visit('ridgeSign')
  visit('ridgeLadder')
  visit('ridgeBirds', 'fight')
  play(s, 'slash', 'arrow', 'lightning', 'glow')
  if (s.battle) play(s, 'slash', 'arrow', 'lightning', 'glow')
  victory(s, 'ridgeBirds')
  visit('ridgeDesk', 'book')
  visit('ridgeDrum', 'stop')
  visit('ridgePhoto', 'pier')
  visit('ridgeBell', 'test2', 'test3', 'wheat', 'beat4', 'next', 'signal')
  visit('ridgeCable', 'thread')
  visit('ridgeCable', 'shield')
  visit('ridgeRivets', 'start')
  for (let i = 0; i < 3; i++) play(s, 'press', 'lever')
  victory(s, 'ridgeRivets')
  visit('ridgeEscort', 'lower')
  visit('ridgeEscort', 'start')
  play(s, 'bell', 'pull', 'pull')
  assert.ok(s.battle?.field?.ally)
  play(s, 'pull')
  play(s, 'pull', 'clamp')
  play(s, 'pull')
  victory(s, 'ridgeEscort')
  visit('ridgeLetter', 'give', 'next')
  visit('ridgePress', 'stamp', 'lift')
  visit('ridgeTrace', 'last')
  visit('ridgePost', 'write2', 'send')
  assert.ok(s.flags.ridgeOpen)
  assert.ok(s.party.every((a) => a.level === 10 && a.xp === 6))
  assert.equal(s.gold, 80)
  assert.equal(s.items.herb, 6)
})

test('啄邮袋落纸仅减半一次普攻，击中即松口', () => {
  const s = encounter('ridgeBirds')
  play(s)
  assert.ok(s.battle!.field!.paper)
  const events = play(s, 'attack', 'attack')
  assert.equal(events[0].hp, -14)
  assert.equal(events[1].hp, -30)
  assert.equal(s.battle!.field!.paper, false)
  assert.equal(events.at(-1)!.skill, 'peck')
})

test('每轮一板，漏压拔掉一板，拆机后工匠完工', () => {
  const s = encounter('ridgeRivets')
  play(s, 'press', 'lever', 'press')
  assert.equal(s.battle!.field!.progress, 1)
  play(s)
  assert.equal(s.battle!.field!.progress, 0)
  for (let i = 0; i < 4 && s.battle; i++) play(s, 'slash', 'arrow', 'lightning', 'glow')
  victory(s, 'ridgeRivets')
})

test('倒序协作 · 首轮可换阵，指令占用可替换，伪造双重出手、倒下的搭档都拒绝', () => {
  const s = encounter('ridgeEscort')
  advance(s, { type: 'formation', order: [...roles].reverse() })
  assert.equal(s.battle!.enemies[0].target, 'healer')
  const steady = move(s, 'hero', 'steady'),
    ranger = move(s, 'ranger', 'pull')
  const orders = assignMove(s, [ranger], 'hero', steady)
  assert.deepEqual(orders, [steady])
  assert.equal(orderFor(s, orders, 'ranger'), steady)
  assert.deepEqual(assignMove(s, orders, 'ranger'), [])
  assert.deepEqual(assignMove(s, orders, 'hero'), [])
  assert.deepEqual(assignMove(s, orders, 'ranger', ranger), [ranger])
  assert.match(planHint(s, [steady, ranger, move(s, 'mage', 'clamp')]), /溢出 1.*卡盘重复/)
  const before = structuredClone(s)
  for (const moves of [[steady, ranger], [ranger, steady], [steady], [{ ...steady, target: 'other' }]]) {
    assert.throws(() => advance(s, { type: 'turn', moves }))
    assert.deepEqual(s, before)
  }
  const events = play(s, 'steady')
  assert.equal(events.find((e) => e.skill === 'steady')?.partner, 'ranger')
  assert.equal(s.battle!.field!.progress, 1)
  s.party[1].hp = 0
  assert.ok(skillsFor(s, 'hero').find((k) => k.id === 'steady')?.disabled)
  assert.throws(() => advance(s, { type: 'turn', moves: [steady] }))
})

test('桥上现学，下轮才能摇铃，确认后仍须挡风', () => {
  const s = encounter('ridgeEscort')
  assert.ok(!skillsFor(s, 'hero').some((k) => k.id === 'bell'))
  play(s, 'observe', 'pull', 'pull')
  play(s, 'bell', 'clamp', 'pull', 'pull')
  assert.ok(s.battle!.field!.ally)
  play(s, 'pull')
  assert.equal(s.battle!.field!.misses, 1)
  assert.equal(s.battle!.field!.pull, 2)
  play(s)
  play(s, 'pull')
  victory(s, 'ridgeEscort')
})

test('零魔力全程手动，另走拆驱动杆后仍须到岸', () => {
  const s = encounter('ridgeEscort')
  s.party.forEach((a) => (a.mp = 0))
  play(s, 'pull', 'pull')
  for (let i = 0; i < 3; i++) play(s, 'clamp', 'pull', 'pull')
  victory(s, 'ridgeEscort')
  const d = encounter('ridgeEscort')
  play(d, 'slash', 'arrow', 'lightning', 'glow')
  play(d, 'slash', 'arrow', 'lightning', 'glow')
  assert.equal(d.battle!.enemies[0].hp, 0)
  assert.equal(d.battle!.field!.progress, 0)
  assert.equal(d.battle!.field!.threat, '横风')
  for (let i = 0; i < 4; i++) play(d, 'steady')
  victory(d, 'ridgeEscort')
})

test('失利时先拦后判到岸，重试恢复战前药品与棘齿轮，临时观察清空，退回村庄', () => {
  const s = encounter('ridgeEscort', { ridgeRatchet: true })
  const before = structuredClone(s.battle!.before)
  play(s, 'observe', 'herb')
  play(s, 'pull', 'pull')
  assert.ok(s.battle!.field!.used)
  assert.equal(s.battle!.field!.misses, 0)
  play(s, 'pull', 'pull')
  play(s)
  assert.ok(s.battle!.defeated)
  advance(s, { type: 'retry' })
  assert.deepEqual(s.battle!.before, before)
  assert.equal(s.battle!.field!.used, undefined)
  assert.equal(s.battle!.field!.seen, undefined)
  assert.equal(s.battle!.field!.progress, 0)
  play(s, 'steady')
  play(s, 'steady')
  play(s, 'pull', 'pull')
  play(s, 'pull', 'pull')
  assert.equal(s.battle!.field!.progress, 3)
  play(s)
  assert.ok(s.flags.ridgeEscort)
  const d = encounter('ridgeEscort')
  play(d, 'steady')
  play(d, 'pull')
  play(d, 'steady')
  play(d, 'steady')
  play(d)
  play(d, 'pull', 'pull')
  assert.ok(d.battle!.defeated)
  assert.equal(d.battle!.field!.progress, 3)
  advance(d, { type: 'retreat' })
  assert.equal(d.map, 'village')
  assert.ok(d.flags.ridgeAnchor)
  assert.ok(!d.flags.ridgeEscort)
})
