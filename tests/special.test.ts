import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import { assignCore, checkpoint } from '../server/journey'
import { authenticate, db, session } from '../server/store'
import {
  ITEMS,
  objective,
  quests,
  ROLES,
  skillsFor,
  visible,
  type Action,
  type GameState,
  type Role
} from '../shared/game'
import {
  availableEndings,
  canRelay,
  REGIONS,
  STORY_MAP,
  type Core,
  type Story,
  type Region
} from '../shared/journey'
import { landPoints } from '../shared/lands'
import { levels } from '../shared/lands/seabed'
import { team, turn } from './grove-play'

const stories: Story[] = ['watch', 'road', 'tide']
const proof = { watch: 'outpostPage', road: 'postroadStamp', tide: 'seabedReed' }
const finish = { watch: 'two', road: 'draw', tide: 'record' }
const finalSpot = { watch: 'Yu', road: 'Hold', tide: 'Drum' }
const align = { watch: 'nw zero two', road: 'nine up inside round', tide: 'rod short wall' }

function late(story: Story, role: Role = 'hero', core: Core = 'ferry') {
  // 账号已有主要结局和普通王城节点。专属地图、谱架、旧记录、接力均从零开始。
  const s = team()
  s.map = 'capital'
  s.journey!.visited.push('church', ...REGIONS, 'capital')
  s.journey!.regions = ['grove', 'salt', 'harbor']
  s.journey!.choices = { harbor: 'ship', grove: 'post', salt: 'station' }
  Object.assign(s.flags, {
    capitalLadder: true,
    capitalHandover: true,
    groveBearing: true,
    saltSpoon: true,
    harborBook: true,
    harborTow: true,
    harborDock: true,
    harborFish: true,
    harborNet: true,
    harborSoup: true
  })
  checkpoint(s, 'capital')
  assignCore(s, core)
  checkpoint(s, 'finale')
  s.legacy!.endings = [...stories]
  s.legacy!.cleared = structuredClone(s.legacy!.nodes.finale)
  advance(s, { type: 'replay', node: 'finale', story, role, name: '昼星' })
  assert.equal(s.party[0].id, role)
  assert.ok(!visible(s, 'capitalOld'))
  advance(s, { type: 'travel', map: 'church' })
  return s
}

function choose(s: GameState, id: string) {
  assert.ok(
    s.panel?.choices.some((c) => c.id === id),
    id + ' ' + JSON.stringify(s.panel)
  )
  advance(s, { type: 'choose', id })
}
function next(s: GameState) {
  advance(s, { type: 'next' })
}
function gate(s: GameState) {
  const map = STORY_MAP[s.journey!.story!]
  assert.equal(s.map, 'church')
  assert.throws(() => advance(s, { type: 'travel', map }))
  advance(s, { type: 'interact', id: 'hymn' })
  if (!s.journey?.score) {
    assert.throws(() => advance(s, { type: 'choose', id: 'go' }))
    choose(s, 'sun')
    choose(s, 'listen')
    advance(s, { type: 'close' })
    advance(s, { type: 'interact', id: 'hymn' })
  }
  choose(s, 'go')
  assert.equal(s.map, map)
  for (const other of Object.values(STORY_MAP))
    if (other !== map) assert.throws(() => advance(s, { type: 'interact', id: other + 'Back' }))
}

function checkGoal(s: GameState) {
  if (s.map !== STORY_MAP[s.journey!.story!]) return
  const goal = objective(s)
  assert.ok(goal.ids.length && goal.ids.every((id) => visible(s, id)), s.map + ' ' + JSON.stringify(goal))
  const absent = ROLES[s.party[0].id].name
  assert.ok(!JSON.stringify([s.panel, quests(s)]).includes(absent), '缺席的同伴 ' + absent)
}
function visit(s: GameState, ...actions: string[]) {
  let text = ''
  for (const line of actions) {
    const [suffix, ...keys] = line.split(' ')
    const id = s.map + suffix
    const { x, z } = landPoints(s.map).find((p) => p.id === id)!
    assert.ok(visible(s, id), id + ' 不可见 ' + JSON.stringify(objective(s)))
    advance(s, { type: 'interact', id, position: { x, z } })
    text += s.panel?.text || ''
    checkGoal(s)
    for (const key of keys) {
      if (key === 'close') advance(s, { type: 'close' })
      else choose(s, key)
      text += s.panel?.text || ''
      checkGoal(s)
    }
    if (s.panel && !s.panel.choices.length) next(s)
    assert.equal(s.panel, null, line + ' ' + JSON.stringify(s.panel))
  }
  return text
}
function blocked(s: GameState, ...suffixes: string[]) {
  for (const suffix of suffixes) assert.throws(() => advance(s, { type: 'interact', id: s.map + suffix }))
}
function back(s: GameState) {
  visit(s, 'Back church')
  assert.equal(s.map, 'church')
  assert.equal(s.entry, 'churchBack')
  assert.equal(s.position, null)
}
function revisit(s: GameState) {
  back(s)
  if (s.flags.ridgeOpen) {
    advance(s, { type: 'travel', map: 'capital' })
    blocked(s, 'Old', 'Drum')
    advance(s, { type: 'travel', map: 'church' })
  }
  gate(s)
}
function watch(s: GameState, brick: boolean) {
  blocked(s, 'Window', 'Axle', 'Lamp', 'Low')
  visit(s, 'Board sweep', 'Yu ask', 'Seat large small', 'Stove rest', 'Box take', 'Bowl')
  assert.match(visit(s, 'Low try long short', 'Mid try long double'), /吸饱/)
  visit(s, 'Back store church')
  gate(s)
  blocked(s, 'High')
  visit(
    s,
    'Box take',
    'Chip take',
    'Bowl fit glue trace glue',
    'High try double long',
    'Tongue look rock clip',
    brick ? 'Axle brick' : 'Axle hands',
    'Lamp start'
  )
  assert.equal(s.battle?.id, 'outpostLamp')
  turn(s, 'flag/long')
  turn(s, 'flag/long')
  assert.ok(s.battle!.defeated)
  advance(s, { type: 'retreat' })
  assert.equal(s.map, 'outpost')
  assert.equal(s.flags.outpostBrick, brick)
  assert.ok(s.flags.outpostHigh)
  visit(s, 'Lamp start')
  turn(s)
  turn(s)
  advance(s, { type: 'retry' })
  turn(s, 'block', 'flag/short')
  turn(s, 'guard', 'guard', 'flag/double', 'shovel')
  turn(s, 'flag/long', brick ? 'guard' : 'warm')
  assert.equal(!!s.battle!.field!.used, brick)
  turn(s, 'guard', 'guard', 'block', 'badge')
  assert.equal(s.panel?.kind, 'victory')
  next(s)
  assert.ok(!s.journey!.evidence)
  revisit(s)
  blocked(s, 'Lamp')
  visit(s, 'Window open', 'West insert cover turn close', 'North insert cover turn turn close')
  assert.equal(s.puzzle.outpostWest, 3)
  visit(s, 'West turn close', 'East insert cover turn turn close', 'Window stack sign')
  assert.ok(!s.journey!.evidence)
  visit(s, 'Yu north nw one close')
  assert.ok(s.flags.outpostNoodles)
}
function road(s: GameState) {
  blocked(s, 'Hold', 'Hatch', 'Bridge', 'Yard')
  assert.match(visit(s, 'Box listen knock call back move right bag move left right'), /墙先到了/)
  visit(s, 'Qing up down carry', 'Sign flip take', 'Seat down pour up pour')
  assert.match(visit(s, 'Bridge board3 lay stone hold stone lay board4 lay board6 lay'), /冲歪/)
  visit(s, 'Rope tie', 'Gate rules now close', 'Duck hinge track flip paper')
  blocked(s, 'Yard')
  visit(s, 'Gate old', 'Arch track flip hinge dig patch paper')
  blocked(s, 'Map')
  assert.match(visit(s, 'Duck paper', 'Duck match', 'Arch match'), /不在拱内/)
  revisit(s)
  assert.ok(s.flags.postroadRope)
  visit(
    s,
    'Yard flip hinge track paper',
    'Yard match',
    'Wood take',
    'Rail draw high door low',
    'Arch paper side up stamp'
  )
  visit(s, 'Map print turn', 'Bench push', 'Inside paper')
  assert.deepEqual(objective(s).ids, ['postroadHatch'])
  visit(s, 'Hatch open', 'Register paper', 'Send paper', 'Proxy paper')
  visit(s, 'Inside partner send')
  assert.ok(!s.journey!.evidence)
  revisit(s)
  blocked(s, 'Hold')
  assert.match(visit(s, 'Inside'), /已滑到里侧/)
  visit(s, 'Hatch catch wait catch', 'Hold sign put shut close')
  revisit(s)
  visit(s, 'Hold rub close')
  assert.ok(s.flags.postroadRail)
}
function tide(s: GameState) {
  blocked(s, 'Lever', 'Drum', 'Reed', 'Sea')
  visit(s, 'Lobby walk', 'Man ask', 'Cards 2 4 1 3', 'Fifth shoe lift', 'Man ring', 'Gauge rub', 'Pump pull')
  visit(s, 'Sea look', 'Gate look', 'Valve look')
  assert.match(visit(s, 'Model gate side drain gate drain gate flush close'), /冲开泥塞/)
  assert.equal(s.puzzle.seabedPractice, 5)
  assert.ok(!s.flags.seabedClear && !s.flags.seabedTide)
  visit(s, 'Pump start', 'Gate gate close', 'Valve flush close')
  assert.deepEqual(levels(s.puzzle.seabedStep), { east: 1, west: 2, air: 5 })
  visit(s, 'Sea drain', 'Gate gate', 'Sea drain', 'Gate gate')
  revisit(s)
  assert.deepEqual(levels(s.puzzle.seabedStep), { east: 1, west: 0, air: 1 })
  visit(s, 'Sea drain')
  blocked(s, 'Lever')
  visit(s, 'Pump fill', 'Sea drain', 'Gate gate', 'Sea drain', 'Gate gate', 'Sea drain')
  assert.equal(s.puzzle.seabedFailures, 2)
  visit(s, 'Pump two')
  assert.deepEqual(levels(s.puzzle.seabedStep), { east: 0, west: 1, air: 2 })
  visit(s, 'Gate gate', 'Valve flush', 'Dish fill sun shade', 'Shells small3 large3 large5 small5 small3')
  assert.deepEqual(levels(s.puzzle.seabedStep), { east: 0, west: 0, air: 0 })
  visit(s, 'Lever tap turn turn more off play0 play1 play2 close')
  assert.match(visit(s, 'Tracks play stack a b c keep close'), /细纹消失/)
  blocked(s, 'Reed')
  visit(s, 'Tracks b keep', 'Reed wait press close')
  revisit(s)
  visit(s, 'Reed press', 'Fifth good wait', 'Drum cards crank drum crank close')
  assert.ok(s.flags.seabedShells)
  assert.equal(s.items.seabedReed, 1)
  assert.ok(!s.journey!.evidence)
}
function lastAction(story: Story, s: GameState, brick = true) {
  gate(s)
  if (story === 'watch') watch(s, brick)
  if (story === 'road') road(s)
  if (story === 'tide') tide(s)
  revisit(s)
  assert.ok(!s.journey?.evidence)
  advance(s, { type: 'interact', id: s.map + finalSpot[story] })
  assert.ok(s.panel?.choices.some((c) => c.id === finish[story]))
  return { type: 'choose', id: finish[story] } as const
}
function investigate(story: Story, s: GameState, brick = true) {
  const before = structuredClone({ items: s.items, gold: s.gold, xp: s.party.map((a) => a.xp) })
  advance(s, lastAction(story, s, brick))
  next(s)
  assert.ok(s.journey?.evidence && !s.journey.record)
  back(s)
  gate(s)
  visit(s, finalSpot[story])
  if (story === 'watch') assert.match(visit(s, 'Board', 'Seat', 'Stove rest'), /洗好/)
  if (story === 'road') assert.match(visit(s, 'Rail', 'Map'), /亲自确认/)
  if (story === 'tide') assert.match(visit(s, 'Lobby', 'Drum'), /五条干毛巾/)
  assert.deepEqual(s.items, { ...before.items, [proof[story]]: 1 })
  assert.equal(s.gold, before.gold)
  assert.deepEqual(
    s.party.map((a) => a.xp),
    before.xp
  )
  assert.ok(quests(s).some((q) => q.done && q.text.includes(ITEMS[proof[story]].name)))
  back(s)
}
function relay(s: GameState, r: Region) {
  const first = s.journey!.relays[0]
  advance(s, { type: 'travel', map: r })
  if (r === 'grove') {
    visit(s, 'Crown relay', 'Relay loose', 'Curtain screen raise', 'Relay bird grip unlink start')
    for (const [move, guard] of [
      ['tail', 'pad'],
      ['loop', 'deflect'],
      ['reel', 'pad'],
      ['pass', 'deflect']
    ])
      turn(s, move, guard)
    next(s)
    visit(
      s,
      first === 'salt' ? 'Relay gap4 tight send' : first ? 'Relay gap2 tight send' : 'Relay gap3 low send'
    )
  } else if (r === 'harbor') {
    visit(
      s,
      'Dock borrow',
      'Fish cover',
      'Net cover',
      'Soup cover',
      'Fish blink',
      'Relay still reef',
      first === 'salt' ? 'Dock gap4 scarf send' : first ? 'Dock gap3 scarf send' : 'Dock gap2 half send'
    )
  } else {
    visit(
      s,
      'Shuo borrow',
      'Relay north south se clip thread straight hold',
      'Peg remove',
      first === 'grove'
        ? 'Relay gap3 release'
        : first
          ? 'Relay gap2 release'
          : 'Relay pull loose pull press send'
    )
  }
  assert.ok(!canRelay(s, r))
  advance(s, { type: 'travel', map: 'capital' })
}
for (const story of stories) {
  test(STORY_MAP[story] + ' · 王城节点换职、实地调查、旧鼓及两机芯各六种接力', () => {
    for (const core of ['ferry', 'relay'] as const) {
      const s = late(story, core === 'ferry' ? 'mage' : 'ranger', core)
      investigate(story, s, core === 'ferry')
      advance(s, { type: 'travel', map: 'capital' })
      blocked(s, 'Drum', 'Roof')
      assert.ok(!canRelay(s, 'grove'))
      visit(s, 'Old ' + align[story], 'Drum turn lift replay extend press close')
      assert.ok(!s.journey!.record)
      visit(s, 'Drum answer')
      assert.ok(s.journey!.record)
      for (const first of REGIONS)
        for (const second of REGIONS) {
          if (first === second) continue
          const run = structuredClone(s)
          relay(run, first)
          assert.ok(!availableEndings(run).includes('chorus'))
          relay(run, second)
          assert.deepEqual(run.journey!.relays, [first, second])
          assert.deepEqual(availableEndings(run), ['watch', core === 'ferry' ? 'road' : 'tide', 'chorus'])
          assert.ok(visible(run, 'capitalRoof'))
        }
    }
  })
}

function firstChapter(s: GameState, peace: boolean) {
  const answers: Record<string, string> = {
    seal: '201',
    net: '201',
    sluice: '001',
    wheel: '00',
    organ: '0110',
    ghost: '201'
  }
  for (const id of [
    'elder',
    'lamp',
    'gate',
    'forestExit',
    'net',
    'tracks',
    'wolf',
    'boar',
    'bridge',
    'toMill',
    'mage',
    'rat',
    'sluice',
    'wheel',
    'armor',
    'mage',
    'millBack',
    'toChurch',
    'healer',
    'ghost',
    'hymn',
    'organ',
    'guard',
    'healer'
  ]) {
    advance(s, { type: 'interact', id })
    let i = 0
    while (s.panel) {
      const p = s.panel
      if (!p.choices.length) next(s)
      else if (p.point === 'ghost' && peace) choose(s, p.step === 1 ? 'peace' : answers.ghost[i++])
      else if (p.kind === 'puzzle') choose(s, answers[p.point][i++])
      else choose(s, p.choices[0].id)
    }
    while (s.battle) {
      assert.ok(!s.battle.defeated && s.battle.round < 25, id + ' · ' + s.party[0].id)
      const moves = s.party
        .filter((a) => a.hp)
        .map(({ id: actor }) => {
          const choices = skillsFor(s, actor)
          const injured = s.party.find((a) => a.hp <= a.maxHp / 3)
          if (injured && choices.some((k) => k.id === 'prayer' && !k.disabled))
            return { actor, skill: 'prayer', target: injured.id }
          const skill =
            choices.find((k) => ['slash', 'arrow', 'lightning', 'glow'].includes(k.id) && !k.disabled) ||
            choices[0]
          return { actor, skill: skill.id, target: skill.targets[0].id }
        })
      advance(s, { type: 'turn', moves })
    }
    if (s.panel) next(s)
  }
  assert.equal(!!s.flags.friend_ghost, peace)
  assert.equal(s.party.length, 4)
}
test('从头重玩 · 四职业各走三线，首章幽灯两解，晨钟原路不受影响', () => {
  for (const story of stories)
    for (const role of Object.keys(ROLES) as Role[]) {
      const s = late(story)
      advance(s, { type: 'replay', node: 'start', role, name: '昼星', story })
      firstChapter(s, role === 'hero' || role === 'mage')
      assert.ok(!s.flags.ridgeOpen && !s.flags.ridgeArrow)
      investigate(story, s, role === 'hero')
      assert.ok(s.flags.organ && s.flags.guard && s.flags.hymn)
      assert.throws(() => advance(s, { type: 'travel', map: 'capital' }))
      advance(s, { type: 'interact', id: 'churchBack' })
      advance(s, { type: 'interact', id: 'toTower' })
      assert.equal(s.map, 'tower')
    }
})
test('普通冒险、错选专属线、队伍未齐都不可提前进入', () => {
  const s = initialState()
  for (const story of stories)
    assert.throws(() => advance(s, { type: 'replay', story, node: 'start', role: 'hero', name: '小雨' }))
  const r = late('watch')
  r.legacy!.endings = ['watch']
  assert.throws(() => advance(r, { type: 'replay', story: 'road', node: 'finale' }))
  r.party.pop()
  advance(r, { type: 'interact', id: 'hymn' })
  assert.ok(!r.journey?.score && r.panel?.point !== 'score')
  for (const map of Object.values(STORY_MAP)) assert.throws(() => advance(r, { type: 'travel', map }))
})
test('暂存与恢复只续接本次。含调查记录的节点重玩时，专属道具、旗标、机关和接力一起清除', () => {
  for (const story of stories) {
    const s = late(story, 'healer')
    investigate(story, s)
    advance(s, { type: 'explore' })
    assert.ok(!s.journey?.evidence && !s.items[proof[story]])
    advance(s, { type: 'resume' })
    assert.equal(s.items[proof[story]], 1)
    advance(s, { type: 'travel', map: 'capital' })
    visit(s, 'Old ' + align[story], 'Drum turn lift replay extend press answer')
    relay(s, 'salt')
    // 捕获另一次初达终章的节点，包含当时已做过的调查。
    s.journey!.nodes = s.journey!.nodes.filter((n) => n !== 'finale')
    checkpoint(s, 'finale')
    assert.equal(s.legacy!.nodes.finale!.items[proof[story]], 1)
    advance(s, { type: 'replay', node: 'finale', story })
    for (const data of [s.flags, s.puzzle, s.items])
      assert.ok(!Object.keys(data).some((key) => /^(outpost|postroad|seabed|chorus|relay)/.test(key)))
    assert.ok(!s.journey!.score && !s.journey!.evidence && !s.journey!.record && !s.journey!.relays.length)
    blocked(s, 'Old', 'Drum')
    advance(s, { type: 'travel', map: 'church' })
    gate(s)
    blocked(s, finalSpot[story])
  }
})
function interruption(story: Story, s: GameState): Action {
  gate(s)
  if (story === 'watch') {
    visit(
      s,
      'Board sweep',
      'Yu ask',
      'Seat small',
      'Box take',
      'Low try short',
      'Mid try double',
      'High try long',
      'Tongue look clip',
      'Axle brick',
      'Lamp start'
    )
    turn(s, 'block', 'flag/short')
    turn(s, 'guard', 'guard', 'flag/double', 'shovel')
    turn(s, 'flag/long')
    const moves = s.party.map(({ id: actor }) => {
      const skill = actor === 'mage' ? 'block' : actor === 'healer' ? 'badge' : 'guard'
      return { actor, skill, target: skillsFor(s, actor).find((k) => k.id === skill)!.targets[0].id }
    })
    return { type: 'turn', moves }
  }
  if (story === 'road') {
    visit(
      s,
      'Box listen bag move right',
      'Qing down carry',
      'Sign flip take',
      'Seat up pour',
      'Bridge hold stone board6 lay',
      'Rope tie',
      'Gate rules old',
      'Duck flip hinge track paper',
      'Yard flip hinge track paper',
      'Arch flip hinge track dig patch paper up stamp',
      'Map print turn',
      'Bench push',
      'Register paper',
      'Send paper',
      'Proxy paper',
      'Inside paper',
      'Hatch open'
    )
    advance(s, { type: 'interact', id: 'postroadInside' })
    choose(s, 'partner')
    return { type: 'choose', id: 'send' }
  }
  visit(
    s,
    'Lobby walk',
    'Man ask',
    'Cards 1 2 3 4',
    'Fifth shoe lift',
    'Man ring',
    'Gauge rub',
    'Pump pull',
    'Gate look',
    'Sea look',
    'Valve look',
    'Model side close',
    'Pump start',
    'Sea drain',
    'Gate gate',
    'Sea drain',
    'Gate gate'
  )
  advance(s, { type: 'interact', id: 'seabedSea' })
  return { type: 'choose', id: 'drain' }
}
const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test(
  '交班战末轮、投信、误排海与三份证据提交前换端，丢弃响应、并发提交、重发与过期请求',
  { skip: !isolated },
  async (t) => {
    const user = 'spec_' + randomUUID().slice(0, 12),
      pass = randomUUID()
    const left = await authenticate(user, pass, true)
    t.after(async () => {
      try {
        await db.execute('DELETE FROM adventure_players WHERE username=?', [user])
      } finally {
        await db.end()
      }
    })
    const right = await authenticate(user, pass, false)
    async function recover(s: GameState, action: Action) {
      const version = (await session(left)).state.version
      await db.execute('UPDATE adventure_players SET state=?, version=? WHERE username=?', [
        JSON.stringify({ ...s, version }),
        version,
        user
      ])
      const cmd = { username: user, version, action, requestId: randomUUID() }
      const replies = await Promise.all([session(left, cmd), session(right, cmd)])
      if (action.type === 'turn') assert.equal(replies.filter((reply) => reply.events.length).length, 1)
      const recovered = await session(right)
      assert.equal(recovered.state.version, version + 1)
      assert.deepEqual(await session(left, cmd), recovered)
      await assert.rejects(session(right, { ...cmd, requestId: randomUUID() }), /另一台设备/)
      const resumed = await session(right, {
        username: user,
        version: version + 1,
        requestId: randomUUID(),
        action: { type: 'next' }
      })
      assert.equal(resumed.state.panel, null)
      assert.deepEqual(await session(left, cmd), resumed)
      return resumed.state
    }
    for (const story of stories) {
      const prior = late(story)
      const ongoing = await recover(prior, interruption(story, prior))
      assert.ok(!ongoing.journey!.evidence)
      if (story === 'watch') {
        assert.ok(ongoing.flags.outpostLamp)
        visit(ongoing, 'Window open')
      } else if (story === 'road') {
        assert.ok(ongoing.flags.postroadSent)
        visit(ongoing, 'Hatch wait catch')
      } else {
        assert.ok(ongoing.flags.seabedDry && ongoing.puzzle.seabedFailures === 1)
        visit(ongoing, 'Pump two', 'Gate gate', 'Valve flush')
        assert.ok(ongoing.flags.seabedClear)
      }
      const s = late(story)
      const done = await recover(s, lastAction(story, s))
      assert.equal(done.items[proof[story]], 1)
      assert.ok(done.journey?.evidence)
    }
  }
)
