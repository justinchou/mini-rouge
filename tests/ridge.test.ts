import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import { completeRegion } from '../server/journey'
import { actor } from '../server/party'
import { authenticate, db, session } from '../server/store'
import { objective, quests, visible, type GameState, type Role } from '../shared/game'
import { canVisitCapital, REGIONS, type Keepsake } from '../shared/journey'
import { lands, landReady } from '../shared/lands'
import { points, replies, ridgeReply, routes } from '../shared/lands/ridge'
import { recruit } from '../shared/roles'
import { createWorld } from '../src/world'
import { distance, pathTo } from '../src/path'

// 与首章末尾的旧档一样，没有旅程或永久记录。覆盖两种相遇顺序。
function dawn(role: Role = 'hero', keepsake?: Keepsake) {
  const s = initialState(role)
  const order =
    role === 'hero' || role === 'healer'
      ? (['net', 'mage', 'healer'] as const)
      : (['net', 'healer', 'mage'] as const)
  s.party = [actor(role, 7, 51), ...order.map((id) => actor(recruit(s, id), 7, 51))]
  s.party[0].name = '小盐'
  s.party[0].hp = 3
  s.party[1].mp = 0
  s.map = 'tower'
  s.flags = { named: true, gate: true, bridge: true, dragon: true, mailbag: true }
  s.completed = true
  s.lastFormation = ['healer', 'mage', 'ranger', 'hero']
  advance(s, { type: 'continue' })
  if (keepsake) s.journey!.keepsake = keepsake
  return s
}

function click(s: GameState, id: string) {
  advance(s, { type: 'interact', id })
  return s.panel?.text || ''
}
function choose(s: GameState, id: string) {
  advance(s, { type: 'choose', id })
  return s.panel?.text || ''
}
function next(s: GameState) {
  advance(s, { type: 'next' })
  return s.panel?.text || ''
}
function close(s: GameState) {
  advance(s, { type: 'close' })
}
function resume(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s))
}

// 沿正式选项提交，拿到文字后合上面板。任何阶段的追踪目标都得真实可达。
function visit(s: GameState, id: string, ...options: string[]) {
  let log = click(s, id)
  for (const key of options) log += key === 'next' ? next(s) : choose(s, key)
  while (s.panel && !s.panel.choices.length) log += next(s)
  assert.equal(s.panel, null, id)
  if (s.map === 'village' || s.map === 'ridge') {
    const goal = objective(s)
    assert.ok(goal.ids.length && goal.ids.every((point) => visible(s, point)), id + ' → ' + goal.text)
  }
  return log
}

function south(s: GameState, mark = 'cloth', paw = false) {
  let text = visit(s, 'ridgeBreakfast', 'next', 'wheat')
  if (paw) text += visit(s, 'ridgeBreakfast', 'paw')
  visit(s, 'ridgeGate')
  assert.throws(() => click(s, 'ridgePass'))
  text += visit(s, 'ridgeCourier', 'letter')
  text += visit(s, 'ridgePass')
  assert.equal(s.entry, 'ridgeCourier')
  visit(s, 'ridgePass')
  assert.equal(visible(s, 'ridgeSign'), false)
  visit(s, 'ridgePine', mark)
  text += visit(s, 'ridgePass')
  assert.throws(() => click(s, 'ridgeDesk'))
  visit(s, 'ridgeSign')
  visit(s, 'ridgeLadder')
  assert.deepEqual(s.legacy?.nodes.ridge?.panel, null)
  assert.equal(s.legacy?.nodes.ridge?.entry, 'ridgeLadder')
  return text
}

function resolveBirds(s: GameState) {
  visit(s, 'ridgeBirds', 'feet', 'bag')
  assert.equal(objective(s).ids[0], 'ridgeLoft')
  click(s, 'ridgeLoft')
  assert.match(choose(s, 'box'), /屋梁/)
  assert.equal(s.flags.ridgeBirds, undefined)
  close(s)
  visit(s, 'ridgeLoft', 'beam')
  assert.throws(() => click(s, 'ridgeBirds'))
  assert.equal(s.gold, 25)
  assert.equal(s.items.herb, 4)
  assert.ok(s.party.every((a) => a.level === 8 && a.xp === 6))
}

function anchor(s: GameState, first = 'test2') {
  let log = visit(s, 'ridgeDrum', 'stop')
  resolveBirds(s)
  log += visit(s, 'ridgeDesk', 'book')
  log += visit(
    s,
    'ridgeBell',
    first,
    first === 'test2' ? 'test3' : 'test2',
    'wheat',
    'beat4',
    'next',
    'later'
  )
  visit(s, 'ridgePhoto', 'stone', 'pier')
  log += visit(s, 'ridgeCable', 'rope', 'thread')
  log += visit(s, 'ridgeCable', 'wood', 'shield')
  assert.equal(s.flags.ridgeSignal, undefined)
  assert.equal(objective(s).ids[0], 'ridgeRivets')
  assert.throws(() => click(s, 'ridgeEscort'))
  return log
}

test('次日早餐要查门牌，读档保留原信件、队伍、阵型与独立村务', () => {
  const s = dawn()
  assert.throws(() => click(s, 'ridgeGate'))
  click(s, 'ridgeBreakfast')
  assert.doesNotMatch(next(s), /麦穗/)
  assert.match(choose(s, 'sack'), /麦穗/)
  assert.match(choose(s, 'bell'), /翻过来/)
  assert.ok(!s.items.ridgeEnvelope)
  const back = resume(s)
  choose(back, 'wheat')
  next(back)
  assert.ok(back.party.every((a) => a.hp === a.maxHp && a.mp === a.maxMp))
  assert.deepEqual(back.lastFormation, ['healer', 'mage', 'ranger', 'hero'])
  visit(back, 'ridgeBreakfast', 'paw')
  visit(back, 'ridgeBreakfast')
  assert.equal(back.items.ridgeEnvelope, 1)
  visit(back, 'chimeDoor')
  assert.throws(() => click(back, 'ridgeBreakfast'))
  click(back, 'letterTray')
  choose(back, 'deliver')
  close(back)
  visit(back, 'chimeExit')
  assert.ok(back.flags.mailDelivered)
  assert.ok(back.flags.ridgePaw)
  visit(back, 'forestExit')
  assert.equal(back.map, 'forest')
  visit(back, 'toVillage')
  assert.equal(objective(back).ids[0], 'ridgeGate')
})

for (const [i, role] of (['hero', 'ranger', 'mage', 'healer'] as const).entries()) {
  test('山路到工棚 · ' + role + ' 主角与实际相遇的三人', () => {
    const s = dawn(role, (['ticket', 'mirror', 'whistle', 'knot'] as const)[i])
    let log = south(s, ['cloth', 'chalk', 'snow', 'cloth'][i])
    if (role === 'mage') log += visit(s, 'ridgeBirds', 'whistle')
    log += anchor(s, i % 2 === 0 ? 'test2' : 'test3')
    assert.match(log, [/缺了口的钳子/, /小传讯镜/, /刻痕|脚环/, /多打一个结/][i])
    assert.match(log, [/忍|抢答/, /小熊/, /松手/, /隔着墙/][i])
    assert.match(log, /小盐/)
    assert.doesNotMatch(log, [/雷恩/, /诺尔/, /莉娅/, /米娅/][i])
    assert.ok(s.flags.ridgeAnchor && s.flags.ridgeArrow && s.flags.ridgeBell)
    assert.equal(s.legacy?.nodes.ridge?.flags.ridgeAnchor, undefined)
    assert.deepEqual(s.journey?.relays, [])
  })
}

test('鼓、照片和值班簿调查次序自由，双证据、反向应答与预约分别存档', () => {
  const s = dawn()
  south(s)
  visit(s, 'ridgePhoto', 'pier')
  visit(s, 'ridgeDesk')
  assert.throws(() => click(s, 'ridgeBell'))
  resolveBirds(s)
  visit(s, 'ridgeDesk', 'book')
  assert.throws(() => click(s, 'ridgeBell'))
  visit(s, 'ridgeDrum', 'stop')
  click(s, 'ridgeBell')
  const once = choose(s, 'test3')
  assert.equal(choose(s, 'test3'), once)
  assert.throws(() => choose(s, 'wheat'))
  const saved = resume(s)
  close(saved)
  click(saved, 'ridgeBell')
  assert.match(choose(saved, 'test2'), /松枝 2　麦穗 3　羽毛 3/)
  assert.match(choose(saved, 'pine'), /【2】/)
  assert.match(choose(saved, 'feather'), /【3】/)
  assert.match(choose(saved, 'overlay'), /两次都是/)
  choose(saved, 'wheat')
  assert.match(choose(saved, 'beat1'), /最后一格/)
  close(saved)
  assert.throws(() => click(saved, 'ridgeCable'))
  const linked = resume(saved)
  click(linked, 'ridgeBell')
  assert.match(choose(linked, 'replay'), /空/)
  choose(linked, 'beat4')
  next(linked)
  choose(linked, 'later')
  next(linked)
  assert.ok(visible(linked, 'ridgeCable'))
  assert.throws(() => click(linked, 'ridgeLetter'))
  visit(linked, 'ridgeBell', 'signal')
  assert.ok(linked.flags.ridgeSignal && linked.flags.ridgeTest2 && linked.flags.ridgeTest3)
})

test('村中错投信与三块门牌独立，铲痕顺序、木梯和棘齿轮可回头补齐', () => {
  const s = dawn()
  south(s)
  anchor(s)
  visit(s, 'ridgeDesk', 'signs')
  visit(s, 'ridgeLoft', 'bell', 'dove')
  visit(s, 'ridgeFire', 'village')
  visit(s, 'ridgeBreadSign', 'wheat')
  visit(s, 'chimeDoor')
  click(s, 'letterTray')
  choose(s, 'deliver')
  close(s)
  visit(s, 'chimeExit')
  assert.match(visit(s, 'ridgeChimeSign', 'bell'), /摆钟声/)
  visit(s, 'ridgeChimeSign')
  assert.equal(s.items.ridgeCard, 1)
  assert.equal(s.gold, 37)
  visit(s, 'ridgeGate', 'south')
  assert.equal(s.entry, 'ridgeFire')
  visit(s, 'ridgeShovel')
  assert.throws(() => choose(s, 'window'))
  visit(s, 'ridgePine')
  visit(s, 'ridgeVise', 'window')
  visit(s, 'ridgeFire', 'snow')
  assert.equal(s.items.tea, 2)
  visit(s, 'ridgeSlopeChest')
  visit(s, 'ridgeSlopeChest')
  assert.equal(s.items.herb, 6)
  assert.throws(() => click(s, 'ridgeGearChest'))
  visit(s, 'ridgeRack', 'pull')
  visit(s, 'ridgeGearChest')
  const party = structuredClone(s.party)
  visit(s, 'ridgeVise', 'ratchet')
  assert.equal(s.flags.ridgeRatchet, true)
  visit(s, 'ridgeVise', 'plain')
  assert.equal(s.flags.ridgeRatchet, false)
  assert.deepEqual(s.party, party)
  for (const name of ['盖错的印', '谁把路铲回来的', '北岭的宝箱'])
    assert.ok(quests(s).find((q) => q.name === name)?.done)
  assert.match(quests(s).find((q) => q.name === '钟匠的馈赠')!.text, /0 \/ 5/)
})

// 关卡单测以战斗引擎结算后的存档为边界，不把存档夹具当作战斗胜利覆盖。
function afterConstruction() {
  const s = dawn()
  south(s)
  anchor(s)
  s.flags.ridgeRivets = true
  return s
}

test('放桥与抵达分开，演练和模仿旗语不改变物品、队伍或开战条件', () => {
  const s = afterConstruction()
  visit(s, 'ridgeEscort', 'lower')
  const before = structuredClone(s)
  visit(s, 'ridgeEscort', 'drill', 'wait', 'observe', 'pull', 'lock', 'guard', 'lock')
  assert.deepEqual(s, before)
  assert.throws(() => click(s, 'ridgeNorth'))
  visit(s, 'ridgeBell', 'signal')
  visit(s, 'ridgeEscort', 'drill', 'ring', 'lock')
  assert.ok(s.flags.ridgeSignal)
  assert.throws(() => click(s, 'ridgeFork'))
})

function afterArrival(paw: boolean) {
  const s = afterConstruction()
  visit(s, 'ridgeEscort', 'lower')
  s.flags.ridgeEscort = true
  s.flags.ridgePaw = paw
  assert.throws(() => click(s, 'ridgePress'))
  visit(s, 'ridgeLetter', 'give')
  assert.match(visit(s, 'ridgeDesk', 'book'), /笑话已收到/)
  assert.equal(visit(s, 'ridgePress', 'stamp', 'lift').includes('墨爪'), paw)
  visit(s, 'ridgeTrace', 'first', 'last')
  return s
}

test('三份回信只在确认投袋后记录，原笑话不可恢复，双孔车票只能同乘午班', () => {
  for (const [i, text] of replies.entries()) {
    const s = afterArrival(i === 1)
    click(s, 'ridgePost')
    choose(s, 'write1')
    choose(s, 'change')
    choose(s, 'write' + (i + 1))
    assert.equal(ridgeReply(s), '')
    assert.equal(visible(s, 'ridgeFork'), false)
    const saved = resume(s)
    choose(saved, 'send')
    next(saved)
    visit(saved, 'ridgePost')
    assert.equal(ridgeReply(saved), text)
    assert.ok(saved.legacy?.nodes.fork?.flags.ridgeOpen)
    assert.equal(saved.items.ridgeEnvelope, undefined)
    assert.equal(saved.items.ridgeMap, 1)
    visit(saved, 'ridgeSeat', 'take', 'evening', 'morning', 'noon', 'reset', 'noon', 'morning', 'noon')
    visit(saved, 'ridgeSeat')
    assert.deepEqual(saved.legacy?.keepsakes, ['ticket'])
    assert.match(quests(saved).find((q) => q.name === '第一封信')!.text, /没能记起/)
    visit(saved, 'ridgeNorth', 'village')
    assert.match(visit(saved, 'ridgeBreakfast'), /午饭|并肩/)
    visit(saved, 'ridgeGate', 'north')
    assert.equal(saved.entry, 'ridgeNorth')
  }
})

test('三路坡只追踪不传送，投递与普通回铃不计入方向线，任意两个不同调查开放王城', (t) => {
  // 隔离单测只填充未接入地图的默认落脚点。
  for (const route of routes) {
    const map = route.map
    if (landReady(map)) continue
    const original = lands[map]
    lands[map] = {
      ...original,
      points: [{ id: route.id + 'Arrival', map, x: 0, z: 0, name: '车站', kind: 'exit' }]
    }
    t.after(() => {
      lands[map] = original
    })
  }
  const root = afterArrival(true)
  visit(root, 'ridgePost', 'write1', 'send')
  assert.throws(() => click(root, 'ridgeCapital'))
  for (const route of routes.slice(0, 3)) {
    visit(root, 'ridgeFork', route.map)
    assert.equal(objective(root).ids[0], route.id)
    assert.equal(root.map, 'ridge')
  }
  const choices = { harbor: 'ship', grove: 'post', salt: 'roam' } as const
  for (const a of REGIONS)
    for (const b of REGIONS) {
      if (a === b) continue
      const s = resume(root)
      for (const region of [a, b]) {
        assert.equal(canVisitCapital(s), false)
        visit(s, 'ridgeFork', region)
        click(s, routes.find((r) => r.map === region)!.id)
        assert.equal(s.map, region)
        completeRegion(s, region, choices[region])
        advance(s, { type: 'travel', map: 'ridge' })
        assert.equal(s.entry, 'ridgeFork')
      }
      assert.equal(canVisitCapital(s), true)
      assert.deepEqual(s.journey?.regions, [a, b])
      assert.deepEqual(s.journey?.relays, [])
      visit(s, 'ridgeFork', 'capital')
      click(s, 'ridgeCapital')
      assert.equal(s.map, 'capital')
    }
})

test('村中四处北岭地标可从村内步行抵达', (t) => {
  // 与首章房间测试相同，只替换生成光晕的画布。
  Object.assign(globalThis, {
    document: {
      createElement: () => ({
        getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} })
      })
    }
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'document')
  })
  const w = createWorld('village', 'explore')
  try {
    for (const p of points.filter((p) => p.map === 'village')) {
      const path = pathTo(w.spawn, p, w.canWalk, 1.72)
      assert.ok(distance(path.at(-1) || w.spawn, p) <= 1.72, p.id)
    }
  } finally {
    w.dispose()
  }
})

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test('同一账号两端提交鸟群和解，奖励只结算一次，第一次试铃可在另一端接续', { skip: !isolated }, async (t) => {
  const username = 'ridge_' + randomUUID().slice(0, 10)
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
  const s = dawn('mage')
  south(s, 'chalk', true)
  visit(s, 'ridgeDrum', 'stop')
  visit(s, 'ridgeBirds', 'feet', 'bag')
  click(s, 'ridgeLoft')
  await db.execute('UPDATE adventure_players SET state=?,version=? WHERE username=?', [
    JSON.stringify(s),
    s.version,
    username
  ])
  const request = {
    username,
    version: s.version,
    requestId: randomUUID(),
    action: { type: 'choose', id: 'beam' } as const
  }
  const [first, duplicate] = await Promise.all([session(a, request), session(b, request)])
  assert.deepEqual(duplicate, first)
  assert.equal(first.state.gold, 25)
  assert.equal(first.state.items.herb, 4)
  let version = first.state.version
  for (const action of [
    { type: 'next' },
    { type: 'interact', id: 'ridgeDesk' },
    { type: 'choose', id: 'book' },
    { type: 'next' },
    { type: 'interact', id: 'ridgeBell' },
    { type: 'choose', id: 'test3' }
  ] as const) {
    const result = await session(a, { username, version, requestId: randomUUID(), action })
    version = result.state.version
  }
  const resumed = await session(b)
  assert.ok(resumed.state.flags.ridgePaw && resumed.state.flags.ridgeTest3)
  assert.equal(resumed.state.panel?.point, 'ridgeBell')
  assert.ok(!resumed.state.panel?.choices.some((c) => c.id === 'wheat'))
  const both = await session(b, {
    username,
    version,
    requestId: randomUUID(),
    action: { type: 'choose', id: 'test2' }
  })
  assert.ok(both.state.panel?.choices.some((c) => c.id === 'wheat'))
  assert.deepEqual(await session(a, request), both)
})
