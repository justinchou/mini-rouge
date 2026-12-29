import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialState } from '../server/engine'
import type { Action, BattleEvent, GameState, MapId } from '../shared/game'
import { MAPS } from '../shared/game'
import { FIGHTS } from '../shared/balance'
import { defenses } from '../shared/combat'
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
