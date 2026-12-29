import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import { actor } from '../server/party'
import type { Action, BattleEvent, GameState, MapId } from '../shared/game'
import { MAPS } from '../shared/game'
import { FIGHTS } from '../shared/balance'
import { defenses } from '../shared/combat'
import { REGIONS, type Region } from '../shared/journey'
import { homes } from '../shared/lands/salt'
import { posts } from '../shared/lands/summit'
import { ROOM_IDS, roomMap } from '../shared/rooms'
import { distanceGain, environment } from '../src/audio/ambience'
import { bodies, gestures, perform } from '../src/audio/combat'
import { interaction } from '../src/audio/interaction'
import type { Play } from '../src/audio/mix'
import { steps } from '../src/audio/steps'
import { tasks } from '../src/motion/tasks'
import { scoreFor } from '../src/score'

function record(fn: (play: Play) => void) {
  const sounds: Parameters<Play>[] = []
  fn((...event) => sounds.push(event))
  return sounds
}
function act(s: GameState, a: Action) {
  const old = structuredClone(s)
  advance(s, a)
  return record((play) => interaction(play, old, s, a))
}
function choose(s: GameState, id: string) {
  return act(s, { type: 'choose', id })
}
function open(s: GameState, id: string) {
  return act(s, { type: 'interact', id })
}

test('森林吊桥只在箭离弦的剧情翻页放一次。关闭再读和通行旗标均不重复', () => {
  const s = initialState()
  s.map = 'forest'
  s.flags.boar = true
  assert.deepEqual(open(s, 'bridge'), [])
  const cues = act(s, { type: 'next' })
  assert.ok(cues.find(([m, , , t]) => m === 'iron' && t === 0.3))
  assert.ok(cues.find(([m, , , t]) => m === 'wood' && t === 1.02))
  while (s.panel) assert.deepEqual(act(s, { type: 'next' }), [])
  assert.ok(s.flags.bridge)
  assert.deepEqual(open(s, 'bridge'), [])
  const choices = structuredClone(s)
  choices.map = 'ridge'
  choices.panel!.point = 'ridgeEscort'
  const done = structuredClone(choices)
  done.flags.ridgeBridge = true
  const ridge = record((play) => interaction(play, choices, done, { type: 'choose', id: 'lower' }))
  assert.ok(ridge.find(([m, , , t]) => m === 'stone' && t === 0.77))
  assert.equal(ridge.filter(([m]) => m === 'bell').length, 3)
})

test('实际水车和闸门指令区分卡死、进水、退水、手推、卸下与对话收尾', () => {
  const s = initialState()
  s.map = 'mill'
  s.flags.metMage = s.flags.rat = true
  open(s, 'sluice')
  const stuck = choose(s, '1')
  assert.ok(!stuck.find(([m]) => m === 'splash'))
  const upper = choose(s, '0')
  choose(s, '0')
  const lower = choose(s, '1')
  assert.ok(s.flags.sluice)
  assert.notDeepEqual(lower, upper)
  act(s, { type: 'next' })
  open(s, 'wheel')
  const forward = choose(s, '0')
  const remove = choose(s, '0')
  assert.ok(remove.some(([m]) => m === 'spark') && !forward.some(([m]) => m === 'spark'))
  while (s.panel) assert.ok(!act(s, { type: 'next' }).find(([m]) => m === 'spark'))
  assert.ok(s.flags.wheel)
})

test('八间屋推开与合上、采集、开箱按原始动作区分，已开箱不再响', () => {
  const s = initialState()
  const signatures = new Set<string>()
  for (const room of ROOM_IDS) {
    s.map = roomMap(room)
    signatures.add(JSON.stringify(open(s, room + 'Door')))
    signatures.add(JSON.stringify(open(s, room + 'Exit')))
  }
  for (const [map, id] of [
    ['forest', 'mushroom'],
    ['mill', 'flour'],
    ['village', 'vChest']
  ] as const) {
    s.map = map
    signatures.add(JSON.stringify(open(s, id)))
    act(s, { type: 'next' })
  }
  assert.equal(signatures.size, 19)
  assert.deepEqual(open(s, 'vChest'), [])
})

test('十四地图沿用现有谱，磨坊轮缘音量单调衰减并区分停转与修复', () => {
  for (const map of Object.keys(MAPS) as MapId[]) assert.ok(scoreFor(map, 'extra').melody)
  const s = initialState()
  s.map = 'mill'
  function measure(d: number) {
    let value = 0
    const pos = { x: -4.66, z: -6.04 + d }
    environment(s, pos, (id, _, x, z, r, gain) => {
      if (id === 'wheel') value = gain * distanceGain(Math.hypot(pos.x - x, pos.z - z), r)
    })
    return value
  }
  const near = measure(0)
  assert.ok(near > measure(3) && measure(3) > measure(7) && measure(7) > measure(11))
  assert.equal(measure(12), 0)
  assert.equal(measure(25), 0)
  s.flags.sluice = true
  const slow = measure(0)
  s.puzzle.wheel = 0
  const still = measure(0)
  s.flags.mage = true
  assert.ok(near > measure(0) && measure(0) > slow && slow > still)
})

test('九种地面鞋跟与鞋底材质，六个动作的声点形状可辨', () => {
  const take = (surface: string, kind: Parameters<typeof steps>[1]['kind']) =>
    record((play) => steps(play, { x: 0, z: 0, surface, kind, foot: 'L', variant: 'hero' }))
  const surfaces = ['wood', 'metal', 'stone', 'snow', 'salt', 'sand', 'water', 'dirt', 'grass']
  const materials = surfaces.map((id) =>
    take(id, 'walk')
      .map(([m]) => m)
      .join()
  )
  assert.equal(new Set(materials).size, surfaces.length)
  const actions = ['idle', 'walk', 'run', 'jump', 'air', 'land'] as const
  assert.equal(
    new Set(actions.map((k) => JSON.stringify(take('wood', k).map(([m, g, , t]) => [m, g, t])))).size,
    6
  )
})

test('场地技、环境威胁、原作招式和全敌种均有音色，三段可独立播放', () => {
  assert.equal(new Set(Object.values(bodies).map((x) => x.join())).size, Object.keys(bodies).length)
  for (const fight of Object.values(FIGHTS)) for (const [kind] of fight.pack) assert.ok(bodies[kind])
  const required = [
    ...Object.keys(tasks).filter((k) => !['prism', 'anchor'].includes(k)),
    ...Object.values(defenses).flatMap(([a, , b]) => [a, b]),
    'towArrow',
    'slash',
    'arrow',
    'lightning',
    'glow',
    'prayer',
    'shoot',
    'spark',
    'untie',
    'charge',
    'hit',
    'guard',
    'cover',
    'herb',
    'tea'
  ]
  const s = initialState()
  for (const skill of required) assert.ok(gestures[skill], skill)
  for (const skill of Object.keys(gestures)) {
    const e: BattleEvent = { actor: 'hero', target: 'hero', kind: 'guard', skill, text: '', hp: 0, mp: 0 }
    const phases = (['windup', 'release', 'impact'] as const).map((phase) =>
      record((p) => perform(p, e, phase, s))
    )
    assert.ok(
      phases.every((calls) => calls.length > 0 && calls.every(([, g, r]) => g > 0 && (r ?? 1) > 0)),
      skill
    )
    assert.equal(new Set(phases.map((x) => JSON.stringify(x))).size, 3, skill)
  }
})

test('受击分轻、重、格挡、倒下和苏醒，合击保留一名搭档的动作', () => {
  const s = initialState()
  const e: BattleEvent = {
    actor: 'enemy',
    target: 'hero',
    skill: 'hit',
    text: '',
    kind: 'attack',
    hp: -1,
    mp: 0
  }
  const examples = [
    e,
    { ...e, hp: -s.party[0].maxHp * 0.3 },
    { ...e, guarded: true },
    { ...e, fell: true },
    { ...e, revived: true }
  ]
  const shapes = examples.map((ev) => record((play) => perform(play, ev, 'impact', s)).map(([m]) => m))
  assert.equal(new Set(shapes.map((x) => x.join())).size, 5)
  const partner = record((play) => perform(play, { ...e, partner: 'ranger', skill: 'steady' }, 'windup', s))
  assert.equal(partner.filter(([m]) => m === 'twang').length, 1)
})

function chapter(point: string, id: string, state: Partial<GameState> = {}) {
  const old = initialState()
  old.panel = { point, title: '', text: '', choices: [], canClose: true, kind: 'puzzle', step: 0 }
  const s = { ...old, ...state }
  return record((play) => interaction(play, old, s, { type: 'choose', id }))
}

test('北岭发送空二与空三，对岸空四可重放，补四与约信号留出正确空格', () => {
  const times = (key: string) =>
    chapter('ridgeBell', key)
      .filter(([m]) => m === 'bell')
      .map(([, , , delay]) => Math.round(delay! * 1000))
  assert.deepEqual(times('test2'), [36, 544, 798])
  assert.deepEqual(times('test3'), [36, 290, 798])
  assert.deepEqual(times('replay'), [36, 290, 544])
  assert.deepEqual(times('beat4'), [36, 290, 544, 798])
  assert.deepEqual(times('signal'), [290, 544, 798])
})

function party(map: MapId) {
  const s = initialState()
  s.party.push(actor('ranger'), actor('mage'), actor('healer'))
  s.map = map
  s.flags.ridgeOpen = true
  s.journey = { visited: [map], nodes: [], regions: [], choices: {}, relays: [] }
  return s
}

const materials = (cues: Parameters<Play>[]) => cues.map(([name]) => name)

function investigation(map: MapId) {
  const s = party(map)
  s.legacy = { endings: ['tide'], nodes: {}, keepsakes: [], epilogues: {} }
  s.journey = {
    ...s.journey!,
    regions: ['grove', 'salt'],
    choices: { grove: 'post', salt: 'station' },
    story: 'tide',
    score: true,
    evidence: true
  }
  return s
}

test('白盐原六家在挂牌时回响，错牌滑回，最后一家绷紧全绳，回访不重挂', () => {
  const s = party('salt')
  s.flags.saltSpoon = true
  const signs = ['锅', '蹄', '针', '灯', '果', '轮']
  const sounds = ['iron', 'boot', 'pin', 'glass', 'leaves', 'wood']
  for (const i of [5, 2, 1, 3, 0, 4]) {
    const id = homes[i]
    assert.deepEqual(open(s, id), [])
    if (i === 5) {
      assert.deepEqual(materials(choose(s, '锅')), ['cord', 'cord', 'cloth'])
      assert.ok(!s.flags[id])
    }
    const cues = materials(choose(s, signs[i]))
    assert.ok(s.flags[id])
    assert.deepEqual(cues.slice(0, 3), ['cord', 'wood', sounds[i]])
    assert.equal(cues.includes('twang'), i === 4)
    assert.deepEqual(act(s, { type: 'next' }), [])
    assert.deepEqual(open(s, id), [])
    act(s, { type: 'next' })
  }
  open(s, 'saltRope')
  assert.deepEqual(materials(choose(s, 'pull')), ['cord', 'twang'])
  assert.deepEqual(materials(choose(s, 'turn')), ['paper'])
  assert.deepEqual(materials(choose(s, 'two')), ['cord'])
  act(s, { type: 'close' })
  assert.deepEqual(materials(open(s, 'saltShoes')), ['grit'])
  assert.deepEqual(materials(choose(s, 'heel')), ['grit', 'pin'])
  assert.deepEqual(materials(choose(s, 'front')), ['boot', 'grit'])
  assert.deepEqual(materials(choose(s, 'back')), ['boot', 'grit', 'leaves'])
  act(s, { type: 'next' })
  assert.deepEqual(open(s, 'saltShoes'), [])
})

test('外堤两条船同时补上所选暗格，异地首棒不能覆盖船灯', () => {
  const s = party('harbor')
  s.flags.harborManifest = true
  s.journey!.relays = ['grove']
  open(s, 'harborDike')
  choose(s, 'left')
  choose(s, 'right')
  assert.deepEqual(materials(choose(s, 'slant')), ['wood', 'pin', 'pin', 'wood', 'wood'])
  choose(s, 'again')
  assert.deepEqual(materials(choose(s, 'gap4')), ['wood', 'wood', 'wood', 'pin', 'pin'])
})

test('旧室对齐读头、定零、装入九号槽、按舌与转鼓保留各自的物件声', () => {
  const marks = ['nw', 'zero', 'nine', 'inside', 'round'].map((k) => materials(chapter('capitalOld', k)))
  assert.deepEqual(marks[0], ['paper', 'pin'])
  assert.ok(marks[1].includes('drum'))
  assert.deepEqual(marks[2], ['scrape', 'iron'])
  assert.deepEqual(marks[3], ['hinge', 'pin'])
  assert.ok(marks[4].includes('cog') && marks[4].includes('drum'))
})

test('王城抬轮后盖印消失，多转两格与再演示都能听见完整呼吸', () => {
  const s = investigation('capital')
  s.flags.capitalLadder = true
  open(s, 'capitalOld')
  assert.deepEqual(materials(choose(s, 'rod')), ['pin', 'drum', 'twang', 'sigh'])
  assert.deepEqual(materials(choose(s, 'long')), ['pin', 'drum', 'twang'])
  assert.deepEqual(materials(choose(s, 'short')), ['pin', 'twang', 'sigh'])
  assert.deepEqual(materials(choose(s, 'rod')), ['pin', 'twang', 'sigh'])
  assert.deepEqual(materials(choose(s, 'wall')), ['pin', 'sigh'])
  act(s, { type: 'next' })
  open(s, 'capitalDrum')
  const masked = materials(choose(s, 'turn'))
  assert.ok(masked.includes('drum') && !masked.includes('risingBreath'))
  choose(s, 'lift')
  const replay = materials(choose(s, 'replay'))
  assert.ok(!replay.includes('drum') && !replay.includes('risingBreath'))
  const unmasked = choose(s, 'extend')
  assert.ok(materials(unmasked).includes('risingBreath'))
  const breaths = unmasked.filter(([m]) => m === 'sigh')
  assert.equal(breaths.length, 2)
  assert.ok(breaths[0][1] > breaths[1][1] && breaths[0][3]! < breaths[1][3]!)
  choose(s, 'press')
  assert.deepEqual(materials(choose(s, 'same')), ['scrape'])
  assert.deepEqual(choose(s, 'show'), unmasked)
  assert.deepEqual(materials(choose(s, 'answer')), ['weight', 'weight'])
})

test('盐原接林海来信，点错不补拍，放手送出时仅第三格补入铜针', () => {
  const s = investigation('salt')
  s.journey!.record = true
  s.journey!.relays = ['grove']
  s.puzzle.relaySaltCloth = 3
  for (const step of ['Start', 'Clip', 'Thread', 'Line', 'Echo', 'Hook']) s.flags['relaySalt' + step] = true
  open(s, 'saltRelay')
  for (const k of ['gap1', 'gap2', 'gap4']) assert.deepEqual(materials(choose(s, k)), ['scrape'])
  const letter = choose(s, 'gap3')
  assert.deepEqual(
    letter.map(([, , , t]) => t),
    [0, 0.27, 0.81]
  )
  assert.deepEqual(materials(choose(s, 'release')), ['bell', 'bell', 'pin', 'bell'])
  act(s, { type: 'next' })
  assert.deepEqual(open(s, 'saltRelay'), [])
})

function terrace(a: Region, b: Region) {
  const s = party('summit')
  s.journey = {
    ...s.journey!,
    regions: [a, b],
    relays: [a, b],
    choices: { harbor: 'shore', grove: 'post', salt: 'station' },
    story: 'watch',
    core: 'ferry',
    finale: 'chorus'
  }
  for (const id of ['summitRoll', 'summitJoint', ...posts[a], ...posts[b]]) s.flags[id] = true
  return s
}

test('旧室露台按重听前的步骤选声，六种来信组合都保留首棒空格和第二棒的原物件', () => {
  const drum = chapter('capitalDrum', 'extend')
  const reply = { harbor: 'wood', grove: 'bell', salt: 'pin' }
  for (const a of REGIONS) {
    for (const b of REGIONS) {
      if (a === b) continue
      const s = terrace(a, b)
      const slot = REGIONS.indexOf(a) + 2
      assert.deepEqual(open(s, 'summitRecords'), [])
      assert.deepEqual(choose(s, 'replay'), drum)
      const first = choose(s, 'play')
      assert.deepEqual(
        first.map(([, , , t]) => t),
        [1, 2, 3, 4].filter((i) => i !== slot).map((i) => 0.27 * (i - 1))
      )
      assert.deepEqual(materials(choose(s, 'gap1')), ['scrape'])
      assert.deepEqual(choose(s, 'replay'), first)
      choose(s, 'play')
      assert.deepEqual(choose(s, 'gap' + slot), first)
      assert.deepEqual(choose(s, 'replay'), first)
      assert.deepEqual(choose(s, 'replay'), drum)
      choose(s, 'play')
      choose(s, 'gap' + slot)
      assert.deepEqual(materials(choose(s, a)), ['scrape'])
      const joined = choose(s, b)
      assert.ok(s.flags.chorusRecords)
      assert.deepEqual(
        joined.filter(([, , , , pan]) => pan! < 0),
        first
      )
      assert.equal(joined[slot - 1][0], reply[b])
      assert.equal(joined[slot - 1][3], (slot - 1) * 0.27)
      assert.ok(joined[slot - 1][4]! > 0)
      assert.deepEqual(act(s, { type: 'next' }), [])
    }
  }
})

test('检修桌试装不抢铆死声，借帐布、查看三处活板各有触感，预览保持安静', () => {
  assert.deepEqual(materials(chapter('capitalDesk', 'ferry')), ['cog', 'wood'])
  assert.deepEqual(materials(chapter('capitalDesk', 'relay')), ['cog', 'pin'])
  assert.deepEqual(materials(chapter('saltCart', 'borrow')), ['cloth', 'wood'])
  assert.deepEqual(materials(chapter('saltShuo', 'borrow')), ['cloth'])
  assert.deepEqual(materials(chapter('seabedSea', 'look')), ['hinge'])
  assert.deepEqual(materials(chapter('seabedGate', 'look')), ['iron'])
  assert.deepEqual(materials(chapter('seabedValve', 'look')), ['pin'])
  assert.deepEqual(chapter('capitalBook', 'preview'), [])
})

test('三地、王城和终章接触点独立，盖信与试盖日历分开，万家等候后才有应答', () => {
  const actions = [
    ['harborBowl', 'knock'],
    ['harborCage', 'up'],
    ['groveHigh', 'brick'],
    ['groveLow', 'brick'],
    ['groveCrown', 'ring'],
    ['groveCart', 'ring'],
    ['saltCases', 'look0'],
    ['saltCases', 'look1'],
    ['saltCases', 'look2'],
    ['capitalPeaks', 'east'],
    ['capitalPeaks', 'west'],
    ['capitalDesk', 'confirmFerry'],
    ['capitalDesk', 'confirmRelay'],
    ['summitCalendar', 'stamp'],
    ['summitDoor', 'stamp'],
    ['summitPalm', 'palm'],
    ['summitAnswer', 'send'],
    ['summitAnswer', 'wait']
  ]
  const cues = actions.map(([id, key]) => chapter(id, key))
  assert.ok(cues.every((c) => c.length && c.every(([, , r]) => (r ?? 1) > 0)))
  assert.equal(new Set(cues.map((c) => JSON.stringify(c))).size, cues.length)
  assert.equal(cues[0].filter(([m]) => m === 'stone').length, 3)
  assert.ok(cues[14].find(([m, , , t]) => m === 'drum' && t === 0.41))
  assert.ok(cues[15].find(([m, , , t]) => m === 'pin' && t === 1.15))
  assert.ok(!cues[16].some(([m]) => m === 'answer'))
  assert.equal(cues[17].filter(([m]) => m === 'answer').length, 2)
})

test('专属哨所、驿道与海底机关保留不同回放和接触顺序', () => {
  const west = chapter('outpostWest', 'again')
  const east = chapter('outpostEast', 'again')
  const north = chapter('outpostNorth', 'again')
  assert.equal(west.filter(([m]) => m === 'call').length, 2)
  assert.ok(!east.some(([m]) => m === 'call'))
  assert.notDeepEqual(north, east)
  const impacts = chapter('postroadBridge', 'lay').map(([, , , t]) => t ?? 0)
  assert.deepEqual(impacts, [0, 0.369, 0.461, 0.524])
  const playback = chapter('seabedTracks', 'play', {
    flags: { seabedMuteA: true, seabedMuteC: true },
    puzzle: { seabedReplay: 2 }
  })
  assert.deepEqual(
    playback.map(([m]) => m),
    ['paper', 'answer', 'answer', 'answer']
  )
  const valve = chapter('seabedValve', 'flush', { puzzle: { seabedStep: 5 } })
  assert.ok(valve.some(([m, , , t]) => m === 'iron' && t === 0.314))
})
