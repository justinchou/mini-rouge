import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { advance } from '../server/engine'
import { completeRegion, completeRelay } from '../server/journey'
import { authenticate, db, session } from '../server/store'
import { ITEMS, visible, objective, quests, skillsFor, type GameState, type Role } from '../shared/game'
import { canRelay, canVisitCapital } from '../shared/journey'
import { landReady } from '../shared/lands'
import { points } from '../shared/lands/grove'
import { team, turn } from './grove-play'

function visit(s: GameState, suffix: string, ...actions: string[]) {
  const id = /^(ridge|harbor)/.test(suffix) ? suffix : 'grove' + suffix
  assert.ok(visible(s, id), id + ' 不可见，当前目标 ' + JSON.stringify(objective(s)))
  const point = points.find((v) => v.id === id)
  advance(s, { type: 'interact', id, position: point && { x: point.x, z: point.z } })
  let text = s.panel?.text || ''
  for (const key of actions) {
    if (key === 'close') advance(s, { type: 'close' })
    else {
      assert.ok(
        s.panel?.choices.some((v) => v.id === key),
        id + ' ' + key + ' ' + JSON.stringify(s.panel)
      )
      advance(s, { type: 'choose', id: key })
    }
    text += '\n' + (s.panel?.text || '')
    Object.assign(s, JSON.parse(JSON.stringify(s)))
  }
  if (s.panel && !s.panel.choices.length) advance(s, { type: 'next' })
  assert.equal(s.panel, null, id + ' 未结束 ' + JSON.stringify(s.panel))
  if (s.map === 'grove' && !s.battle) {
    const goal = objective(s)
    assert.ok(goal.ids.length && goal.ids.every((key) => visible(s, key)), id + ' → ' + JSON.stringify(goal))
  }
  return text
}

function arriving(s: GameState) {
  visit(s, 'ridgeFork', 'grove')
  visit(s, 'ridgeGrove')
  assert.equal(s.map, 'grove')
  assert.equal(s.entry, '')
}

function opening(s: GameState, fight = false) {
  assert.throws(() => advance(s, { type: 'interact', id: 'groveBell' }))
  const hand = visit(s, 'Root', 'pull', 'tap', 'one', 'two')
  const path = visit(s, 'Path', 'two', 'one', s.party[0].id === 'hero' ? 'shield' : 'walk')
  if (s.party[0].id === 'hero') assert.match(path, /你翻过盾/)
  if (s.party[0].id === 'healer') assert.match(hand, /你把手摊平/)
  visit(s, 'Bark', 'one', 'flip', 'two', 'two', 'flip', 'one')
  const list = visit(s, 'Cen', 'list')
  visit(s, 'Long')
  assert.ok(!visible(s, 'grovePounce'))
  visit(s, 'Short')
  const old = s.gold,
    herbs = s.items.herb
  const text = visit(s, 'Pounce', 'look', 'basket', 'touch', 'hold', 'try', 'pull', fight ? 'fight' : 'push')
  if (s.party[0].id === 'ranger') assert.match(text, /你认出了活结/)
  if (fight) {
    assert.equal(s.battle?.id, 'grovePounce')
    turn(s, 'branch', 'arrow', 'lightning', 'glow')
    for (let i = 0; i < 8 && s.battle; i++) turn(s, 'attack', 'attack', 'attack', 'attack')
    assert.equal(s.panel?.kind, 'victory')
    advance(s, { type: 'next' })
  }
  assert.ok(s.flags.grovePounce)
  assert.ok(!visible(s, 'grovePounce'))
  assert.match(visit(s, 'Tracks'), /四枚爪印/)
  assert.match(visit(s, 'Qing'), /肩铃/)
  assert.equal(s.gold, old + 20)
  assert.equal(s.items.herb, herbs + 1)
  return list
}

function marks(s: GameState) {
  visit(s, 'Birch', 'marks')
  visit(s, 'East', 'above', 'below')
  visit(s, 'Well')
  assert.match(visit(s, 'Line'), /没查过/)
  visit(s, 'Kiln')
}

function rescueSetup(s: GameState, low = false, practice = true) {
  assert.ok(!visible(s, 'groveFloor'))
  visit(s, 'Line', 'west', 'kiln', 'upper', 'lower')
  assert.ok(!visible(s, 'groveLoad'))
  visit(s, 'Floor', 'two', 'one', 'drop', 'turn', 'tug', 'arrow')
  visit(s, 'High', 'hang', 'brick', 'close')
  visit(s, 'Gate', 'ridge')
  assert.equal(s.entry, 'ridgeFork')
  advance(s, { type: 'travel', map: 'grove' })
  assert.equal(s.puzzle.groveHigh, 1)
  assert.match(visit(s, 'High', 'brick', 'brick'), /软网/)
  visit(s, 'Low', 'hang', 'brick', 'hang', 'brick', 'brick', 'brick')
  const load = visit(s, 'Load', 'bed', 'split', 'tao', 'sisters', 'tao', 'bed')
  if (s.party[0].id === 'mage') assert.match(load, /你试停索轮/)
  if (practice) visit(s, 'Roll', 'low', 'high', 'low', 'cog', 'low', 'close')
  visit(s, 'Rescue', low ? 'high' : 'low', low ? 'low' : 'high', 'close')
  assert.equal(s.puzzle.groveBell, low ? 2 : 1)
}

function start(s: GameState) {
  visit(s, 'Rescue', 'start')
  assert.equal(s.battle?.id, 'groveRescue')
  assert.equal(s.battle?.hint.includes('下轮预告'), !!s.flags.grovePractice)
}

function rescue(s: GameState) {
  start(s)
  const high = s.puzzle.groveBell === 1
  turn(s, 'haul/high', high ? 'guard' : 'brace/high')
  turn(s, 'haul/high', 'cog')
  turn(s, 'haul/low', high ? 'brace/low' : 'guard')
  assert.equal(s.battle?.field?.chime, high ? 1 : 3)
  turn(s, 'haul/low')
  assert.match(s.battle!.field!.status, /老陶 起台/)
  turn(s, 'haul/low', 'brace/low')
  turn(s, 'haul/low')
  assert.ok(s.flags.groveRescue && !s.battle)
  advance(s, { type: 'next' })
  assert.equal(s.puzzle.groveChime, high ? 1 : 3)
  assert.ok(quests(s).some((q) => q.text.includes('第 ' + s.puzzle.groveChime + ' 轮')))
  assert.match(visit(s, 'Rescue'), /肩铃在第/)
}

function home(s: GameState) {
  visit(s, 'Ward', 'count', 'letters')
  visit(s, 'Post', 'dry')
  assert.match(visit(s, 'Stove', 'inspect', 'cen', 'coal'), /退了回来/)
  visit(s, 'Water', 'inspect', 'tao', 'cen')
  assert.ok(!visible(s, 'grovePear'))
  visit(s, 'Wheel', 'inspect', 'tao')
  visit(s, 'Water', 'knock', 'big', 'small')
  assert.match(visit(s, 'Pear', 'read', 'untie', 'pear', 'home'), /下班/)
  assert.ok(quests(s).some((q) => q.text.includes('想不起青禾第一声')))
  const compass = visit(s, 'Listen', 'cart', 'post', 'clip', 'west', 'south', 'southwest', 'back')
  visit(s, 'Cart', 'walk', 'ring')
  assert.ok(!visible(s, 'groveBell'))
  visit(s, 'Gate', 'ridge')
  advance(s, { type: 'travel', map: 'grove' })
  visit(s, 'Crown', 'walk', 'ring')
  return compass
}

function decide(s: GameState, post: boolean) {
  assert.match(visit(s, 'Bell', 'post', 'back', 'cart', 'close'), /远户要自己赶来/)
  assert.ok(!s.journey!.choices.grove && !s.legacy?.keepsakes.includes('whistle'))
  visit(s, 'Gate', 'ridge')
  advance(s, { type: 'travel', map: 'grove' })
  if (post) visit(s, 'Bell', 'post', 'leave')
  else visit(s, 'Bell', 'cart', 'mount')
  visit(s, 'Gate', 'ridge')
  assert.equal(s.entry, 'ridgeFork')
  advance(s, { type: 'travel', map: 'grove' })
  assert.match(visit(s, 'Bell'), post ? /夜班表/ : /车次板/)
  assert.equal(s.journey!.choices.grove, post ? 'post' : 'cart')
  assert.equal(s.journey!.regions.filter((r) => r === 'grove').length, 1)
  assert.equal(s.legacy!.keepsakes.filter((k) => k === 'whistle').length, 1)
}

test('四职业完整七幕 · 两种猎套解法、分筐、排练、改挂肩铃、两次抉择及回访', () => {
  for (const role of ['hero', 'mage', 'ranger', 'healer'] as Role[]) {
    const s = team(role)
    arriving(s)
    opening(s, role === 'ranger')
    advance(s, { type: 'interact', id: 'groveBirch' })
    assert.throws(() => advance(s, { type: 'choose', id: 'sill' }))
    assert.throws(() => advance(s, { type: 'choose', id: 'knock' }))
    advance(s, { type: 'close' })
    marks(s)
    rescueSetup(s, role === 'mage', role !== 'healer')
    rescue(s)
    home(s)
    decide(s, role === 'hero' || role === 'ranger')
    assert.equal(canVisitCapital(s), false)
    assert.ok(!visible(s, 'groveRoad') && !visible(s, 'groveRelay'))
    assert.equal(s.gold, 70)
  }
})

test('三项委托可补领 · 披肩实穿生效，药篓赠茶和梨枝回访不重复发奖', () => {
  const s = team()
  arriving(s)
  opening(s)
  visit(s, 'Oak', 'accept')
  visit(s, 'Root', 'copy', 'back', 'kneel', 'front')
  visit(s, 'Inn', 'sign', 'copy', 'front')
  marks(s)
  rescueSetup(s)
  visit(s, 'Floor', 'copy', 'front')
  const xp = s.party[0].xp
  visit(s, 'Oak', 'cape')
  const def = s.party[0].def
  assert.equal(ITEMS.groveCape.power, 3)
  advance(s, { type: 'equip', id: 'groveCape', target: 'hero' })
  assert.equal(s.party[0].def, def + 3)
  visit(s, 'Oak')
  assert.equal(s.items.groveCape, undefined)
  assert.equal(s.party[0].xp, xp)
  start(s)
  assert.equal(skillsFor(s, 'hero').find((k) => k.id === 'slash')?.cost, 2)
  turn(s, 'haul/high')
  for (let i = 0; i < 3; i++) turn(s)
  assert.ok(s.battle?.defeated)
  advance(s, { type: 'retreat' })
  assert.equal(s.map, 'grove')
  assert.ok(!s.puzzle.groveChime && s.flags.grovePractice && s.puzzle.groveBell === 1)
  visit(s, 'Ward', 'rest')
  rescue(s)
  home(s)
  decide(s, true)
  const tea = s.items.tea
  visit(s, 'Packs', 'first', 'second')
  visit(s, 'Tao', 'pumice', 'heavy', 'notch', 'spin')
  visit(s, 'Wheel', 'deliver')
  visit(s, 'Wheel')
  visit(s, 'Tao')
  assert.equal(s.items.tea, tea + 1)
  visit(s, 'Pear', 'ask', 'window', 'road', 'tight', 'loop')
  assert.match(visit(s, 'Pear', 'catch'), /借了两堂课/)
  for (const name of ['药篓里的石头', '谁把树种歪了', '矮一点的路'])
    assert.ok(quests(s).some((q) => q.name === name && q.done))
})

function track(s: GameState, region: 'salt' | 'harbor') {
  s.map = region
  if (region === 'salt') completeRegion(s, 'salt', 'roam')
  else completeRegion(s, 'harbor', 'shore')
  s.map = 'ridge'
}

test('第三站 · 棚基与刻痕交替、雾港敲槌、改道和旧交点，保留机芯与在先接力', () => {
  const s = team('healer')
  track(s, 'salt')
  track(s, 'harbor')
  s.flags.capitalProjection = true
  Object.assign(s.journey!, { core: 'relay', relays: ['salt', 'harbor'] })
  arriving(s)
  assert.match(opening(s), /钳子/)
  visit(s, 'Birch', 'marks')
  visit(s, 'Well')
  visit(s, 'Birch', 'sill')
  visit(s, 'Kiln')
  visit(s, 'Sill', 'round', 'square', 'close')
  visit(s, 'Birch', 'knock')
  visit(s, 'Line', 'ropes', 'same', 'twice', 'pass', 'upper', 'close')
  assert.ok(s.flags.groveHammer && s.flags.groveWellMark)
  visit(s, 'Birch', 'sill')
  visit(s, 'Sill', 'sit')
  visit(s, 'Hatch', 'leaves')
  assert.ok(s.flags.groveTunnel && s.flags.grovePrint === undefined)
  rescueSetup(s, true)
  rescue(s)
  assert.match(home(s), /同一个交点/)
  decide(s, false)
  assert.deepEqual(s.journey!.regions, ['salt', 'harbor', 'grove'])
  assert.deepEqual(s.journey!.relays, ['salt', 'harbor'])
  assert.equal(s.journey!.core, 'relay')
  assert.ok(!canRelay(s, 'grove'))
  if (landReady('capital')) {
    visit(s, 'Road', 'capital')
    assert.equal(s.map, 'capital')
    advance(s, { type: 'travel', map: 'grove' })
    assert.match(visit(s, 'Cart'), /车头有钟/)
  }
})

// 从岔道临时改去雾港，再带着小满的信号回林海。两地都走地图动作。
function harbor(s: GameState) {
  visit(s, 'Gate', 'ridge')
  visit(s, 'ridgeFork', 'harbor')
  visit(s, 'ridgeHarbor')
  const route = (...tasks: string[]) => {
    for (const task of tasks) {
      const [point, ...steps] = task.split(' ')
      visit(s, 'harbor' + point, ...steps)
    }
  }
  route(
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
  turn(s, 'lamp', 'loosen')
  turn(s, 'mirror/east', 'rail')
  turn(s, 'ring/stern')
  turn(s, 'ring/bow', 'pawl')
  turn(s, 'dock')
  advance(s, { type: 'next' })
  route(
    'Dock catch',
    'Bowl fit knock',
    'Lens align day',
    'Dock ship',
    'Soup shore',
    'Lens shore confirmShore'
  )
  advance(s, { type: 'travel', map: 'grove' })
}

function signalFromHarbor(s: GameState, first: boolean) {
  advance(s, { type: 'travel', map: 'harbor' })
  visit(s, 'harborLens', 'borrow')
  for (const window of ['Fish', 'Net', 'Soup']) visit(s, 'harbor' + window, 'cover')
  visit(s, 'harborFish', 'blink')
  visit(s, 'harborRelay', 'still', 'reef')
  visit(s, 'harborLens', first ? 'gap2' : 'gap3', first ? 'half' : 'scarf', 'send')
  advance(s, { type: 'travel', map: 'grove' })
}

function treeTop(s: GameState) {
  // 旧记录为王城提供的输入。资格和本地修理、握索、发信分别验证。
  s.legacy!.endings = ['watch']
  Object.assign(s.journey!, { story: 'watch', score: true, evidence: true })
  assert.ok(!canRelay(s, 'grove'))
  s.journey!.record = true
  assert.ok(canRelay(s, 'grove'))
  visit(s, s.journey!.choices.grove === 'post' ? 'Crown' : 'Cart', 'relay')
  visit(s, 'Relay', 'loose')
  visit(s, 'Curtain', 'screen', 'raise')
  visit(s, 'Relay', 'leaf', 'fruit', 'bird', 'grip', 'cut', 'unlink', 'start')
  assert.equal(s.battle?.id, 'relayGroveBattle')
  const before = structuredClone({ items: s.items, gold: s.gold, party: s.party })
  turn(s, 'tail')
  turn(s, 'tail')
  assert.ok(s.battle?.defeated)
  advance(s, { type: 'retry' })
  turn(s, 'tail', 'pad')
  turn(s, 'loop', 'deflect')
  turn(s, 'reel', 'pad')
  turn(s, 'pass', 'deflect')
  advance(s, { type: 'next' })
  assert.ok(s.flags.relayGroveBattle)
  assert.deepEqual(s.journey!.relays, [])
  assert.deepEqual({ items: s.items, gold: s.gold, party: s.party }, before)
}

test('林海中途转去雾港 · 反向敲槌、两地真打，树顶来信首发与发信前改序', () => {
  const s = team('ranger')
  arriving(s)
  opening(s)
  visit(s, 'Birch', 'marks')
  visit(s, 'Well')
  harbor(s)
  assert.ok(s.flags.groveWellMark)
  assert.match(visit(s, 'Bark'), /小满/)
  visit(s, 'Birch', 'knock')
  visit(s, 'Line', 'ropes', 'twice', 'pass', 'close')
  rescueSetup(s, false)
  rescue(s)
  assert.match(home(s), /关掉代答/)
  decide(s, true)
  assert.deepEqual(s.journey!.regions, ['harbor', 'grove'])
  treeTop(s)
  visit(s, 'Relay', 'gap1', 'gap3', 'high', 'low', 'close')
  const delayed = structuredClone(s)
  visit(s, 'Relay', 'send')
  assert.deepEqual(s.journey!.relays, ['grove'])
  signalFromHarbor(s, false)
  assert.deepEqual(s.journey!.relays, ['grove', 'harbor'])
  assert.equal(s.puzzle.relayHarborBeat, 3)
  signalFromHarbor(delayed, true)
  assert.deepEqual(delayed.journey!.relays, ['harbor'])
  assert.ok(delayed.flags.relayGroveBattle)
  advance(delayed, { type: 'interact', id: 'groveRelay' })
  assert.throws(() => advance(delayed, { type: 'choose', id: 'send' }))
  advance(delayed, { type: 'close' })
  visit(delayed, 'Relay', 'gap3', 'gap2', 'echo', 'tight', 'send')
  assert.equal(delayed.puzzle.relayGroveBeat, 2)
  assert.deepEqual(delayed.journey!.relays, ['harbor', 'grove'])
  visit(delayed, 'Relay')
  assert.deepEqual(delayed.journey!.relays, ['harbor', 'grove'])
})

test('车钟接力先停车取绳，盐原来信补第四格', () => {
  const s = team()
  track(s, 'salt')
  arriving(s)
  opening(s)
  visit(s, 'Birch', 'sill')
  visit(s, 'Kiln')
  visit(s, 'Sill', 'square', 'sit')
  visit(s, 'Hatch', 'leaves')
  rescueSetup(s)
  rescue(s)
  assert.match(home(s), /铜针/)
  decide(s, false)
  treeTop(s)
  visit(s, 'Gate', 'ridge')
  s.map = 'salt'
  completeRelay(s, 'salt')
  advance(s, { type: 'travel', map: 'grove' })
  visit(s, 'Relay', 'gap2', 'gap4', 'tight', 'send')
  assert.deepEqual(s.journey!.relays, ['salt', 'grove'])
  assert.equal(s.puzzle.relayGroveBeat, 4)
})

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test('两端在锁轮交接 · 重发同一回合不重复移动，胜后肩铃轮次可读', { skip: !isolated }, async (t) => {
  const s = team()
  arriving(s)
  opening(s)
  marks(s)
  rescueSetup(s)
  start(s)
  turn(s, 'haul/high')
  assert.equal(s.battle!.field?.threat, '锁轮')
  const username = 'gr_' + randomUUID().slice(0, 10)
  const password = randomUUID()
  const a = await authenticate(username, password, true)
  t.after(async () => {
    try {
      await db.execute('DELETE FROM adventure_players WHERE username=?', [username])
    } finally {
      await db.end()
    }
  })
  const b = await authenticate(username, password, false)
  await db.execute('UPDATE adventure_players SET state=?,version=? WHERE username=?', [
    JSON.stringify(s),
    s.version,
    username
  ])
  assert.deepEqual((await session(b)).state, s)
  const commands = [
    ['cog', 'haul/high'],
    ['brace/low', 'haul/low'],
    ['haul/low'],
    ['brace/low', 'haul/low'],
    ['haul/low']
  ]
  let current = s
  for (const [index, actions] of commands.entries()) {
    const moves = current.party.map(({ id: actor }, i) => {
      const [skill, target] = (actions[i] || 'guard').split('/')
      return {
        actor,
        skill,
        target: target || skillsFor(current, actor).find((k) => k.id === skill)!.targets[0].id
      }
    })
    const cmd = {
      username,
      version: current.version,
      requestId: randomUUID(),
      action: { type: 'turn' as const, moves }
    }
    const response = await session(index % 2 ? a : b, cmd)
    assert.deepEqual((await session(index % 2 ? b : a, cmd)).state, response.state)
    current = response.state
  }
  assert.equal(current.puzzle.groveChime, 1)
  assert.equal(current.gold, s.gold + 40)
  assert.equal(current.panel?.kind, 'victory')
  assert.deepEqual((await session(a)).state, current)
})
