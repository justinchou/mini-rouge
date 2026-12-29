import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import { checkpoint } from '../server/journey'
import { actor } from '../server/party'
import { authenticate, db, session } from '../server/store'
import {
  objective,
  quests,
  skillsFor,
  visible,
  ROLES,
  type Action,
  type GameState,
  type Role
} from '../shared/game'
import { support } from '../shared/combat'
import {
  canSwitchAdventure,
  CORE_NAMES,
  ENDING_NAMES,
  REGIONS,
  type Core,
  type Decisions,
  type Ending,
  type Region,
  type Story
} from '../shared/journey'
import { routes } from '../shared/lands/capital'
import { ridgeReply, routes as ridgeRoutes } from '../shared/lands/ridge'
import { guides, leaders, points, posts } from '../shared/lands/summit'

const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']
const pairs = REGIONS.flatMap((a) => REGIONS.filter((b) => a !== b).map((b) => [a, b]))
const plans: [Ending, Core][] = [
  ['watch', 'ferry'],
  ['watch', 'relay'],
  ['road', 'ferry'],
  ['tide', 'relay']
]
const choices: Decisions[] = [
  { harbor: 'shore', grove: 'post', salt: 'station' },
  { harbor: 'ship', grove: 'cart', salt: 'roam' }
]

// 从交班已毕的真实存档边界开始，保留当次路线与队首职业。
function capital(core: Core, regions: Region[], i: number, story?: Story, relays: Region[] = []) {
  const lead = roles[i % 4]
  const s = initialState(lead)
  s.party = [lead, ...roles.filter((r) => r !== lead)].map((r) => actor(r, 14))
  s.party[0].name = '晨曦'
  s.flags = {
    dawn: true,
    ridgeOpen: true,
    ridgeArrow: true,
    ridgeAnchor: true,
    capitalEcho: true,
    capitalFerry: true,
    capitalRelay: true,
    capitalDepart: true,
    capitalHandover: true,
    ridgePaw: i % 2 === 0,
    capitalGesture: i % 3 === 0,
    capitalFlower: i % 3 === 0,
    capitalPie: i % 3 === 0,
    saltSnow: i % 2 === 0 && regions.includes('salt')
  }
  s.puzzle = { ridgeMark: 3, ridgeReply: (i % 3) + 1 }
  s.map = 'capital'
  const chosen: Partial<Decisions> = Object.fromEntries(regions.map((r) => [r, choices[i % 2][r]]))
  s.journey = {
    visited: ['village', 'ridge', ...regions, 'capital'],
    nodes: ['capital'],
    regions,
    choices: chosen,
    core,
    relays
  }
  if (story) {
    Object.assign(s.journey, { story, score: true, evidence: true, record: true })
    s.legacy = { endings: [story], nodes: {}, keepsakes: [], epilogues: { [story]: ['上一次回信'] } }
    s.plays++
  }
  checkpoint(s, 'finale')
  return s
}

const recording = new WeakMap<GameState, Action[]>()
function step(s: GameState, action: Action) {
  recording.get(s)?.push(action)
  const events = advance(s, action)
  Object.assign(s, JSON.parse(JSON.stringify(s)))
  return events
}
function visit(s: GameState, point: string, ...keys: string[]) {
  const id = point.startsWith('capital') ? point : 'summit' + point
  const goal = objective(s)
  assert.ok(visible(s, id), id + ' 不可达 ' + JSON.stringify(goal))
  if (s.map === 'summit' && point !== 'Fire') assert.ok(goal.ids.includes(id), JSON.stringify(goal))
  const pos = points.find((v) => v.id === id)
  step(s, { type: 'interact', id, ...(pos && { position: { x: pos.x, z: pos.z } }) })
  let text = s.panel?.text || ''
  for (const key of keys) {
    if (key === 'close') step(s, { type: 'close' })
    else {
      assert.ok(
        s.panel?.choices.some((c) => c.id === key),
        id + ' ' + key + ' ' + JSON.stringify(s.panel)
      )
      step(s, { type: 'choose', id: key })
    }
    text += '\n' + (s.panel?.text || '')
  }
  if (s.panel && !s.panel.choices.length) step(s, { type: 'next' })
  assert.equal(s.panel, null, id + ' ' + JSON.stringify(s.panel))
  if (s.map === 'summit' && !s.journey!.ending && !s.battle) {
    const g = objective(s)
    assert.ok(g.ids.length && g.ids.every((k) => visible(s, k)), id + ' ' + JSON.stringify(g))
    assert.ok(quests(s).find((q) => q.name.startsWith('归途 · ')))
  }
  return text
}

function play(s: GameState, ...commands: string[]) {
  const moves = roles.map((actor, i) => {
    const [skill, target] = (commands[i] || 'guard').split('/')
    const choice = skillsFor(s, actor).find((k) => k.id === skill)
    assert.ok(choice && !choice.disabled, actor + ' ' + skill + ' ' + s.battle!.hint)
    return { actor, skill, target: target || choice.targets[0].id }
  })
  return step(s, { type: 'turn', moves })
}

function assist(s: GameState, r: Region) {
  switch (s.journey!.choices[r]) {
    case 'shore':
      visit(s, 'Lan', 'west', 'east')
      visit(s, 'Beam', 'water', 'peg')
      break
    case 'ship':
      visit(s, 'Lan', 'bow', 'stern')
      visit(s, 'Beam', 'open', 'pool', 'throw')
      break
    case 'post':
      visit(s, 'Qing', 'high', 'low', 'high')
      visit(s, 'Bell', 'go', 'wait', 'soft', 'cut')
      break
    case 'cart':
      visit(s, 'Qing', 'wave', 'lower')
      visit(s, 'Bell', 'bench', 'wait', 'bench')
      break
    case 'station':
      visit(s, 'Shuo', 'wind', 'lee')
      visit(s, 'Tent', 'high', 'low', 'carry')
      break
    case 'roam':
      visit(s, 'Shuo', 'south', 'north')
      visit(s, 'Tent', 'front', 'back', 'take')
      break
    default:
      assert.fail('没有确认当地决定')
  }
}
function depart(s: GameState, end: Ending, pair: Region[]) {
  const [a, b] = pair
  const j = s.journey!
  const relays = [...j.relays]
  const initial = [...j.regions]
  visit(s, routes[end], 'preview', 'back', 'close')
  assert.equal(s.journey!.finale, undefined)
  visit(s, routes[end], 'preview', 'leave')
  assert.equal(s.journey!.finale, end)
  assert.equal(s.map, 'summit')
  assert.equal(s.legacy!.beforeFinale!.map, 'capital')
  assert.equal(canSwitchAdventure(s), false)
  assert.throws(() => advance(s, { type: 'travel', map: 'ridge' }))
  assert.throws(() => advance(s, { type: 'interact', id: 'summitDoor' }))
  if (end === 'chorus') {
    step(s, { type: 'interact', id: 'summitRoll' })
    assert.deepEqual(
      s.panel!.choices.map((c) => c.id),
      ['set']
    )
    step(s, { type: 'choose', id: 'set' })
    step(s, { type: 'next' })
  } else if (j.regions[0] !== a || j.regions[1] !== b) {
    visit(s, 'Roll', 'edit', a, 'close')
    visit(s, 'Roll', b, 'set')
  } else visit(s, 'Roll', 'set')
  assert.deepEqual(
    support(s).map((t) => t.id),
    pair
  )
  assert.equal(s.puzzle.summitFirst, REGIONS.indexOf(a) + 1)
  assert.equal(s.puzzle.summitSecond, REGIONS.indexOf(b) + 1)
  assist(s, a)
  visit(
    s,
    'Joint',
    REGIONS.find((r) => !pair.includes(r))!
  )
  assert.ok(s.flags.summitDisconnected)
  visit(s, posts[a][1].slice(6), 'reset')
  visit(s, 'Joint', b)
  assist(s, b)
  assert.deepEqual(s.journey!.relays, relays)
  assert.deepEqual(s.journey!.regions, initial)
  assert.deepEqual(guides(s), [...pair, ...initial.filter((r) => !pair.includes(r))])
}

function victory(s: GameState) {
  assert.equal(s.battle, null)
  assert.equal(s.panel?.kind, 'victory')
  assert.equal(s.gold, 10)
  assert.equal(s.items.herb, 3)
  assert.equal(s.party[0].xp, 0)
  step(s, { type: 'next' })
  assert.ok(!s.journey!.ending && !visible(s, 'summitSign') && !visible(s, 'summitFire'))
  assert.throws(() => advance(s, { type: 'interact', id: 'summitMeal' }))
}

function night(s: GameState) {
  const ferry = s.journey!.core === 'ferry'
  const [a, b] = support(s)
  const roll = visit(s, 'Book', 'hold', 'read')
  assert.ok(roll.includes(a.name) && roll.includes(b.name))
  const log = visit(s, 'Drill', 'hero', 'again', 'mage', 'ranger', 'healer', 'hero', 'try')
  assert.equal(log.includes('两指向下'), s.flags.capitalGesture)
  if (ferry) {
    visit(s, 'Hull', 'empty', 'beam', 'seat', 'sendEmpty', 'sendBeam', 'sendSeat')
    visit(s, 'Rings', 'near', 'far', 'bow', 'middle', 'back')
  } else {
    visit(s, 'Low', 'mark')
    visit(s, 'High', 'take')
    visit(s, 'Turn', 'flat', 'tilt')
    visit(s, 'Flag', 'one', 'two', 'give')
  }
  visit(s, 'Watch', 'start')
  play(s)
  play(s)
  assert.ok(s.battle?.defeated)
  step(s, { type: 'retreat' })
  assert.equal(s.map, 'summit')
  assert.ok(s.flags.summitDrill)
  visit(s, 'Fire', 'rest')
  visit(s, 'Watch', 'start')
  play(s, 'door', 'seal', ferry ? '' : 'report')
  play(s, 'seal', 'flame', ferry ? 'launch' : 'reply')
  play(s, 'buckle', '', ferry ? '' : 'report', 'seal')
  play(s, 'flame', ferry ? 'launch' : 'reply', 'seal')
  play(s, '', '', 'handover')
  victory(s)
  visit(s, 'Release', b.id, 'early', 'read', 'name', 'press', 'release')
  assert.equal(s.puzzle.summitLeader, REGIONS.indexOf(b.id) + 1)
}

function road(s: GameState) {
  visit(s, 'Stone', 'cover')
  visit(s, 'Post', 'write', 'post')
  visit(s, 'Rise', 'probe')
  visit(s, 'Mud', 'probe')
  visit(s, 'Span', 'probe')
  visit(s, 'Cargo', 'short', 'pile', 'join', 'beam', 'fixed', 'plank')
  visit(s, 'Model', 'beam', 'pile', 'plank', 'beam', 'fixed', 'close')
  visit(s, 'Model', 'lift', 'plank', 'ebb', 'plank', 'rise')
  visit(s, 'Signs', 'walk', 'dock', 'walk', 'rest', 'walk')
  visit(s, 'Road', 'start')
  play(s)
  play(s)
  assert.ok(s.battle?.defeated)
  step(s, { type: 'retry' })
  assert.ok(s.flags.summitModel && s.flags.summitSigns)
  play(s, 'send/pile', 'bags')
  assert.ok(s.battle!.field!.delivered)
  play(s, 'build', 'tension')
  play(s, 'send/beam', 'push')
  play(s, 'build', 'bags')
  play(s, 'send/plank', 'tension')
  play(s, 'build', 'push')
  victory(s)
  visit(s, 'Pass', 'leave', 'aside')
  visit(s, 'Pedlar', 'east', 'west')
  visit(s, 'Receipt', 'take')
}

function tide(s: GameState) {
  const [a, b] = support(s)
  visit(s, 'Up', 'read')
  visit(s, 'Down', 'read')
  visit(s, 'Tides', 't2', 't5', 't6', 't3', 't4', 'open5', 'open3')
  visit(s, 'Ask', 'ask', b.id, a.id)
  visit(s, 'Reply', 'one', 'two', a.id, b.id)
  visit(s, 'Chart', 'early', 'close')
  visit(s, 'Chart', 'split', 'none', 'same', 'late', 'draw')
  visit(s, 'Tide', 'start')
  play(s, 'ask', 'isolate')
  play(s, 'flow', 'collect/early')
  assert.ok(s.battle!.field!.missed)
  play(s, 'nextTide')
  assert.equal(s.battle!.field!.misses, 1)
  const twin = structuredClone(s)
  play(twin, 'ask', 'isolate')
  play(twin, 'flow', 'collect/same')
  assert.ok(twin.battle!.defeated)
  step(twin, { type: 'retry' })
  assert.ok(twin.flags.summitChart && twin.battle?.round === 1)
  play(s, 'ask', 'isolate')
  play(s, 'flow', 'collect/late')
  play(s, 'open', 'lead', 'pick')
  play(s, 'follow', 'isolate')
  play(s, 'flow', 'close')
  victory(s)
  visit(s, 'Dates', 'send', 'flip')
  visit(s, 'Calendar', s.flags.ridgePaw ? 'five' : 'last', 'close')
  visit(s, 'Calendar', 'stamp')
}

function chorus(s: GameState) {
  const [a, b] = s.journey!.relays
  const gap = 'gap' + (REGIONS.indexOf(a) + 2)
  const text = visit(s, 'Records', 'replay', 'play', 'gap1', gap, 'replay', 'play', gap, a, b)
  assert.match(text, { watch: /交班簿/, road: /水门九号/, tide: /隔声簧片/ }[s.journey!.story!])
  if (s.journey!.core === 'ferry') visit(s, 'Mirrors', 'first', 'second', 'more', 'back')
  else visit(s, 'Heads', 'lower', 'upper', 'axis', 'unplug', 'lower', 'pin')
  visit(s, 'Safety', 'up', 'down')
  visit(s, 'North', 'rub', 'fill', 'repeat')
  visit(s, 'East', 'rub', 'repeat', 'fill')
  visit(s, 'West', 'rub', 'early')
  visit(s, 'Drum', 'start')
  play(s, 'cut/west')
  play(s, 'wing', 'cut/east')
  assert.ok(s.battle!.defeated)
  step(s, { type: 'retreat' })
  assert.ok(s.flags.chorusSafety && s.flags.chorusRecords && s.flags.chorusNorth)
  assert.equal(s.map, 'summit')
  visit(s, 'Drum', 'start')
  play(s, 'mute', 'cut/west')
  play(s, 'wing', 'cut/north')
  play(s, 'mute', 'cut/east')
  play(s, 'shield', 'light')
  assert.equal(s.panel?.text, '没有旧回声了。')
  victory(s)
  assert.ok(s.flags.chorusDrum && !s.flags.chorusAnswered)
  visit(s, 'Answer', 'send', 'fake', 'close')
  assert.ok(!s.flags.chorusAnswered && !s.journey!.ending && !visible(s, 'summitSign'))
  visit(s, 'Answer', 'wait')
  assert.ok(s.flags.chorusAnswered && !s.journey!.ending)
}

function deliver(s: GameState) {
  const j = s.journey!,
    end = j.finale!
  const stop = visit(s, 'Sign', 'chalk')
  assert.match(stop, /北岭/)
  visit(s, 'Loop', 'cross')
  assert.equal(s.entry, 'summitSign')
  assert.equal(s.position, null)
  assert.equal(objective(s).text, '让别人看见我们')
  visit(s, 'Lamp', 'lift', 'call', 'wait')
  for (const [i, r] of guides(s).entries()) visit(s, 'Guide' + (i + 1), 'lost', j.choices[r]!)
  visit(s, 'Descent', 'go')
  assert.equal(s.entry, 'summitGate')
  assert.equal(s.position, null)
  visit(s, 'Gate', 'walk')
  assert.match(visit(s, 'Palm', 'palm', 'back'), /母龙/)
  const taking = visit(s, 'Door', 'take', 'turn', 'close')
  assert.equal(taking.includes('果酱爪印'), s.flags.ridgePaw)
  assert.ok(!s.journey!.ending && !visible(s, 'summitMeal'))
  assert.match(visit(s, 'Door', 'stamp'), /送达/)
  assert.ok(!s.journey!.ending)
  visit(s, 'Meal', 'breakfast')
  assert.equal(s.journey!.ending, end)
  assert.ok(canSwitchAdventure(s))
  const pages = s.legacy!.epilogues[end]!
  assert.equal(pages.length, 7)
  assert.ok(pages[0].includes(ENDING_NAMES[end]) && pages[0].includes(CORE_NAMES[j.core!]))
  if (end === 'watch') assert.ok(pages[0].includes(leaders[REGIONS[s.puzzle.summitLeader - 1]]))
  if (end === 'tide') assert.match(pages[0], s.flags.ridgePaw ? /初五/ : /廿五/)
  if (end === 'chorus') assert.deepEqual(s.legacy!.epilogues[j.story!], ['上一次回信'])
  assert.ok(pages[6].includes(ridgeReply(s)))
  assert.match(pages[6], [/一个也没少/, /明天在不在家/, /烤盘/][s.puzzle.ridgeReply - 1])
  assert.ok(!pages[4].includes(ROLES[s.party[0].id].name))
  for (const member of s.party.slice(1)) assert.ok(pages[4].includes(member.name))
  assert.equal(pages[4].includes('咸得很真'), s.flags.capitalPie)
  assert.equal(pages[4].includes('为什么笑'), s.flags.capitalGesture)
  assert.match(pages[5], /照月的嗓音.*\n.*笑话/)
  assert.doesNotMatch(pages.join('\n'), /undefined|null|NaN/)
  const saved = structuredClone(pages)
  step(s, { type: 'explore' })
  assert.equal(s.map, 'capital')
  assert.ok(!s.flags.summitDoor && !s.journey!.finale && !s.flags.chorusAnswered)
  assert.deepEqual(s.legacy!.epilogues[end], saved)
  return pages
}

function journey(s: GameState, end: Ending, pair: Region[]) {
  depart(s, end, pair)
  ;({ watch: night, road, tide, chorus })[end](s)
  return deliver(s)
}

for (const [end, core] of plans)
  test(ENDING_NAMES[end] + ' · ' + CORE_NAMES[core] + ' · 六种来路亲自接班到送达', () => {
    for (const [i, pair] of pairs.entries()) {
      const s = capital(core, pair, i)
      const pages = journey(s, end, pair)
      const left = REGIONS.find((r) => !pair.includes(r))!
      assert.ok(pages[REGIONS.indexOf(left) + 1].includes(ridgeRoutes.find((t) => t.map === left)!.note))
      if (pair.includes('harbor')) assert.match(pages[1], /首航.*第三下/)
      if (pair.includes('grove')) assert.match(pages[2], /第一声.*师父/)
      if (pair.includes('salt'))
        assert.match(pages[3], s.flags.saltSnow ? /第一场雪.*松针/ : /第一场雪.*车票/)
    }
  })

test('三地完成后换主力或半途改道 · 地方决定、未完成记录、实际在场人各自保留', () => {
  const s = capital('ferry', [...REGIONS], 2)
  const pages = journey(s, 'road', ['salt', 'harbor'])
  assert.match(pages[1], /汤铺/)
  assert.match(pages[2], /空床/)
  assert.match(pages[3], /柄朝左/)
  const partial: { flag: string; match: RegExp; absent: RegExp }[] = [
    { flag: 'harborTow', match: /小满已靠岸/, absent: /汤铺|船上|首航/ },
    { flag: 'groveRescue', match: /老陶/, absent: /师父|开着邮车/ },
    { flag: 'saltName', match: /去留还没定.*第一场雪/, absent: /七块门牌|井旁/ }
  ]
  for (const [i, r] of REGIONS.entries()) {
    const pair = REGIONS.filter((k) => k !== r)
    const t = capital('relay', pair, i)
    t.journey!.visited.push(r)
    t.flags[partial[i].flag] = true
    const page = journey(t, 'tide', pair)[i + 1]
    assert.match(page, partial[i].match)
    assert.doesNotMatch(page, partial[i].absent)
  }
})

for (const story of ['watch', 'road', 'tide'] as const)
  test('万家应答 · ' + ENDING_NAMES[story] + ' · 两种机芯各六种接力，第三地不抢棒', () => {
    for (const core of ['ferry', 'relay'] as const) {
      for (const [i, pair] of pairs.entries()) {
        const s = capital(core, i % 2 ? [...REGIONS] : [...pair].reverse(), i, story, pair)
        const pages = journey(s, 'chorus', pair)
        assert.match(pages[0], /空岗/)
        assert.deepEqual(s.journey!.relays, pair)
      }
    }
  })

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test(
  '隔离库双端 · 卸桩后、答复前、送信前交替接续，丢回包和同号重发不重复结局',
  { skip: !isolated },
  async (t) => {
    const username = 'sm_' + randomUUID().slice(0, 10)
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
    for (const end of ['road', 'chorus'] as const) {
      const pair: Region[] = ['grove', 'salt']
      const s = capital('ferry', pair, 3, end === 'chorus' ? 'tide' : undefined, end === 'chorus' ? pair : [])
      await db.execute('UPDATE adventure_players SET state=?,version=? WHERE username=?', [
        JSON.stringify(s),
        s.version,
        username
      ])
      const tape: Action[] = []
      recording.set(s, tape)
      journey(s, end, pair)
      let current = (await session(a)).state
      let unload = false,
        answer = false,
        stamp = false
      for (const [i, action] of tape.entries()) {
        const [first, second] = i % 2 ? [a, b] : [b, a]
        const cmd = { username, version: current.version, requestId: randomUUID(), action }
        const response = await session(first, cmd)
        const resumed = (await session(second)).state
        assert.deepEqual(resumed, response.state)
        assert.equal(resumed.version, current.version + 1)
        if (resumed.battle?.field?.delivered && resumed.battle.field.progress === 0) unload = true
        if (resumed.flags.chorusDrum && !resumed.flags.chorusAnswered) answer = true
        if (action.type === 'choose' && ['wait', 'stamp', 'breakfast'].includes(action.id)) {
          if (action.id === 'stamp') stamp = true
          const retry = await session(second, cmd)
          assert.deepEqual(retry.state, resumed)
          assert.deepEqual(retry.events, [])
          await assert.rejects(session(first, { ...cmd, requestId: randomUUID() }), { status: 409 })
        }
        current = resumed
      }
      assert.ok(stamp && (end === 'road' ? unload : answer))
      assert.deepEqual(current.legacy!.epilogues, s.legacy!.epilogues)
      assert.equal(current.legacy!.endings.filter((x) => x === end).length, 1)
    }
  }
)
