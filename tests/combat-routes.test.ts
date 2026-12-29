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

test('三地野兽 · 预告目标、放绳与落枝、掩护和同列命中', () => {
  const crab = encounter('harborCrab')
  const mark = crab.battle!.enemies[0].target
  play(crab)
  assert.equal(crab.battle!.enemies[0].target, mark)
  assert.ok(!play(crab, 'slacken').some((e) => e.hp < 0))
  play(crab, 'cutSail')
  assert.ok(!play(crab).some((e) => e.hp < 0))
  const lynx = encounter('grovePounce')
  assert.equal(lynx.battle!.enemies[0].target, 'mage')
  play(lynx)
  const cover = play(lynx, 'cover').find((e) => e.skill === 'pounce')!
  assert.ok(cover.covered && cover.guarded && cover.aim === 'mage' && cover.target === 'hero')
  play(lynx, 'branch')
  assert.ok(!play(lynx).some((e) => e.hp < 0))
  const beast = encounter('saltHerd')
  const hits = play(beast).filter((e) => e.skill === 'rush' && e.hp < 0)
  assert.deepEqual(
    hits.map((e) => e.aim),
    ['hero', 'mage']
  )
  assert.equal(hits[0].group, hits[1].group)
  assert.equal(play(beast, 'attack')[0].hp, -31)
  assert.ok(!play(beast, 'lure').some((e) => e.hp < 0))
  for (const s of [crab, lynx, beast]) {
    const id = s.battle!.field!.id
    for (let i = 0; i < 6 && s.battle; i++) play(s, 'slash', 'arrow', 'lightning', 'glow')
    victory(s, id)
    assert.equal(s.gold, 30)
    assert.equal(s.items.herb, 4)
  }
})

test('雾港 · 普通五轮，先尾再首，重复套环仅算一次', () => {
  const s = encounter('harborTow')
  play(s, 'lamp', 'loosen')
  assert.throws(() => advance(s, { type: 'turn', moves: [{ actor: 'hero', skill: 'ring', target: 'bow' }] }))
  play(s, 'mirror/east', 'rail')
  play(s, 'ring/stern', 'ring/bow')
  assert.equal(s.battle!.field!.progress, 1)
  assert.equal(s.battle!.field!.misses, 0)
  play(s, 'ring/bow', 'pawl')
  play(s, 'dock')
  victory(s, 'harborTow')
})

test('雾港 · 牧法协作四轮与牵引箭，回卷挡下同轮靠泊，拆机不消浪', () => {
  const s = encounter('harborTow', { harborMist: true })
  s.party[1].armor = 'groveCape'
  const [mist] = play(s, '', '', '', 'mist').filter((e) => e.skill === 'mist')
  assert.equal(mist.partner, 'mage')
  const manual = structuredClone(s)
  const shot = play(s, '', 'towArrow').find((e) => e.skill === 'towArrow')!
  assert.equal(shot.mp, -2)
  assert.match(shot.text, /下一次回卷/)
  assert.ok(!skillsFor(s, 'ranger').some((k) => k.id === 'towArrow'))
  play(s, 'ring/stern')
  assert.match(s.battle!.field!.threat, /箭索/)
  const fast = structuredClone(s)
  assert.ok(play(fast, 'dock').some((e) => e.skill === 'rewind' && e.guarded))
  victory(fast, 'harborTow')
  play(s)
  assert.equal(s.battle!.field!.loose, true)
  play(s)
  play(s)
  play(s)
  assert.equal(s.battle!.field!.loose, false)
  play(s, 'dock', 'loosen')
  victory(s, 'harborTow')
  play(manual, 'ring/bow')
  play(manual, 'ring/stern')
  play(manual, 'dock')
  assert.equal(manual.battle!.field!.loose, false)
  play(manual, 'dock', 'loosen')
  victory(manual, 'harborTow')
  const d = encounter('harborTow')
  d.battle!.enemies[0].hp = 1
  play(d, 'attack', 'lamp')
  play(d, 'mirror/west')
  assert.equal(d.battle!.field!.seen, false)
  play(d, 'mirror/east')
  assert.ok(d.battle!.defeated)
  advance(d, { type: 'retry' })
  assert.equal(d.battle!.field!.lamp, undefined)
})

test('林海 · 六格行动，末筐到棚优先于低扫；肩铃在重试中恢复', () => {
  const s = encounter('groveRescue', { grovePractice: true })
  assert.match(s.battle!.hint, /锁轮/)
  play(s, 'brace/high', 'haul/high')
  play(s, 'cog', 'haul/high')
  play(s, 'steady/low')
  play(s, 'haul/low')
  assert.match(s.battle!.field!.status, /老陶 起台/)
  play(s, 'brace/low', 'haul/low')
  play(s, 'haul/low')
  victory(s, 'groveRescue')
  const d = team()
  d.puzzle.groveBell = 1
  begin(d, 'groveRescue')
  play(d, 'haul/high', 'haul/low')
  assert.equal(d.battle!.field!.chime, 1)
  assert.equal(d.battle!.field!.low, 0)
  play(d, 'steady/high')
  assert.equal(d.battle!.field!.high, 1)
  play(d)
  play(d)
  assert.ok(d.battle!.defeated)
  advance(d, { type: 'retry' })
  assert.equal(d.battle!.field!.chime, undefined)
  assert.equal(d.puzzle.groveBell, 1)
  for (const e of d.battle!.enemies) e.hp = 1
  play(d, 'attack', 'attack')
  assert.ok(d.battle!.enemies.every((e) => !e.hp))
  for (let i = 0; i < 6; i++) play(d, 'haul')
  victory(d, 'groveRescue')
})

test('白盐原 · 避风五轮、两手协作，裸桩被掀，老兽挡首沙，朔代守一次', () => {
  const s = encounter('saltWind')
  play(s, 'stake/north')
  play(s, 'hammer/north', 'stake/south', 'shade')
  play(s, 'hammer/south', 'stake/west')
  play(s, 'hammer/west', 'shade')
  const late = structuredClone(s)
  play(late, 'lift')
  assert.match(late.battle!.field!.note, /托住/)
  play(s, 'lift', 'beam')
  victory(s, 'saltWind')
  const d = team()
  d.puzzle.saltBrace = 1
  d.flags.saltLamp = true
  begin(d, 'saltWind')
  play(d, 'stake/west')
  assert.ok(d.battle!.field!.used)
  play(d, 'stake/north')
  assert.deepEqual(d.battle!.field!.stakes, [1, 0, 0])
  assert.equal(d.battle!.field!.misses, 0)
  play(d, 'steady/south')
  play(d)
  assert.deepEqual(d.battle!.field!.stakes, [0, 0, 1])
  play(d)
  play(d)
  assert.ok(d.battle!.defeated)
  advance(d, { type: 'retry' })
  assert.equal(d.battle!.field!.used, undefined)
  assert.equal(d.battle!.field!.shadeUsed, undefined)
})

test('盐螯退后仍有风。仅一人能拆卸、锁桩、架叉口、掀帘', () => {
  const s = encounter('saltWind')
  s.party.slice(1).forEach((a) => (a.hp = 0))
  s.battle!.enemies[0].hp = 1
  play(s, 'attack')
  play(s, 'stake/north')
  assert.deepEqual(s.battle!.field!.stakes, [0, 0, 0])
  for (const id of ['west', 'north', 'south']) {
    while (
      s.battle!.field!.threat[0] === ({ west: '西', north: '北', south: '南' } as Record<string, string>)[id]
    )
      play(s)
    play(s, 'stake/' + id)
    play(s, 'hammer/' + id)
  }
  play(s, 'fork')
  play(s, 'lift')
  victory(s, 'saltWind')
})

test('实际穿戴者折扣与受击防御，掩护按接击人计算', () => {
  const s = encounter('saltWind')
  s.party[0].armor = 'saltCoat'
  s.party[0].def += 4
  s.party[2].armor = 'harborRing'
  s.party[3].armor = 'capitalCuff'
  s.party[3].def += 2
  s.party[3].hp = 40
  advance(s, { type: 'formation', order: ['healer', 'ranger', 'mage', 'hero'] })
  const d = structuredClone(s)
  const events = play(s, 'cover', '', 'lightning')
  assert.equal(events.find((e) => e.skill === 'claw')!.hp, -6)
  assert.equal(events.find((e) => e.skill === 'lightning')!.mp, -3)
  assert.equal(play(d, '', '', '', 'attack').find((e) => e.skill === 'claw')!.hp, -19)
})

test('分水兽 · 双阀和借压四轮排水，错过右管水位会回升，停石鳃也不能直接拖艇', () => {
  for (const trained of [true, false]) {
    const s = encounter('capitalLock', { capitalPressure: trained })
    play(s, 'drain')
    if (trained) play(s, 'borrow', 'drain')
    else play(s, 'drain', 'upper', 'lower')
    play(s, 'plug', 'drain')
    assert.equal(s.battle!.field!.progress, 3)
    play(s, 'tow')
    victory(s, 'capitalLock')
  }
  const s = encounter('capitalLock')
  play(s, 'drain')
  play(s, 'drain', 'upper')
  assert.equal(s.battle!.field!.progress, 1)
  play(s, 'drain')
  assert.equal(s.battle!.field!.progress, 1)
  s.battle!.enemies[0].hp = 1
  play(s, 'attack', 'drain')
  play(s, 'drain')
  play(s, 'tow')
  assert.ok(s.battle!.defeated)
  assert.equal(s.battle!.field!.progress, 2)
})

test('代答双轴 · 预试四轮与临战识别五轮，未松张轮再挂带，伪造回片会失败', () => {
  const s = encounter('capitalEcho', { capitalTested: true })
  play(s, 'steady')
  play(s, 'lockAxis')
  play(s, 'crank')
  const bad = structuredClone(s)
  play(s, 'wait')
  victory(s, 'capitalEcho')
  play(bad, 'fake')
  assert.equal(bad.battle!.field!.progress, 2)
  play(bad, 'crank')
  play(bad, 'fake')
  assert.ok(bad.battle!.defeated)
  const d = encounter('capitalEcho')
  assert.ok(!skillsFor(d, 'hero').some((k) => k.id === 'steady'))
  play(d, 'inspect')
  play(d, 'mold', 'detach', 'prop')
  const fallback = structuredClone(d)
  play(fallback)
  assert.equal(fallback.battle!.field!.progress, 0)
  play(d, 'lockAxis')
  play(d, 'crank')
  play(d, 'wait')
  victory(d, 'capitalEcho')
})

test('共带受击只暂停一轮，双目标打空仍须手动摘带与等真人', () => {
  const s = encounter('capitalEcho')
  s.battle!.enemies.forEach((e) => (e.hp = 1))
  assert.ok(!play(s, 'attack/capitalEcho1', 'attack', 'inspect').some((e) => e.skill === 'sweep' && e.hp < 0))
  assert.ok(s.battle!.enemies.every((e) => !e.hp))
  play(s)
  play(s)
  assert.ok(play(s).some((e) => e.skill === 'sweep' && e.hp < 0))
  assert.equal(s.battle!.field!.misses, 0)
  play(s, 'steady')
  play(s, 'relax')
  assert.equal(s.battle!.field!.progress, 1)
  play(s, 'lockAxis')
  play(s, 'crank')
  play(s, 'wait')
  victory(s, 'capitalEcho')
})

test('雪线 · 错旗、换手、护灯每轮最多损一面，暖砖与手动除冰，递牌仍须挡风', () => {
  for (const brick of [false, true]) {
    const s = encounter('outpostLamp', { outpostBrick: brick })
    const bad = structuredClone(s)
    play(bad, 'flag/long')
    assert.equal(bad.battle!.field!.misses, 1)
    play(bad, 'flag/short', 'shovel')
    play(bad, 'flag/double', 'warm')
    assert.ok(bad.battle!.defeated)
    play(s, 'block', 'flag/short')
    play(s, '', '', 'flag/double', 'shovel')
    play(s, 'flag/long', brick ? '' : 'warm')
    assert.equal(!!s.battle!.field!.used, brick)
    const late = structuredClone(s)
    play(late, 'badge')
    assert.equal(late.battle!.field!.misses, 1)
    play(s, '', '', 'block', 'badge')
    victory(s, 'outpostLamp')
    assert.equal(s.gold, 10)
    assert.equal(s.items.herb, 3)
    assert.equal(s.party[0].xp, 51)
  }
})

test('树顶来信 · 四轮握索，割缆和摆钩各自判罚，拆机只消摆钩，无额外接力登记', () => {
  const s = encounter('relayGroveBattle')
  const bad = structuredClone(s)
  play(bad, 'tail')
  assert.equal(bad.battle!.field!.stage, 0)
  assert.ok(play(bad, 'tail').some((e) => e.skill === 'hook' && e.hp < 0))
  assert.ok(bad.battle!.defeated)
  play(s, 'tail', 'pad')
  play(s, 'loop', 'deflect')
  play(s, 'reel', 'pad')
  assert.equal(s.battle!.field!.progress, 0)
  play(s, 'pass', 'deflect')
  victory(s, 'relayGroveBattle')
  assert.equal(s.items.herb, 3)
  assert.equal(s.journey?.relays.length ?? 0, 0)
  const d = encounter('relayGroveBattle')
  d.battle!.enemies[0].hp = 1
  play(d, 'attack', 'tail')
  assert.equal(d.battle!.field!.misses, 1)
  play(d, 'tail')
  assert.equal(d.battle!.field!.stage, 1)
})

type LastBattle = 'summitWatch' | 'summitRoad' | 'summitTide' | 'chorusDrum'
function ending(id: LastBattle, core: 'ferry' | 'relay' = 'ferry') {
  const s = team(14)
  s.map = 'summit'
  s.journey = {
    visited: ['capital', 'summit'],
    nodes: ['capital', 'finale'],
    regions: ['salt', 'harbor', 'grove'],
    choices: { salt: 'roam', harbor: 'ship', grove: 'post' },
    core,
    relays: ['grove', 'salt'],
    finale: ({ summitWatch: 'watch', summitRoad: 'road', summitTide: 'tide', chorusDrum: 'chorus' } as const)[
      id
    ]
  }
  s.puzzle.summitFirst = 1
  s.puzzle.summitSecond = 3
  begin(s, id)
  return s
}

test('四班两船 · 发船漏一班可补，传讯报岗不能当轮答，只有末班能交接', () => {
  for (const core of ['ferry', 'relay'] as const) {
    const s = ending('summitWatch', core)
    const ferry = core === 'ferry'
    play(s, 'door', 'seal', ferry ? '' : 'report')
    play(s, 'seal', 'flame', ferry ? 'launch' : 'reply')
    assert.equal(s.battle!.field!.batches, 1)
    play(s, 'buckle', '', ferry ? '' : 'report', 'seal')
    play(s, 'flame', ferry ? 'launch' : 'reply', 'seal')
    assert.equal(s.battle!.field!.batches, 2)
    assert.ok(!skillsFor(s, 'hero').some((k) => k.id === 'handover'))
    play(s, '', '', 'handover')
    victory(s, 'summitWatch')
    assert.equal(s.journey!.ending, undefined)
    assert.equal(s.gold, 10)
  }
  const s = ending('summitWatch')
  play(s, 'seal', 'door')
  play(s, 'flame', 'seal')
  play(s, 'launch', 'buckle', 'seal')
  play(s, 'launch', 'flame', '', 'seal')
  play(s, '', '', '', 'handover')
  victory(s, 'summitWatch')
})

test('守夜 · 第四班迟报第五班答，失守不吞上一班报告，连守与漏护只记一次', () => {
  const s = ending('summitWatch', 'relay')
  play(s, 'door', 'seal', 'report')
  play(s, 'seal', 'flame', 'reply')
  play(s, 'buckle', '', '', 'seal')
  play(s, 'flame', 'report', 'seal')
  assert.equal(s.battle!.field!.batches, 1)
  const d = structuredClone(s)
  play(s, 'seal', 'door', 'reply')
  assert.equal(s.battle!.field!.progress, 4)
  play(s, 'handover')
  victory(s, 'summitWatch')
  play(d, '', '', 'seal')
  assert.ok(d.battle!.field!.reported)
  assert.equal(d.battle!.field!.misses, 1)
  play(d, 'seal', 'flame', 'reply')
  assert.equal(d.battle!.field!.batches, 2)
  play(d, 'handover')
  victory(d, 'summitWatch')
})

test('新路 · 三种材料运来再施工，派出的主力随顺序而变，错料和偏移都保留原料', () => {
  const s = ending('summitRoad')
  assert.match(s.battle!.field!.status, /船镜 → 移动风墙/)
  const wrong = structuredClone(s)
  play(wrong, 'bags', 'send/plank')
  assert.equal(wrong.battle!.field!.delivered, false)
  assert.match(wrong.battle!.field!.note, /不合适/)
  play(s, 'send/pile', 'bags')
  const slip = structuredClone(s)
  play(slip, 'build')
  assert.equal(slip.battle!.field!.delivered, true)
  assert.equal(slip.battle!.field!.progress, 0)
  play(s, 'build', 'tension')
  play(s, 'send/beam', 'push')
  play(s, 'build', 'bags')
  play(s, 'steady/plank')
  play(s, 'build', 'push')
  victory(s, 'summitRoad')
})

test('只开一潮 · 两地真人回条、第三格同轮开闸带队、第五格关好，误窗一潮只计一次', () => {
  const s = ending('summitTide', 'relay')
  assert.match(s.battle!.hint, /阿澜覆半窗、朔松绳结/)
  play(s, 'ask', 'isolate')
  assert.ok(!skillsFor(s, 'hero').some((k) => k.id === 'open'))
  const d = structuredClone(s)
  play(d, 'flow', 'collect/early')
  assert.ok(d.battle!.field!.missed)
  for (let i = 3; i <= 6; i++) play(d)
  assert.equal(d.battle!.field!.misses, 1)
  play(d, 'ask', 'isolate')
  play(d, 'flow', 'collect/late')
  play(d, 'open', 'pick')
  assert.ok(d.battle!.defeated)
  advance(d, { type: 'retry' })
  assert.equal(d.battle!.round, 1)
  play(s, 'flow', 'collect/late')
  play(s, 'open', 'lead', 'pick')
  play(s, 'follow', 'isolate')
  assert.equal(s.battle!.field!.progress, 2)
  const gate = structuredClone(s)
  play(gate, 'close')
  assert.equal(gate.battle!.field!.progress, 0)
  play(s, 'flow', 'close')
  victory(s, 'summitTide')
})

test('万家应答 · 以本次两棒为准，先护再切，三碑切净后单送光，战后仍须另答', () => {
  const s = ending('chorusDrum')
  assert.match(s.battle!.field!.status, /哨钟 → 移动风墙/)
  const d = structuredClone(s)
  play(d, 'cut/west')
  assert.equal(d.battle!.field!.progress, 0)
  play(d, 'wing', 'cut/east')
  assert.match(d.battle!.hint, /东碑/)
  assert.ok(d.battle!.defeated)
  advance(d, { type: 'retreat' })
  assert.equal(d.map, 'summit')
  assert.equal(d.journey!.finale, 'chorus')
  assert.deepEqual(d.journey!.relays, ['grove', 'salt'])
  play(s, 'mute', 'cut/west', 'cut/north')
  assert.equal(s.battle!.field!.progress, 1)
  play(s, 'wing', 'cut/north')
  play(s, 'mute', 'cut/east')
  play(s, 'shield', 'light')
  assert.equal(s.panel?.text, '没有旧回声了。')
  victory(s, 'chorusDrum')
  assert.ok(!s.flags.chorusAnswered && !s.journey?.ending)
})

test('四条终章 · 拆机关只停机械拍，天气照常，不能靠清血取胜', () => {
  const watch = ending('summitWatch')
  watch.battle!.enemies[0].hp = 1
  play(watch, 'attack', 'seal')
  assert.equal(watch.battle!.field!.progress, 1)
  play(watch, 'seal')
  assert.equal(watch.battle!.field!.misses, 1)
  const road = ending('summitRoad')
  road.battle!.enemies[0].hp = 1
  play(road, 'attack', 'send/pile')
  assert.equal(road.battle!.field!.misses, 1)
  play(road, 'send/pile')
  play(road, 'build')
  assert.equal(road.battle!.field!.progress, 1)
  const tide = ending('summitTide', 'relay')
  tide.battle!.enemies[0].hp = 1
  play(tide, 'ask', 'isolate', 'attack')
  play(tide, 'flow', 'collect/late')
  play(tide, 'open', 'lead')
  assert.equal(tide.battle!.field!.progress, 1)
  play(tide, 'follow')
  assert.equal(tide.battle!.field!.misses, 1)
  const chorus = ending('chorusDrum')
  chorus.battle!.enemies[0].hp = 1
  play(chorus, 'attack', 'cut/west')
  assert.equal(chorus.battle!.field!.progress, 1)
  play(chorus, 'cut/north')
  assert.equal(chorus.battle!.field!.misses, 1)
  assert.equal(chorus.battle!.field!.progress, 1)
})

test('漏潮后可在候潮台直接等到下一潮，不能补发透支的行动', () => {
  const s = ending('summitTide', 'relay')
  play(s, 'ask')
  assert.ok(s.battle!.field!.missed)
  assert.ok(!skillsFor(s, 'hero').some((k) => k.id === 'collect'))
  play(s, 'nextTide')
  assert.equal(s.battle!.round, 7)
  assert.equal(s.battle!.field!.misses, 1)
  play(s, 'ask', 'isolate')
  play(s, 'flow', 'collect/late')
  play(s, 'open', 'lead', 'pick')
  play(s, 'follow', 'isolate')
  play(s, 'close', 'flow')
  victory(s, 'summitTide')
})

test('掩护后的机关判定只播一次，挡住的威胁发出独立动作', () => {
  const s = encounter('ridgeRivets')
  assert.ok(
    play(s, 'press', 'lever').some((e) => e.skill === 'pry' && e.guarded && e.actor === 'ridgeRivets0')
  )
  const d = encounter('relayGroveBattle')
  play(d, 'tail', 'pad')
  const hits = play(d, 'loop').filter((e) => e.skill === 'hook')
  assert.equal(hits.length, 1)
  assert.ok(hits[0].hp < 0)
  assert.match(hits[0].text, /漏拦/)
  const t = ending('summitWatch')
  play(t, 'door', 'seal')
  const shielded = play(t, 'seal', 'flame', 'launch')
  assert.equal(shielded.filter((e) => e.skill === 'launch').length, 1)
})

test('仅有一人值守且无法复苏时，可退回整备；仍有药品能先复苏搭档', () => {
  const s = ending('summitWatch')
  s.party.slice(1).forEach((p) => (p.hp = 0))
  const d = structuredClone(s)
  d.items.herb = 0
  play(d, 'door')
  assert.ok(d.battle!.defeated)
  assert.match(d.battle!.hint, /换手/)
  advance(d, { type: 'retreat' })
  assert.equal(d.map, 'summit')
  assert.ok(d.party.every((a) => a.hp === a.maxHp))
  play(s, 'herb/healer')
  assert.ok(!s.battle!.defeated)
  assert.ok(s.party[3].hp > 0)
})
