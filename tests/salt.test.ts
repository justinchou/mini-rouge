import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import { travel } from '../server/journey'
import { actor } from '../server/party'
import { authenticate, db, session } from '../server/store'
import { assignMove, orderFor } from '../shared/combat'
import {
  ITEMS,
  objective,
  quests,
  skillsFor,
  visible,
  type GameState,
  type Move,
  type Role
} from '../shared/game'
import { canRelay, canVisitCapital } from '../shared/journey'
import { landReady, landPoints } from '../shared/lands'

const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']
type Other = 'grove' | 'harbor'

function persist(s: GameState) {
  Object.assign(s, JSON.parse(JSON.stringify(s)))
}

function visit(s: GameState, suffix: string, ...choices: string[]) {
  const id = /^(ridge|harbor|grove)/.test(suffix) ? suffix : 'salt' + suffix
  assert.ok(visible(s, id), '不能访问 ' + id + ' · ' + JSON.stringify(objective(s)))
  const point = landPoints(s.map).find((p) => p.id === id)
  advance(s, { type: 'interact', id, position: point && { x: point.x, z: point.z } })
  let text = s.panel?.text || ''
  for (const key of choices) {
    persist(s)
    if (key === 'close') advance(s, { type: 'close' })
    else {
      assert.ok(
        s.panel?.choices.some((c) => c.id === key),
        id + ' · 缺少 ' + key + ' · ' + JSON.stringify(s.panel)
      )
      advance(s, { type: 'choose', id: key })
    }
    text += '\n' + (s.panel?.text || '')
  }
  if (s.panel && !s.panel.choices.length) advance(s, { type: 'next' })
  assert.equal(s.panel, null, id + ' · 未关面板 ' + JSON.stringify(s.panel))
  if (s.map === 'salt' && !s.battle) {
    const next = objective(s)
    assert.ok(next.ids.length && next.ids.every((key) => visible(s, key)), id + ' → ' + JSON.stringify(next))
  }
  return text
}

// 北岭通车实战的低值队伍。选其他两地时，从三路坡实际前往，再带回学到的本领。
function arrive(lead: Role = 'hero', previous: Other[] = []) {
  const s = initialState(lead)
  s.party = [lead, ...roles.filter((r) => r !== lead)].map((r) => actor(r, 10, 6))
  s.party[0].name = '白曜'
  s.flags = { named: true, dawn: true, ridgeOpen: true, ridgeArrow: true, ridgeAnchor: true }
  s.journey = { visited: ['ridge'], nodes: ['ridge', 'fork'], regions: [], choices: {}, relays: [] }
  travel(s, 'ridge', 'ridgeFork')
  for (const map of previous) investigate(s, map)
  visit(s, 'ridgeFork', 'salt')
  visit(s, 'ridgeSalt')
  assert.equal(s.map, 'salt')
  assert.equal(s.entry, '')
  return s
}

function orders(s: GameState, ...commands: string[]) {
  let moves: Move[] = []
  for (const [i, actor] of roles.entries()) {
    if (orderFor(s, moves, actor)) continue
    const [skill, target] = (commands[i] || 'guard').split('/')
    const entry = skillsFor(s, actor).find((k) => k.id === skill)
    assert.ok(entry && !entry.disabled, s.battle?.id + ' ' + s.battle?.round + ' ' + actor + ' ' + skill)
    moves = assignMove(s, moves, actor, { actor, skill, target: target || entry.targets[0].id })
  }
  return moves
}

function play(s: GameState, ...commands: string[]) {
  const events = advance(s, { type: 'turn', moves: orders(s, ...commands) })
  persist(s)
  if (s.panel?.kind === 'victory') advance(s, { type: 'next' })
  return events
}

function tour(s: GameState, map: Other, ...steps: string[]) {
  for (const step of steps) {
    const [point, ...actions] = step.split(' ')
    visit(s, map + point, ...actions)
  }
}

function investigate(s: GameState, map: Other) {
  visit(s, 'ridgeFork', map)
  if (map === 'harbor') {
    visit(s, 'ridgeHarbor')
    tour(
      s,
      map,
      'Lan book',
      'Fish down spine',
      'Net down eyes',
      'Soup down chip',
      'Tags flip full',
      'Soup manifest',
      'Dike left right slant spring',
      'Line follow',
      'Crab block back shade',
      'Cage weight1 weight2 balance arrow lamp up',
      'Desk shut pump',
      'Roll',
      'Dry',
      'Shaft',
      'Desk normal wave well compare stopWell',
      'Model turn',
      'West wipe east',
      'East wipe west',
      'West open',
      'Flag turn',
      'West open',
      'Flag straight far',
      'Flag focus west',
      'Dike scope',
      'Gauge measure',
      'Shoal measure',
      'Beam measure',
      'Reef measure',
      'Model reef pilot',
      'Tow start'
    )
    play(s, 'lamp', 'loosen')
    play(s, 'mirror/east', 'rail')
    play(s, 'ring/stern')
    play(s, 'ring/bow', 'pawl')
    play(s, 'dock')
    tour(
      s,
      map,
      'Dock catch',
      'Bowl fit knock',
      'Lens align day',
      'Dock ship',
      'Soup shore',
      'Lens ship confirmShip',
      'Station ridge'
    )
  } else {
    visit(s, 'ridgeGrove')
    tour(
      s,
      map,
      'Root tap two',
      'Path one walk',
      'Bark two one',
      'Cen list',
      'Short',
      'Long',
      'Pounce look basket hold try push',
      'Birch marks',
      'Well',
      'Kiln',
      'East below',
      'Line lower',
      'Floor one drop turn arrow',
      'High hang brick brick brick',
      'Low hang brick brick brick',
      'Load sisters bed',
      'Rescue high start'
    )
    play(s, 'haul/high')
    play(s, 'haul/high', 'cog')
    play(s, 'haul/low', 'brace/low')
    play(s, 'haul/low')
    play(s, 'haul/low', 'brace/low')
    play(s, 'haul/low')
    tour(
      s,
      map,
      'Ward count letters',
      'Post dry',
      'Stove inspect coal',
      'Water inspect cen',
      'Wheel inspect tao',
      'Water knock small',
      'Pear read untie pear home',
      'Listen post clip southwest back',
      'Crown walk ring',
      'Cart walk ring',
      'Bell post leave',
      'Gate ridge'
    )
  }
  assert.equal(s.entry, 'ridgeFork')
}

function soup(s: GameState) {
  assert.throws(() => advance(s, { type: 'interact', id: 'saltDoor' }))
  let text = visit(s, 'Shuo', ...(s.journey?.core || s.flags.capitalProjection ? ['call'] : []), 'spoon')
  visit(s, 'Wheel', '果', '轮')
  visit(s, 'Hoof', '蹄')
  visit(s, 'Pin', '针')
  visit(s, 'Pot', '锅')
  visit(s, 'Light', '灯')
  assert.ok(!visible(s, 'saltRope'))
  visit(s, 'Fruit', '果')
  const count = visit(
    s,
    'Rope',
    ...(s.journey?.keepsake === 'knot' ? ['knot'] : []),
    'pull',
    'turn',
    'two',
    'guest',
    'demo',
    'pair'
  )
  assert.match(count, /轮家两位车主和修车匠老梁/)
  text += visit(s, 'Hook', 'first', 'hang', 'read', 'tap')
  return text + count
}

function herd(s: GameState, fight = false) {
  const gold = s.gold,
    herb = s.items.herb
  assert.match(visit(s, 'Herd', 'water', 'side', 'front', 'close'), /蹄尖/)
  if (fight) {
    visit(s, 'Herd', 'cloth', 'fight')
    assert.equal(s.battle?.id, 'saltHerd')
    const hits = play(s, 'lure', 'arrow', 'lightning', 'glow')
    assert.ok(!hits.some((e) => e.skill === 'rush' && e.hp < 0))
    for (let i = 0; i < 6 && s.battle; i++) play(s, 'slash', 'arrow', 'lightning', 'glow')
  } else visit(s, 'Herd', 'cloth', 'sack', 'front', 'side')
  assert.ok(!s.battle && s.flags.saltHerd)
  assert.equal(!!s.flags.saltCalm, !fight)
  assert.equal(s.gold, gold + 20)
  assert.equal(s.items.herb, herb + 1)
  assert.throws(() => advance(s, { type: 'interact', id: 'saltHerd' }))
}

function west(s: GameState) {
  visit(s, 'Track', 'rub', 'south', 'north')
  return visit(s, 'Knee', 'take')
}

function frame(s: GameState, proof = 'saltKnee') {
  assert.equal(s.items.saltFoot, 1)
  visit(s, 'Seam', 'pick')
  assert.match(visit(s, 'Map'), /灶待查/)
  visit(s, 'East', 'pick', 'stamp', 'blow', 'knife')
  visit(s, 'Middle', 'pick', 'blow', 'close')
  visit(s, 'Sample', 'check')
  visit(s, 'West', 'pick', 'blow', 'knife', 'stamp')
  visit(s, 'Middle', 'stamp', 'knife')
  const plots = visit(s, 'Map', 'rut', 'flat', 'ash', 'west', 'east', 'middle')
  assert.match(plots, /六个孔/)
  assert.match(plots, /黑晶透光/)
  visit(s, 'Door', 'flag', 'west', 'north', 'south', 'east', proof, 'outline')
  const rods = visit(s, 'Poles', 'round', 'flat', 'stone', 'wall', 'short', 'long', 'south', 'north', 'beam')
  assert.match(rods, /铜针往西滑/)
  assert.equal(s.items.saltFoot, undefined)
  visit(s, 'Ditch', 'roll3', 'roll1', 'roll2', 'out1', 'out2', 'out3', 'block2', 'block3', 'block1')
  const light = visit(s, 'Wind', 'fire', 'outside', 'inside', 'cover')
  visit(s, 'Door', 'spoon', 'join', 'right', 'left')
  assert.ok(s.flags.saltBowl)
  assert.ok(!visible(s, 'saltLan'))
  return light
}

function practice(s: GameState) {
  visit(s, 'Practice', 'hammer', 'turn', 'west', 'north', 'hammer', 'brace3')
  assert.equal(s.puzzle.saltBrace, 3)
  visit(s, 'Practice', 'brace1')
  visit(s, 'Beast', 'touch')
  assert.ok(s.flags.saltLamp)
  assert.equal(s.puzzle.saltBrace, 1)
}

function wind(s: GameState, help = false) {
  if (help) practice(s)
  visit(s, 'Wind', 'start')
  assert.equal(s.battle?.id, 'saltWind')
  if (help) {
    play(s, 'stake/west')
    assert.ok(s.battle?.field?.used)
    play(s, 'hammer/west', 'stake/north', 'foot/north')
    assert.ok(s.battle?.field?.shadeUsed)
    play(s, 'steady/south', '', 'hammer/north')
    play(s, 'hammer/south', 'shade')
  } else {
    play(s, 'stake/north')
    play(s, 'hammer/north', 'stake/south', 'shade')
    assert.deepEqual(s.battle?.field?.stakes, [0, 2, 1])
    play(s, 'hammer/south', 'stake/west')
    play(s, 'hammer/west', 'shade')
  }
  play(s, 'lift', 'beam')
  assert.ok(s.flags.saltWind && !s.battle)
}

function family(s: GameState) {
  visit(s, 'Door', 'enter')
  assert.equal(s.entry, 'saltLan')
  assert.equal(s.position, null)
  assert.ok(!visible(s, 'saltStation') && !visible(s, 'saltJi'))
  visit(s, 'Lan', 'give', 'one', 'three', 'two')
  visit(s, 'Liang', 'chop')
  visit(s, 'Cases', 'look2', 'look1', 'close')
  visit(s, 'Curtain', 'leave')
  assert.equal(s.entry, 'saltDoor')
  visit(s, 'Door', 'enter')
  visit(s, 'Cases', 'look0', 'tin', 'china', 'wood')
  const gesture = visit(s, 'Ji', 'sit', 'right', 'view', 'right', 'close')
  assert.equal(s.puzzle.saltView, 1)
  assert.ok(!s.flags.saltName)
  assert.match(visit(s, 'Ji', 'left', 'hat', 'promise'), /那太好了/)
  assert.ok(quests(s).some((q) => q.name === '第一场雪' && q.text.includes('已遗失')))
  visit(s, 'Curtain', 'leave')
  return gesture
}

function route(s: GameState, roam: boolean) {
  visit(s, 'Door', 'needle')
  const trace = visit(s, 'Needle', 'south', 'east', 'trace', 'screen', 'today', 'day', 'e', 'nw', 'se')
  if (roam) visit(s, 'Dune', 'swap')
  visit(s, 'Well', 'take')
  visit(s, 'Spring', 'swap')
  visit(s, 'Water', 'pour')
  if (!roam) visit(s, 'Dune', 'swap')
  visit(s, 'Hook', 'roam', 'close')
  visit(s, 'Hook', 'station', 'back', 'close')
  visit(s, 'Station', 'ridge')
  assert.equal(s.entry, 'ridgeFork')
  assert.equal(s.journey?.choices.salt, undefined)
  assert.ok(!s.legacy?.keepsakes.includes('knot'))
  advance(s, { type: 'travel', map: 'salt' })
  advance(s, { type: 'interact', id: 'saltHook' })
  assert.throws(() => advance(s, { type: 'choose', id: 'confirmStation' }))
  advance(s, { type: 'close' })
  if (roam) visit(s, 'Hook', 'roam', 'confirmRoam')
  else visit(s, 'Hook', 'station', 'confirmStation')
  visit(s, 'Hook')
  assert.equal(s.journey!.choices.salt, roam ? 'roam' : 'station')
  assert.equal(s.journey!.regions.filter((x) => x === 'salt').length, 1)
  assert.equal(s.legacy?.keepsakes.filter((x) => x === 'knot').length, 1)
  return trace
}

function shoes(s: GameState) {
  visit(s, 'Shoes', 'heel', 'front', 'back')
  visit(s, 'Bench', 'take')
  visit(s, 'Rope', 'weight', 'heavy', 'light', 'equal')
  assert.match(visit(s, 'Bench'), /新鞋/)
  assert.ok(s.flags.saltCoat)
  assert.equal(s.items.saltCoat, 1)
  const hero = s.party.find((a) => a.id === 'hero')!,
    prior = hero.def
  advance(s, { type: 'equip', id: 'saltCoat', target: 'hero' })
  assert.equal(ITEMS.saltCoat.power, 4)
  assert.equal(hero.def, prior + 4)
  assert.equal(s.items.saltCoat, undefined)
}

function sides(s: GameState, roam: boolean) {
  const before = s.items.tea
  visit(s, 'Seam', 'flat', 'hang', 'outside', 'lining', 'plain', 'cross', 'rehang')
  const carrier = roam ? 'Cart' : 'Carrier'
  visit(s, carrier, 'give')
  visit(s, carrier)
  assert.equal(s.items.tea, before + 1)
  if (roam) visit(s, 'Family', 'tickets')
  else {
    visit(s, 'Door', 'enter')
    visit(s, 'Liang', 'tickets')
    visit(s, 'Curtain', 'leave')
  }
  assert.ok(s.flags.saltTickets && !s.flags.saltSnow)
  visit(s, 'Tickets', 'right', 'cup', 'swap', 'switch', 'stamp')
  assert.ok(s.flags.saltSnow)
  assert.match(visit(s, 'Tickets'), /松针/)
  assert.ok(quests(s).find((q) => q.name === '第一班去看雪的车')?.done)
}

test('白盐原第一站 · 四职业走七幕，西沟安抚或实战、错解恢复、两种去留和支线回访', () => {
  for (const role of roles) {
    const s = arrive(role),
      roam = role === 'hero' || role === 'mage'
    const first = soup(s)
    if (role === 'hero') assert.match(first, /白曜把盾/)
    herd(s, role === 'ranger')
    assert.ok(!visible(s, 'saltSignal') && !visible(s, 'saltPouch'))
    const second = west(s)
    if (role === 'ranger') assert.match(second, /白曜一路倒退/)
    const fourth = frame(s)
    if (role === 'mage') assert.match(fourth, /白曜拿灯/)
    wind(s, roam)
    const sixth = family(s)
    if (role === 'healer') assert.match(sixth, /白曜把杯子/)
    route(s, roam)
    assert.ok(!canVisitCapital(s))
    visit(s, 'Station', 'ridge')
    advance(s, { type: 'travel', map: 'salt' })
    assert.equal(visible(s, 'saltDoor'), !roam)
    shoes(s)
    sides(s, roam)
    assert.ok(quests(s).some((q) => q.name === '第一场雪' && q.text.includes('已遗失')))
  }
})

test('白盐原第二站 · 灯坡倒序与东脊双凿，改道后补查，保留各自进度', () => {
  for (const region of ['grove', 'harbor'] as const) {
    const s = arrive('mage', [region])
    const text = soup(s)
    herd(s)
    visit(s, 'Track', 'rub', 'close')
    const lamp = region === 'harbor'
    assert.equal(visible(s, 'saltSignal'), lamp)
    assert.equal(visible(s, 'saltPouch'), !lamp)
    assert.match(text, lamp ? /举起两盏灯/ : /翻起水袋/)
    if (lamp) {
      visit(s, 'Signal', 'agree', 'high', 'close')
      visit(s, 'Station', 'ridge')
      advance(s, { type: 'travel', map: 'salt' })
      visit(s, 'Signal', 'low', 'top', 'west', 'east')
      visit(s, 'Shard', 'take')
    } else {
      visit(s, 'Pouch', 'turn')
      visit(s, 'Shelter', 'single', 'double')
      visit(s, 'Rail', 'take')
    }
    visit(s, 'Track', 'north')
    visit(s, 'Knee', 'take')
    frame(s, lamp ? 'saltShard' : 'saltRail')
    visit(s, 'Knee')
    assert.equal(s.items.saltFoot, undefined)
    wind(s)
    family(s)
    assert.match(route(s, lamp), lamp ? /回话那么快/ : /撤离册/)
    assert.deepEqual(s.journey?.regions, [region, 'salt'])
    assert.ok(canVisitCapital(s))
    if (landReady('capital')) {
      visit(s, 'Station', 'capital')
      assert.equal(s.map, 'capital')
      advance(s, { type: 'travel', map: 'salt' })
      assert.equal(s.map, 'salt')
    }
  }
})

function gates() {
  const s = arrive()
  soup(s)
  herd(s)
  west(s)
  frame(s)
  return s
}

test('护胸实际减伤，迎风裸桩松回，两次漏沙失败、退回试风与老兽重试', () => {
  const s = gates(),
    plain = structuredClone(s)
  shoes(s)
  for (const team of [plain, s]) {
    visit(team, 'Wind', 'start')
    advance(team, { type: 'formation', order: ['healer', 'ranger', 'mage', 'hero'] })
  }
  const protectedHp = play(s, 'cover', 'stake/west').find((e) => e.skill === 'claw')!.hp
  const plainHp = play(plain, 'cover', 'stake/west').find((e) => e.skill === 'claw')!.hp
  assert.ok(protectedHp > plainHp)
  assert.deepEqual(s.battle?.field?.stakes, [0, 0, 0])
  for (let i = 0; i < 3; i++) play(s)
  assert.ok(s.battle?.defeated)
  advance(s, { type: 'retreat' })
  assert.ok(s.map === 'salt' && !s.battle && s.flags.saltBowl)
  practice(s)
  visit(s, 'Wind', 'start')
  play(s, 'stake/west')
  for (let i = 0; i < 5; i++) play(s)
  const defeated = structuredClone(s)
  assert.ok(defeated.battle?.defeated)
  advance(defeated, { type: 'retry' })
  assert.equal(defeated.battle!.field!.misses, 0)
  assert.ok(!defeated.battle!.field!.used && !defeated.battle!.field!.shadeUsed)
  play(defeated, 'stake/west')
  play(defeated, 'hammer/west', 'stake/north', 'foot/north')
  assert.ok(defeated.battle?.field?.used && defeated.battle.field.shadeUsed)
  play(defeated, 'steady/south', '', 'hammer/north')
  play(defeated, 'hammer/south', 'shade')
  play(defeated, 'lift', 'beam')
  assert.ok(defeated.flags.saltWind)
})

function third(roam: boolean) {
  const s = arrive('ranger', ['harbor', 'grove'])
  s.journey!.core = 'ferry'
  s.journey!.keepsake = 'knot'
  s.flags.ridgeSeat = true
  const intro = soup(s)
  assert.match(intro, /车底下伸出一只手/)
  assert.ok(s.flags.saltKnot && s.flags.saltPulled)
  herd(s)
  visit(s, 'Pouch', 'turn')
  visit(s, 'Signal', 'agree', 'low', 'close')
  west(s)
  frame(s)
  visit(s, 'Signal', 'high', 'east')
  visit(s, 'Shard', 'take')
  visit(s, 'Shelter', 'double')
  visit(s, 'Rail', 'take')
  assert.equal(s.items.saltFoot, undefined)
  assert.ok(s.flags.saltKnee && s.flags.saltRail && s.flags.saltShard)
  wind(s, true)
  family(s)
  assert.match(route(s, roam), /三条线/)
  assert.deepEqual(s.journey?.regions, ['harbor', 'grove', 'salt'])
  assert.ok(!canRelay(s, 'salt'))
  // 专属线与王城旧室的边界状态。当地所有接力动作通过 advance 发送。
  s.legacy!.endings = ['road']
  Object.assign(s.journey!, { story: 'road', score: true, evidence: true })
  assert.ok(!canRelay(s, 'salt'))
  s.journey!.record = true
  assert.ok(canRelay(s, 'salt'))
  return s
}

function elsewhere(s: GameState, region: Other) {
  advance(s, { type: 'travel', map: region })
  const first = s.journey!.relays[0]
  if (region === 'harbor') {
    tour(
      s,
      region,
      'Dock borrow',
      'Fish cover',
      'Net cover',
      'Soup cover',
      'Fish blink',
      'Relay still reef',
      first === 'salt'
        ? 'Dock gap4 scarf send'
        : first === 'grove'
          ? 'Dock gap3 scarf send'
          : 'Dock gap2 half send'
    )
  } else {
    tour(s, region, 'Crown relay', 'Relay loose', 'Curtain screen raise', 'Relay bird grip unlink start')
    play(s, 'tail', 'pad')
    play(s, 'loop', 'deflect')
    play(s, 'reel', 'pad')
    play(s, 'pass', 'deflect')
    tour(
      s,
      region,
      first === 'salt'
        ? 'Relay gap4 tight send'
        : first === 'harbor'
          ? 'Relay gap2 tight send'
          : 'Relay gap3 low send'
    )
  }
  advance(s, { type: 'travel', map: 'salt' })
}

test('第三站 · 迁徙或建站后按风搭布，首发改序、两种来信、无额外奖励和第三棒', () => {
  for (const roam of [true, false]) {
    const s = third(roam),
      site = roam ? 'Cart' : 'Shuo'
    const inventory = structuredClone({ party: s.party, items: s.items, gold: s.gold })
    visit(s, site, 'borrow')
    visit(
      s,
      'Relay',
      ...(roam ? ['plant'] : []),
      'west',
      'se',
      'north',
      'north',
      'south',
      'south',
      'se',
      'lip',
      'clip',
      'thread',
      'slack',
      'tight',
      'straight',
      'hold'
    )
    assert.ok(s.flags.relaySaltEcho)
    visit(s, 'Peg', 'remove')
    const switched = structuredClone(s),
      thirdOnly = structuredClone(s)
    visit(s, 'Relay', 'loose', 'pull', 'pull', 'loose', 'pull', 'loose', 'press', 'close')
    assert.equal(s.journey?.relays.length, 0)
    const delayed = structuredClone(s)
    visit(s, 'Relay', 'send')
    assert.deepEqual(s.journey?.relays, ['salt'])
    assert.equal(s.puzzle.relaySaltBeat, 4)
    assert.match(visit(s, site), /耳朵/)
    visit(s, 'Relay')
    assert.deepEqual({ party: s.party, items: s.items, gold: s.gold }, inventory)
    assert.equal(s.puzzle.saltBrace, 1)
    assert.ok(s.flags.saltLamp && s.flags.saltName && s.flags.saltWind)
    const second = roam ? 'harbor' : 'grove'
    elsewhere(s, second)
    assert.deepEqual(s.journey!.relays, ['salt', second])
    assert.equal(roam ? s.puzzle.relayHarborBeat : s.puzzle.relayGroveBeat, 4)
    elsewhere(delayed, 'harbor')
    assert.match(visit(delayed, 'Relay', 'gap1', 'gap2', 'close'), /新信/)
    visit(delayed, 'Relay', 'release')
    assert.equal(delayed.puzzle.relaySaltBeat, 2)
    assert.deepEqual(delayed.journey?.relays, ['harbor', 'salt'])
    elsewhere(switched, 'grove')
    visit(switched, 'Relay', 'gap4', 'gap3', 'release')
    assert.equal(switched.puzzle.relaySaltBeat, 3)
    assert.deepEqual(switched.journey?.relays, ['grove', 'salt'])
    elsewhere(thirdOnly, second)
    elsewhere(thirdOnly, roam ? 'grove' : 'harbor')
    assert.ok(!visible(thirdOnly, 'saltRelay'))
    assert.throws(() => advance(thirdOnly, { type: 'interact', id: 'saltRelay' }))
    assert.deepEqual(thirdOnly.journey?.relays, roam ? ['harbor', 'grove'] : ['grove', 'harbor'])
  }
})

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test('双端风眼 · 落锤响应丢失，换端读回，旧请求重发不推进第二次', { skip: !isolated }, async (t) => {
  const s = gates()
  visit(s, 'Wind', 'start')
  play(s, 'stake/north')
  const username = 'salt_' + randomUUID().slice(0, 10),
    password = randomUUID()
  const client = await authenticate(username, password, true)
  t.after(async () => {
    try {
      await db.execute('DELETE FROM adventure_players WHERE username=?', [username])
    } finally {
      await db.end()
    }
  })
  const other = await authenticate(username, password, false)
  await db.execute('UPDATE adventure_players SET state=?,version=? WHERE username=?', [
    JSON.stringify(s),
    s.version,
    username
  ])
  const hammer = {
    username,
    version: s.version,
    requestId: randomUUID(),
    action: { type: 'turn' as const, moves: orders(s, 'hammer/north', 'stake/south', 'shade') }
  }
  await session(client, hammer)
  const restored = await session(other)
  assert.deepEqual(restored.state.battle?.field?.stakes, [0, 2, 1])
  assert.deepEqual((await session(other, hammer)).state, restored.state)
  await assert.rejects(session(other, { ...hammer, requestId: randomUUID() }), /另一台设备/)
  let current = restored
  for (const commands of [
    ['hammer/south', 'stake/west'],
    ['hammer/west', 'shade'],
    ['lift', 'beam']
  ]) {
    const send = {
      username,
      version: current.state.version,
      requestId: randomUUID(),
      action: { type: 'turn' as const, moves: orders(current.state, ...commands) }
    }
    current = await session(other, send)
  }
  assert.ok(current.state.flags.saltWind && !current.state.battle)
  assert.deepEqual((await session(client, hammer)).state, current.state)
})
