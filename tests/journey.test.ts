import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import { add, join, wear } from '../server/party'
import { learn } from '../server/runes'
import {
  assignCore,
  beginFinale,
  checkpoint,
  completeRegion,
  completeRelay,
  completeStory,
  finishEnding,
  replay,
  readRecord,
  start,
  travel,
  unlockKeepsake
} from '../server/journey'
import {
  availableEndings,
  canVisitCapital,
  destinations,
  REGIONS,
  replayRoles,
  STORY_MAP,
  type Region,
  type Core,
  type Story
} from '../shared/journey'
import { POINTS, quests, ROLES, type Action, type GameState, type Role } from '../shared/game'
import { recruit } from '../shared/roles'
import { landFor, landIds, lands, landReady } from '../shared/lands'
import { db, session, authenticate } from '../server/store'

test('北岭、三地、王城、终章和三张专属地图使用正式地标，村中早餐也能分发', () => {
  assert.deepEqual(landIds, ['ridge', ...REGIONS, 'capital', 'summit', ...Object.values(STORY_MAP)])
  const seen = new Set<string>()
  for (const map of landIds) {
    assert.ok(landReady(map), map)
    for (const point of lands[map].points) {
      assert.equal(landFor(point.id), map)
      assert.equal(POINTS[point.id].map, point.map)
      assert.ok(!seen.has(point.id), point.id)
      seen.add(point.id)
    }
  }
  assert.ok(seen.has('ridgeBreakfast'))
})

// 单测只模拟已完成的关卡事件。首章进入教堂、换职业、谱架、快速旅行和重玩均走正式指令。
function oldSave(role: Role = 'hero') {
  const s = initialState(role)
  for (const id of ['net', 'mage', 'healer'] as const) join(s, recruit(s, id))
  s.party[0].name = '小满'
  s.flags = {
    named: true,
    dragon: true,
    metHealer: true,
    hymn: true,
    gate: true,
    bridge: true,
    mailbag: true
  }
  s.map = 'tower'
  s.plays = 33
  s.version = 405
  s.completed = true
  s.lastFormation = ['healer', 'mage', 'ranger', 'hero']
  return s
}

function arriveAtFork(s: GameState) {
  advance(s, { type: 'continue' })
  travel(s, 'ridge')
  checkpoint(s, 'ridge')
  unlockKeepsake(s, 'ticket')
  s.flags.ridgeOpen = true
  checkpoint(s, 'fork')
}

const choices = { harbor: 'shore', grove: 'cart', salt: 'roam' } as const

function investigate(s: GameState, region: Region) {
  travel(s, region)
  completeRegion(s, region, choices[region])
  assert.throws(() => completeRegion(s, region, choices[region]))
}

function king(s: GameState, first: Region, last: Region, core: Core) {
  arriveAtFork(s)
  investigate(s, first)
  assert.equal(canVisitCapital(s), false)
  assert.throws(() => travel(s, 'capital'))
  investigate(s, last)
  assert.ok(canVisitCapital(s))
  travel(s, 'capital')
  checkpoint(s, 'capital')
  assignCore(s, core)
  assert.throws(() => assignCore(s, core === 'relay' ? 'ferry' : 'relay'))
  checkpoint(s, 'finale')
}

function ending(s: GameState, story: Story) {
  beginFinale(s, story)
  finishEnding(s, story, ['送达'])
  assert.throws(() => finishEnding(s, story, ['再领一次']))
}

test('确认后不允许覆盖终章，保留通关后探索、再次启程和原首章重开', () => {
  const s = oldSave()
  king(s, 'harbor', 'grove', 'ferry')
  const again = { type: 'replay', node: 'finale', story: 'watch' } as const
  const fresh = { role: 'hero', name: '小春' } as const
  for (const first of [true, false]) {
    if (!first) advance(s, again)
    beginFinale(s, 'watch')
    const before = structuredClone(s)
    for (const action of [
      { type: 'restart', ...fresh },
      { type: 'create', ...fresh },
      again,
      { ...again, node: 'start', ...fresh },
      { type: 'explore' },
      { type: 'resume' },
      { type: 'continue' },
      { type: 'interact', id: 'capitalDesk', position: { x: 1, z: 1 } },
      { type: 'interact', id: 'summitMeal', position: { x: 1, z: 1 } },
      { type: 'travel', map: 'church', position: { x: 1, z: 1 } }
    ] as const) {
      assert.throws(() => advance(s, action))
      assert.deepEqual(s, before)
    }
    assert.throws(() =>
      advance(s, { type: 'start', ...fresh, position: { x: 1, z: 1 } } as unknown as Action)
    )
    assert.throws(() => start(s, 'hero', fresh.name))
    assert.throws(() => replay(s, again))
    assert.deepEqual(s, before)
    finishEnding(s, 'watch', ['送达'])
  }
  advance(s, { type: 'explore' })
  assert.equal(s.map, 'capital')
  advance(s, { type: 'restart', ...fresh })
  advance(s, { type: 'interact', id: 'elder' })
  assert.ok(s.panel)
  advance(s, { type: 'restart', ...fresh })
  assert.equal(s.panel, null)
  assert.equal(s.map, 'village')
})

test('旧通关档从次日早餐继续，保留队伍、村务、库存与训练，首章箱子单独计数', () => {
  const s = oldSave('mage')
  s.position = { x: 10, z: -6 }
  s.room = 'baker'
  learn(s, 1, 'guard')
  s.panel = null
  s.flags.ridgeSlopeChest = true
  s.flags.vChest = true
  const { party, items, flags, lastFormation } = structuredClone(s)
  assert.throws(() =>
    advance(s, { type: 'replay', node: 'start', role: 'mage', name: '小明', story: 'watch' })
  )
  assert.throws(() => advance(s, { type: 'explore' }))
  advance(s, { type: 'continue' })
  assert.equal(s.entry, 'ridgeBreakfast')
  assert.equal(s.map, 'village')
  assert.equal(s.completed, false)
  assert.equal(s.position, null)
  assert.equal(s.room, undefined)
  assert.equal(s.legacy, undefined)
  assert.deepEqual(s.party, party)
  assert.deepEqual(s.items, items)
  assert.deepEqual(s.lastFormation, lastFormation)
  assert.deepEqual(s.flags, { ...flags, dawn: true })
  assert.ok(quests(s).some((q) => q.name === '钟匠的馈赠' && q.text.endsWith('1 / 5')))
  assert.throws(() => advance(s, { type: 'continue' }))
  assert.throws(() => advance(s, { type: 'travel', map: 'capital' }))
  assert.throws(() => advance(s, { type: 'interact', id: 'hymn' }))
  const short = oldSave()
  short.party.pop()
  assert.throws(() => advance(short, { type: 'continue' }))
  assert.throws(() => advance(initialState(), { type: 'continue' }))
})

test('教堂节点仅在实际抵达时生成，旧档先去教堂的两人不能提前补齐队伍', () => {
  for (const early of [false, true]) {
    const s = initialState()
    s.map = 'forest'
    s.flags.bridge = true
    join(s, 'ranger')
    advance(s, { type: 'interact', id: 'toChurch' })
    assert.equal(s.legacy?.nodes.church, undefined)
    advance(s, { type: 'next' })
    if (early) s.flags.churchVisited = true
    else {
      join(s, 'mage')
      s.flags.mage = true
    }
    learn(s, 0, 'power')
    s.panel = null
    add(s, 'sword')
    wear(s, 'sword')
    add(s, 'mail')
    wear(s, 'mail')
    s.lastFormation = ['ranger', 'hero']
    advance(s, { type: 'interact', id: 'toChurch' })
    const log = s.legacy!
    const before = structuredClone(log.nodes.church!)
    s.gold += 900
    checkpoint(s, 'church')
    assert.deepEqual(log.nodes.church, before)
    log.endings.push('road')
    for (const role of Object.keys(ROLES) as Role[]) {
      advance(s, { type: 'replay', node: 'church', story: 'road', role, name: '晨光' })
      assert.deepEqual(
        s.party.map((a) => a.id),
        replayRoles(before, role)
      )
      assert.equal(s.party.length, early ? 2 : 3)
      assert.equal(s.flags[role + '_power'], true)
      assert.equal(s.party[0].armor, 'mail')
      assert.equal(s.party[0].name, '晨光')
      assert.equal(s.party.find((a) => a.id === 'hero')?.weapon ? 1 : s.items.sword, 1)
      assert.equal(s.gold, before.gold)
      assert.equal(s.lastFormation?.[1], role)
      assert.deepEqual(log.nodes.church, before)
    }
    advance(s, { type: 'replay', node: 'church', story: 'road' })
    assert.deepEqual(s.party, before.party)
  }
})

test('四职业与六种先后次序，第三地完整记录，确认前可选范围由机芯决定', () => {
  let count = 0
  for (const role of Object.keys(ROLES) as Role[]) {
    for (const first of REGIONS)
      for (const last of REGIONS) {
        if (first === last) continue
        const s = oldSave(role)
        const core = count++ % 2 ? 'relay' : 'ferry'
        king(s, first, last, core)
        assert.deepEqual(s.journey!.regions, [first, last])
        assert.deepEqual(availableEndings(s), ['watch', core === 'relay' ? 'tide' : 'road'])
        assert.throws(() => beginFinale(s, core === 'relay' ? 'road' : 'tide'))
        assert.throws(() => beginFinale(s, 'chorus'))
        assert.throws(() => readRecord(s))
        const third = REGIONS.find((r) => r !== first && r !== last)!
        assert.throws(() => advance(s, { type: 'travel', map: third }))
        investigate(s, third)
        assert.deepEqual(s.journey!.regions, [first, last, third])
        assert.deepEqual(s.journey!.choices, choices)
        assert.equal(s.legacy!.keepsakes.length, 4)
        advance(s, { type: 'travel', map: 'capital' })
        ending(s, 'watch')
        assert.equal(s.journey?.ending, 'watch')
        assert.throws(() => advance(s, { type: 'interact', id: 'vChest' }))
        advance(s, { type: 'explore' })
        assert.equal(s.map, 'capital')
        assert.deepEqual(s.journey!.choices, choices)
        assert.equal(s.journey?.story, undefined)
        assert.equal(s.journey?.ending, undefined)
        assert.equal(s.journey?.core, core)
        assert.equal(s.plays, 33)
      }
  }
  assert.equal(count, 24)
})

test('三条专属、两种机芯和六种接力顺序，首次通关或旧记录不能代替本次调查', () => {
  let count = 0
  for (const story of Object.keys(STORY_MAP) as Story[]) {
    for (const core of ['ferry', 'relay'] as const) {
      for (const first of REGIONS)
        for (const last of REGIONS) {
          if (first === last) continue
          const s = oldSave()
          king(s, first, last, story === 'tide' ? 'relay' : 'ferry')
          ending(s, story)
          advance(s, { type: 'replay', node: 'capital', role: 'healer', name: '雪灯', story })
          assert.equal(s.journey?.core, undefined)
          assert.equal(s.party.at(-1)?.name, '雷恩')
          assignCore(s, core)
          assert.ok(destinations(s).includes('church'))
          assert.throws(() => readRecord(s))
          advance(s, { type: 'travel', map: 'church' })
          assert.throws(() => advance(s, { type: 'travel', map: STORY_MAP[story] }))
          advance(s, { type: 'interact', id: 'hymn' })
          assert.throws(() => advance(s, { type: 'choose', id: 'go' }))
          advance(s, { type: 'choose', id: 'sun' })
          assert.equal(s.journey?.score, undefined)
          advance(s, { type: 'choose', id: 'listen' })
          advance(s, { type: 'close' })
          advance(s, { type: 'interact', id: 'hymn' })
          advance(s, { type: 'choose', id: 'go' })
          assert.equal(s.map, STORY_MAP[story])
          const other = story === 'watch' ? 'road' : 'watch'
          assert.throws(() => travel(s, STORY_MAP[other]))
          assert.throws(() => completeStory(s, other))
          completeStory(s, story)
          advance(s, { type: 'travel', map: first })
          assert.throws(() => completeRelay(s, first))
          advance(s, { type: 'travel', map: 'capital' })
          readRecord(s)
          for (const region of [first, last]) {
            assert.ok(!availableEndings(s).includes('chorus'))
            advance(s, { type: 'travel', map: region })
            completeRelay(s, region)
            assert.throws(() => completeRelay(s, region))
          }
          assert.deepEqual(s.journey!.relays, [first, last])
          assert.deepEqual(availableEndings(s), ['watch', core === 'relay' ? 'tide' : 'road', 'chorus'])
          advance(s, { type: 'travel', map: 'capital' })
          s.flags.relayGroveBattle = true
          s.puzzle.chorusDrum = 3
          checkpoint(s, 'finale')
          beginFinale(s, 'chorus')
          assert.throws(() => finishEnding(s, 'chorus', ['未完成']))
          s.flags.chorusAnswered = true
          finishEnding(s, 'chorus', ['两地收到回信'])
          assert.deepEqual(s.legacy!.endings, [story, 'chorus'])
          advance(s, { type: 'replay', node: 'finale', story })
          assert.equal(s.journey?.core, core)
          assert.equal(s.journey?.evidence, undefined)
          assert.equal(s.journey?.record, undefined)
          assert.equal(s.flags.relayGroveBattle, undefined)
          assert.equal(s.puzzle.chorusDrum, undefined)
          assert.deepEqual(s.journey?.relays, [])
          assert.equal(availableEndings(s).includes('chorus'), false)
          advance(s, { type: 'explore' })
          assert.deepEqual(s.journey?.relays, [first, last])
          assert.equal(s.flags.chorusAnswered, undefined)
          assert.equal(availableEndings(s).includes('chorus'), true)
          count++
        }
    }
  }
  assert.equal(count, 36)
})

test('节点恢复、换职业、纪念物限制与反复重开不覆盖原世界，也不递归保存历史', () => {
  const s = oldSave('mage')
  king(s, 'grove', 'salt', 'ferry')
  ending(s, 'road')
  const old = structuredClone(s.legacy!)
  const again = { type: 'replay', story: 'road', node: 'start', role: 'ranger', name: '雨' } as const
  for (const extra of [
    { story: 'chorus' },
    { story: 'tide' },
    { node: 'church' },
    { node: 'constructor' },
    { node: 'ridge', keepsake: 'ticket' },
    { keepsake: ['ticket', 'knot'] },
    { keepsake: 'mirror' },
    { role: null },
    { name: '' }
  ]) {
    const before = structuredClone(s)
    assert.throws(() => advance(s, { ...again, ...extra } as Action))
    assert.deepEqual(s, before)
  }
  advance(s, { ...again, keepsake: 'knot' })
  assert.equal(s.journey?.keepsake, 'knot')
  assert.equal(s.party[0].level, 1)
  assert.equal(s.party.length, 1)
  assert.equal(s.flags.dawn, undefined)
  advance(s, { ...again })
  assert.equal(s.journey?.keepsake, undefined)
  for (let i = 0; i < 30; i++) {
    const node = i % 2 ? 'fork' : 'ridge'
    advance(s, { type: 'replay', node, story: 'road' })
    assert.deepEqual(s.party, old.nodes[node]!.party)
    assert.deepEqual(s.legacy, old)
  }
  for (const copy of [...Object.values(s.legacy!.nodes), s.legacy!.cleared!]) {
    for (const key of ['version', 'plays', 'legacy']) assert.ok(!Object.hasOwn(copy, key))
  }
  assert.equal(s.version, 405)
  advance(s, { type: 'restart', role: 'mage', name: '静' })
  assert.ok(!Object.hasOwn(s, 'journey'))
  assert.deepEqual(s.legacy, old)
  advance(s, { type: 'explore' })
  assert.equal(s.journey?.core, 'ferry')
  assert.equal(s.journey?.story, undefined)
})

test('探索与新冒险各自保留新增进度，旧通关档解锁的木哨只增加森林对话', () => {
  const s = oldSave()
  king(s, 'grove', 'salt', 'relay')
  ending(s, 'tide')
  advance(s, {
    type: 'replay',
    node: 'start',
    role: 'mage',
    name: '清雨',
    story: 'tide',
    keepsake: 'whistle'
  })
  advance(s, { type: 'interact', id: 'vChest' })
  assert.throws(() => advance(s, { type: 'explore' }))
  advance(s, { type: 'next' })
  const supplies = structuredClone(s.items)
  const plays = s.plays
  advance(s, { type: 'explore' })
  assert.equal(s.map, 'capital')
  assert.ok(s.journey?.exploring)
  assert.ok(s.legacy?.suspended)
  assert.throws(() => advance(s, { type: 'explore' }))
  assert.throws(() => advance(s, { type: 'restart', role: 'hero', name: '按错' }))
  advance(s, { type: 'travel', map: 'village' })
  advance(s, { type: 'interact', id: 'vChest' })
  advance(s, { type: 'next' })
  const oldStock = structuredClone(s.items)
  advance(s, { type: 'resume' })
  assert.equal(s.party[0].name, '清雨')
  assert.deepEqual(s.items, supplies)
  assert.equal(s.plays, plays)
  assert.equal(s.legacy?.suspended, undefined)
  assert.throws(() => advance(s, { type: 'resume' }))
  s.map = 'forest'
  s.flags.net = true
  join(s, 'ranger')
  advance(s, { type: 'interact', id: 'stump' })
  assert.equal(s.panel?.point, 'forestWhistle')
  advance(s, { type: 'choose', id: 'readMark' })
  advance(s, { type: 'next' })
  assert.deepEqual(s.items, supplies)
  assert.ok(!s.flags.stump && s.flags.forestWhistle)
  advance(s, { type: 'interact', id: 'stump' })
  advance(s, { type: 'next' })
  assert.equal(s.items.herb, supplies.herb + 2)
  advance(s, { type: 'explore' })
  assert.deepEqual(s.items, oldStock)
  assert.equal(s.map, 'village')
  advance(s, { type: 'resume' })
  assert.equal(s.map, 'forest')
  assert.ok(s.flags.forestWhistle && s.flags.stump)
})

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test(
  '隔离 MySQL 里两台设备同时重玩，同一请求只开一局，过期指令不覆盖世界',
  { skip: !isolated },
  async (t) => {
    const user = 'journey_' + randomUUID().slice(0, 10)
    const pass = randomUUID()
    const a = await authenticate(user, pass, true)
    t.after(async () => {
      try {
        await db.execute('DELETE FROM adventure_players WHERE username=?', [user])
      } finally {
        await db.end()
      }
    })
    const b = await authenticate(user, pass, false)
    const s = oldSave()
    king(s, 'salt', 'grove', 'relay')
    ending(s, 'tide')
    await db.execute('UPDATE adventure_players SET state=?,version=? WHERE username=?', [
      JSON.stringify(s),
      s.version,
      user
    ])
    const replay = {
      username: user,
      version: s.version,
      requestId: randomUUID(),
      action: {
        type: 'replay',
        node: 'finale',
        story: 'tide',
        role: 'ranger',
        name: '树芽'
      } as const
    }
    const [x, y] = await Promise.all([session(a, replay), session(b, replay)])
    assert.deepEqual(x, y)
    assert.equal(x.state.version, 406)
    assert.equal(x.state.plays, 34)
    assert.equal(x.state.party[1].name, '雷恩')
    await assert.rejects(session(a, { ...replay, requestId: randomUUID() }), /另一台设备/)
    await assert.rejects(session(b, { ...replay, action: { type: 'explore' } }), /重复的请求号/)
    const old = await session(a, {
      ...replay,
      requestId: randomUUID(),
      version: 406,
      action: { type: 'explore' }
    })
    const resumed = await session(b, replay)
    assert.equal(resumed.state.version, 407)
    assert.deepEqual(resumed, old)
    assert.deepEqual(old.state.party, s.party)
    assert.deepEqual(old.state.journey?.regions, ['salt', 'grove'])
    assert.equal(old.state.journey?.story, undefined)
  }
)
