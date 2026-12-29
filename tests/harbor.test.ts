import { randomUUID } from 'node:crypto'
import { authenticate, db, session } from '../server/store'
import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, initialState } from '../server/engine'
import { actor } from '../server/party'
import { completeRegion, completeRelay } from '../server/journey'
import { skillsFor, objective, visible, quests, type GameState, type Role, type Move } from '../shared/game'
import { canRelay, canVisitCapital, type Region } from '../shared/journey'
import { landReady } from '../shared/lands'
import { points } from '../shared/lands/harbor'
import { assignMove, orderFor } from '../shared/combat'

const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']

function visit(s: GameState, suffix: string, ...actions: string[]) {
  const id = suffix.startsWith('ridge') ? suffix : 'harbor' + suffix
  assert.ok(visible(s, id), id + ' 不可用')
  const point = points.find((p) => p.id === id)
  advance(s, { type: 'interact', id, position: point && { x: point.x, z: point.z } })
  let text = s.panel?.text || ''
  for (const action of actions) {
    if (action === 'close') advance(s, { type: 'close' })
    else {
      assert.ok(
        s.panel?.choices.some((c) => c.id === action),
        id + ' · ' + action + ' → ' + JSON.stringify(s.panel)
      )
      advance(s, { type: 'choose', id: action })
    }
    text += '\n' + (s.panel?.text || '')
    Object.assign(s, JSON.parse(JSON.stringify(s)))
  }
  if (s.panel && !s.panel.choices.length) advance(s, { type: 'next' })
  assert.equal(s.panel, null, id + ' · 未关闭选项')
  if (s.map === 'harbor' && !s.battle) {
    const goal = objective(s)
    assert.ok(
      goal.ids.length && goal.ids.every((key) => visible(s, key)),
      id + ' → ' + goal.text + ' ' + goal.ids.join()
    )
  }
  return text
}

// 北岭已通车，职业与经验按北岭低档实战通关结果。外地完成情况只作为抵达时的前置。
function arrival(role: Role = 'hero', regions: Region[] = []) {
  const s = initialState(role)
  s.flags = { dawn: true, ridgeOpen: true, ridgeAnchor: true, ridgeArrow: true, named: true }
  s.party = [role, ...roles.filter((r) => r !== role)].map((r) => actor(r, 10, 6))
  s.party[0].name = '阿白'
  s.map = 'ridge'
  s.journey = { visited: ['ridge'], nodes: ['ridge', 'fork'], choices: {}, regions: [], relays: [] }
  for (const region of regions) elsewhere(s, region)
  visit(s, 'ridgeFork', 'harbor')
  visit(s, 'ridgeHarbor')
  assert.equal(s.map, 'harbor')
  assert.ok(!s.entry)
  return s
}

function elsewhere(s: GameState, region: Region) {
  s.map = region
  if (region === 'grove') completeRegion(s, 'grove', 'post')
  if (region === 'salt') completeRegion(s, 'salt', 'roam')
  s.map = 'ridge'
}

function play(s: GameState, ...commands: string[]) {
  let moves: Move[] = []
  for (const [i, id] of roles.entries()) {
    const [skill, target] = (commands[i] || 'guard').split('/')
    if (orderFor(s, moves, id)) continue
    const k = skillsFor(s, id).find((k) => k.id === skill)
    assert.ok(k && !k.disabled, s.battle!.id + ' ' + s.battle!.round + ' ' + id + ' ' + skill)
    moves = assignMove(s, moves, id, { skill, target: target || k.targets[0].id, actor: id })
  }
  const events = advance(s, { type: 'turn', moves })
  Object.assign(s, JSON.parse(JSON.stringify(s)))
  if (s.panel?.kind === 'victory') advance(s, { type: 'next' })
  return events
}

function intro(s: GameState) {
  assert.equal(visible(s, 'harborCrab'), false)
  assert.throws(() => advance(s, { type: 'interact', id: 'harborDock' }))
  visit(s, 'Lan', 'book')
  visit(s, 'Tags', 'flip')
  visit(s, 'Soup', 'down', 'eyes', 'chip')
  visit(s, 'Fish', 'down', 'spine')
  visit(s, 'Net', 'down', 'eyes')
  visit(s, 'Tags', 'silver', 'pair', 'full')
  assert.ok(!visible(s, 'harborDike'))
  visit(s, 'Soup', 'manifest')
  const text = visit(s, 'Dike', 'right', 'left', 'straight', 'again', 'gap4', 'spring')
  assert.match(text, /补上第 3 格/)
  assert.match(text, /补上第 4 格/)
  visit(s, 'Line', 'pull', 'follow')
  return text
}

function free(s: GameState) {
  const text = visit(s, 'Crab', 'back', 'lift', 'shade', 'block', 'back', 'shade')
  assert.match(text, /保险销/)
  assert.ok(s.flags.harborCrab && !s.battle)
}

function climb(s: GameState) {
  const text = visit(
    s,
    'Cage',
    'weight4',
    'balance',
    'weight4',
    'weight2',
    'balance',
    'weight1',
    'balance',
    'arrow',
    'lamp',
    'up'
  )
  assert.match(text, /红刻槽/)
  assert.match(text, /纹丝不动/)
  assert.equal(s.entry, 'harborDesk')
  assert.equal(s.position, null)
}

function wires(s: GameState) {
  visit(s, 'Desk', 'pump', 'shut', 'pump')
  visit(s, 'Shaft')
  visit(s, 'Roll')
  visit(s, 'Dry')
  visit(s, 'Desk', 'well', 'wave', 'feather', 'close')
  assert.ok(!s.flags.harborSlip && !visible(s, 'harborWest'))
  const text = visit(s, 'Desk', 'normal', 'compare', 'stopWave', 'stopFeather', 'stopWell')
  assert.match(text, /光斑消失/)
  assert.match(text, /停井眼|蜡筒/)
  assert.equal(s.items.harborSlip, 1)
  visit(s, 'Desk')
  assert.equal(s.items.harborSlip, 1)
}

function light(s: GameState, east = false) {
  visit(s, 'West', 'wipe', 'west', 'east')
  visit(s, 'Model', 'turn')
  visit(s, 'East', 'wipe', 'east', 'west')
  const chosen = east ? 'East' : 'West'
  visit(s, chosen, 'open')
  visit(s, 'Flag', 'turn')
  visit(s, 'Station', 'ridge')
  assert.equal(s.entry, 'ridgeFork')
  advance(s, { type: 'travel', map: 'harbor' })
  assert.match(visit(s, east ? 'West' : 'East', 'open'), /换窗/)
  assert.ok(s.flags.harborTurn && !s.flags.harborAgain)
  const record = visit(s, chosen, 'open')
  assert.match(record, east ? /直帆朝西 · 尾[\s\S]*直帆朝东 · 首/ : /直帆朝西 · 首[\s\S]*直帆朝东 · 尾/)
  const text = visit(s, 'Flag', 'replay', 'second', 'compare', 'slant', 'straight', 'same', 'far')
  assert.match(text, east ? /首灯却在西侧/ : /尾灯却在东侧/)
  visit(s, 'Flag', 'focus', 'east', 'model', 'west')
  assert.ok(s.flags.harborTail)
  visit(s, 'Beam', 'measure')
  visit(s, 'Shoal', 'measure')
  visit(s, 'Gauge', 'measure')
  visit(s, 'Reef', 'measure')
  assert.equal(visible(s, 'harborTow'), false)
  visit(s, 'Dike', 'scope')
  const route = visit(s, 'Model', 'bridge', 'shoal', 'reef', 'pilot')
  assert.match(route, /撞断/)
  assert.match(route, /擦痕/)
  assert.match(route, /无人领航，收缆/)
}

function rescue(s: GameState, practice = false) {
  const roleText = visit(
    s,
    'Tow',
    ...(practice ? ['practice', 'mask', 'mirror', 'light', 'mask', 'mirror'] : ['start'])
  )
  assert.ok(!roleText.includes({ mage: '莉娅', hero: '雷恩', ranger: '诺尔', healer: '米娅' }[s.party[0].id]))
  if (practice) visit(s, 'Tow', 'start')
  assert.equal(s.battle?.id, 'harborTow')
  if (practice) {
    const event = play(s, '', '', '', 'mist').find((e) => e.skill === 'mist')
    assert.equal(event?.partner, 'mage')
    play(s, '', 'towArrow')
    play(s, 'ring/stern')
    play(s, 'pawl', 'dock')
  } else {
    play(s, 'lamp', 'loosen')
    play(s, 'mirror/west')
    play(s)
    assert.ok(s.battle?.defeated)
    advance(s, { type: 'retry' })
    play(s, 'lamp', 'loosen')
    play(s, 'mirror/east', 'rail')
    play(s, 'ring/stern')
    play(s, 'ring/bow', 'pawl')
    play(s, 'dock')
  }
  assert.ok(!s.battle && s.flags.harborTow)
  visit(s, 'Dock', 'catch')
  visit(s, 'Bowl', 'fit', 'knock')
  assert.ok(s.flags.harborMemory)
  assert.ok(quests(s).some((q) => q.text.includes('已遗失')))
  visit(s, 'Lens', 'flat', 'align', 'after', 'day', ...(s.journey!.regions.length ? ['edge', 'cross'] : []))
  assert.ok(!s.journey?.choices.harbor)
  visit(s, 'Dock', 'ship')
  visit(s, 'Soup', 'shore')
}

function decide(s: GameState, ship = false) {
  visit(s, 'Lens', 'shore', 'close')
  visit(s, 'Lens', 'ship', 'back', 'close')
  assert.ok(!s.journey?.choices.harbor && !s.legacy?.keepsakes.includes('mirror'))
  visit(s, 'Station', 'ridge')
  advance(s, { type: 'travel', map: 'harbor' })
  if (ship) visit(s, 'Lens', 'ship', 'confirmShip')
  else visit(s, 'Lens', 'shore', 'confirmShore')
  visit(s, 'Lens')
  assert.equal(s.journey?.choices.harbor, ship ? 'ship' : 'shore')
  assert.equal(s.journey?.regions.filter((x) => x === 'harbor').length, 1)
  assert.equal(s.legacy?.keepsakes.filter((x) => x === 'mirror').length, 1)
}

test('第一站 · 四职的船册、双窗掉头、实战和解、错误恢复与两次确认', () => {
  for (const role of roles) {
    const s = arrival(role)
    assert.match(intro(s), /找船上有人动过/)
    const other = structuredClone(s)
    free(s)
    assert.ok(!visible(s, 'harborTrail') && !visible(s, 'harborPontoon'))
    if (role === 'hero') {
      visit(other, 'Crab', 'block', 'fight')
      assert.equal(other.battle?.id, 'harborCrab')
      play(other, 'cutSail', 'arrow', 'lightning', 'glow')
      for (let i = 0; i < 10 && other.battle; i++) play(other, 'attack', 'attack', 'attack', 'attack')
      assert.ok(other.flags.harborCrab && !other.battle)
      assert.equal(other.gold, s.gold)
      assert.equal(other.party[0].xp, s.party[0].xp)
      assert.equal(other.items.herb, s.items.herb)
      visit(other, 'Crab', 'stitch')
      assert.equal(other.gold, s.gold)
    }
    climb(s)
    wires(s)
    light(s, role === 'mage' || role === 'ranger')
    rescue(s, role !== 'hero')
    decide(s, role === 'ranger')
    assert.deepEqual(s.journey!.regions, ['harbor'])
    assert.equal(canVisitCapital(s), false)
    assert.equal(canRelay(s, 'harbor'), false)
    visit(s, 'Station', 'ridge')
    assert.equal(s.entry, 'ridgeFork')
  }
})

test('三支线 · 错送纠正、恢复一份、穿戴潮纹铜环，接船后再补最后一笔', () => {
  const s = arrival('healer')
  intro(s)
  free(s)
  const before = s.party.map((a) => a.xp)
  visit(s, 'Crab', 'stitch')
  visit(s, 'Cargo', 'oil', 'basket', 'cloth')
  visit(s, 'Pegs', 'wet', 'tie')
  const mage = s.party.find((a) => a.id === 'mage')!,
    defense = mage.def
  advance(s, { type: 'equip', id: 'harborRing', target: 'mage' })
  assert.equal(mage.def, defense + 3)
  visit(s, 'Pegs')
  assert.equal(s.items.harborRing, undefined)
  visit(s, 'Oil', 'take')
  visit(s, 'Basin', 'stir', 'reflect')
  visit(s, 'Fish', 'paper', 'a', 'c')
  visit(s, 'Net', 'paper', 'a')
  s.party[0].hp = 1
  s.party[1].mp = 0
  visit(s, 'Soup', 'paper', 'b')
  assert.ok(s.party.every((a) => a.hp === a.maxHp && a.mp === a.maxMp))
  s.party[0].hp = 2
  visit(s, 'Soup')
  assert.equal(s.party[0].hp, 2)
  visit(s, 'Stove', 'rest')
  assert.equal(s.party[0].hp, s.party[0].maxHp)
  assert.deepEqual(
    s.party.map((a) => a.xp),
    before
  )
  climb(s)
  wires(s)
  light(s)
  visit(s, 'Tow', 'start')
  assert.equal(skillsFor(s, 'mage').find((k) => k.id === 'lightning')?.cost, 3)
  play(s)
  play(s)
  play(s)
  advance(s, { type: 'retreat' })
  assert.equal(s.map, 'harbor')
  rescue(s, true)
  decide(s, true)
  visit(s, 'Bowl', 'draw')
  visit(s, 'Dike', 'chalk')
  visit(s, 'Stern')
  visit(s, 'Kwai', 'meal', 'home', 'meal', 'wash', 'meal', 'me', 'finish')
  assert.match(visit(s, 'Soup'), /送上船也算到家/)
  for (const name of ['两把调羹', '谁家先开饭', '蟹借来的屋顶'])
    assert.ok(quests(s).some((q) => q.name === name && q.done))
})

test('吊笼半途改道，两条外来路线均可继续并能重登塔，王城开放随两地计数', () => {
  const s = arrival('ranger')
  intro(s)
  free(s)
  visit(s, 'Cage', 'weight1', 'close')
  visit(s, 'Station', 'ridge')
  elsewhere(s, 'grove')
  advance(s, { type: 'travel', map: 'harbor' })
  assert.ok(visible(s, 'harborTrail') && !visible(s, 'harborPontoon'))
  visit(s, 'Trail', 'read')
  visit(s, 'Walk', 'out', 'read', 'in', 'in', 'out', 'ladder')
  assert.equal(s.entry, 'harborDesk')
  assert.equal(s.puzzle.harborWeights, 1)
  visit(s, 'Cage', 'weight2', 'balance', 'arrow', 'lamp', 'up')
  assert.ok(s.flags.harborCage && s.flags.harborWalk)
  wires(s)
  light(s, true)
  rescue(s, true)
  decide(s, false)
  assert.ok(canVisitCapital(s))
  assert.deepEqual(s.journey?.regions, ['grove', 'harbor'])
  if (landReady('capital')) {
    visit(s, 'Station', 'capital')
    assert.equal(s.map, 'capital')
    advance(s, { type: 'travel', map: 'harbor' })
  }
  visit(s, 'Station', 'ridge')
  elsewhere(s, 'salt')
  advance(s, { type: 'travel', map: 'harbor' })
  cross(s)
  assert.deepEqual(s.journey?.regions, ['grove', 'harbor', 'salt'])
  assert.equal(s.journey?.choices.harbor, 'shore')
})

function cross(s: GameState) {
  visit(s, 'Pontoon', 'clear', 'square', 'up', 'round', 'round', 'square', 'round', 'rope')
  visit(s, 'Hatch', 'door')
  assert.equal(s.entry, 'harborDesk')
}

function readyRelay(ship: boolean) {
  const s = arrival('mage', ['grove', 'salt'])
  assert.match(intro(s), /朔教/)
  free(s)
  cross(s)
  wires(s)
  light(s)
  rescue(s, true)
  decide(s, ship)
  assert.deepEqual(s.journey!.regions, ['grove', 'salt', 'harbor'])
  assert.ok(!canRelay(s, 'harbor'))
  // 模拟从王城旧室带来本次调查，新任务本身仍由实际操作完成。
  s.legacy!.endings = ['watch']
  Object.assign(s.journey!, { story: 'watch', score: true, evidence: true })
  assert.ok(!canRelay(s, 'harbor'))
  s.journey!.record = true
  assert.ok(canRelay(s, 'harbor'))
  return s
}

function blackout(s: GameState, site: string) {
  visit(s, site, 'borrow')
  assert.match(visit(s, 'Soup', 'cover'), /鱼铺/)
  visit(s, 'Fish', 'cover')
  visit(s, 'Net', 'cover')
  visit(s, 'Soup', 'cover')
  visit(s, 'Net', 'blink')
  visit(s, 'Relay', 'wave', 'still', 'tower', 'ship', 'reef')
  assert.ok(s.flags.relayHarborTurn)
}

function firstReply(s: GameState, region: Region) {
  visit(s, 'Station', 'ridge')
  s.map = region
  completeRelay(s, region)
  advance(s, { type: 'travel', map: 'harbor' })
}

test('熄灯一刻 · 两种镜位、首发与补拍、发信前换序、第三地退出及零奖励', () => {
  for (const ship of [true, false]) {
    const site = ship ? 'Dock' : 'Lens',
      s = readyRelay(ship)
    const original = structuredClone({ items: s.items, party: s.party, gold: s.gold })
    blackout(s, site)
    const other = structuredClone(s)
    visit(s, site, 'gap1', 'gap2', 'last', 'half', 'close')
    assert.equal(s.journey!.relays.length, 0)
    const delayed = structuredClone(s)
    visit(s, site, 'send')
    assert.deepEqual(s.journey!.relays, ['harbor'])
    visit(s, site)
    assert.deepEqual({ items: s.items, party: s.party, gold: s.gold }, original)
    assert.ok(quests(s).some((q) => q.name === '熄灯一刻' && q.text.includes('第 2 格')))
    firstReply(delayed, 'grove')
    visit(delayed, site, 'gap2', 'gap3', 'scarf', 'send')
    assert.deepEqual(delayed.journey!.relays, ['grove', 'harbor'])
    assert.equal(delayed.puzzle.relayHarborBeat, 3)
    firstReply(other, 'salt')
    const excluded = structuredClone(other)
    visit(other, site, 'gap1', 'gap4', 'scarf', 'send')
    assert.deepEqual(other.journey!.relays, ['salt', 'harbor'])
    assert.equal(other.puzzle.relayHarborBeat, 4)
    firstReply(excluded, 'grove')
    assert.equal(canRelay(excluded, 'harbor'), false)
    visit(excluded, site)
    assert.deepEqual(excluded.journey!.relays, ['salt', 'grove'])
  }
})

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test('双端安镜 · 试摆后换端，重复确认只发一件纪念物，过期请求不能改装', { skip: !isolated }, async (t) => {
  const s = arrival('ranger', ['salt'])
  assert.match(intro(s), /长凳脚/)
  free(s)
  cross(s)
  wires(s)
  light(s, true)
  rescue(s)
  advance(s, { type: 'interact', id: 'harborLens' })
  assert.throws(() => advance(s, { type: 'choose', id: 'confirmShip' }))
  const username = 'harbor_' + randomUUID().slice(0, 10)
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
  const command = (id: string, version: number) => ({
    username,
    requestId: randomUUID(),
    version,
    action: { type: 'choose', id } as const
  })
  const preview = await session(a, command('ship', s.version))
  assert.deepEqual(await session(b), preview)
  assert.ok(!preview.state.journey?.choices.harbor)
  assert.match(preview.state.panel!.text, /结伴返航/)
  await assert.rejects(session(b, command('confirmShore', preview.state.version)), /无效选项/)
  const confirm = command('confirmShip', preview.state.version)
  const [first, second] = await Promise.all([session(a, confirm), session(b, confirm)])
  assert.deepEqual(first, second)
  assert.deepEqual(first.state.journey?.regions, ['salt', 'harbor'])
  assert.equal(first.state.journey?.choices.harbor, 'ship')
  assert.equal(first.state.legacy?.keepsakes.filter((k) => k === 'mirror').length, 1)
  await assert.rejects(session(a, command('back', preview.state.version)), /另一台设备/)
  assert.deepEqual(await session(a), first)
})
