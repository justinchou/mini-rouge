import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { advance } from '../server/engine'
import { authenticate, db, session } from '../server/store'
import { ITEMS, objective, quests, skillsFor, visible, type GameState, type Role } from '../shared/game'
import {
  availableEndings,
  canRelay,
  ENDING_NAMES,
  REGIONS,
  type Core,
  type Ending,
  type Region,
  type Story
} from '../shared/journey'
import { landPoints } from '../shared/lands'
import { routes } from '../shared/lands/capital'
import { team, turn } from './grove-play'

function visit(s: GameState, suffix: string, ...keys: string[]) {
  const id = s.map + suffix
  assert.ok(visible(s, id), id + ' 不可达 ' + JSON.stringify(objective(s)))
  const { x, z } = landPoints(s.map).find((p) => p.id === id)!
  advance(s, { type: 'interact', id, position: { x, z } })
  let text = s.panel?.text || ''
  for (const key of keys) {
    if (key === 'close') advance(s, { type: 'close' })
    else {
      assert.ok(
        s.panel?.choices.some((c) => c.id === key),
        id + ' 缺 ' + key + ' ' + JSON.stringify(s.panel)
      )
      advance(s, { type: 'choose', id: key })
    }
    text += '\n' + (s.panel?.text || '')
  }
  if (s.panel && !s.panel.choices.length) advance(s, { type: 'next' })
  assert.equal(s.panel, null, id + ' · 未结束 ' + JSON.stringify(s.panel))
  if (s.map === 'capital' && !s.battle) {
    const goal = objective(s)
    assert.ok(
      goal.ids.length && goal.ids.every((point) => visible(s, point)),
      id + ' → ' + JSON.stringify(goal)
    )
  }
  return text
}
function tour(s: GameState, ...steps: string[]) {
  for (const step of steps) {
    const [point, ...moves] = step.split(' ')
    visit(s, point, ...moves)
  }
}
function win(s: GameState, ...rounds: string[]) {
  const id = s.battle!.id
  for (const round of rounds) turn(s, ...round.split(' '))
  assert.equal(s.panel?.kind, 'victory', id + ' ' + JSON.stringify(s.battle?.field))
  assert.ok(s.flags[id] && !s.battle)
  advance(s, { type: 'next' })
}

function district(s: GameState, r: Region) {
  visit(s, 'Fork', r)
  visit(s, r[0].toUpperCase() + r.slice(1))
  if (r === 'harbor') {
    tour(
      s,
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
    win(s, 'lamp loosen', 'mirror/east rail', 'ring/stern', 'ring/bow pawl', 'dock')
    tour(
      s,
      'Dock catch',
      'Bowl fit knock',
      s.journey!.regions.length ? 'Lens align day cross' : 'Lens align day',
      'Dock ship',
      'Soup shore',
      'Lens ship confirmShip',
      'Station ridge'
    )
  } else if (r === 'grove') {
    tour(s, 'Root tap two', 'Path one walk', 'Bark two one')
    assert.equal(visit(s, 'Cen', 'list').includes('钳子补好没有'), !!s.flags.capitalProjection)
    tour(
      s,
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
    win(s, 'haul/high', 'haul/high cog', 'haul/low brace/low', 'haul/low', 'haul/low brace/low', 'haul/low')
    tour(
      s,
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
  } else {
    tour(
      s,
      s.flags.capitalProjection ? 'Shuo call spoon' : 'Shuo spoon',
      'Wheel 轮',
      'Hoof 蹄',
      'Pin 针',
      'Pot 锅',
      'Light 灯',
      'Fruit 果',
      'Rope pull turn pair',
      'Hook hang read tap',
      'Herd cloth sack water side',
      'Track rub north',
      'Knee take',
      'Seam pick',
      'East pick stamp blow knife',
      'West pick stamp blow knife',
      'Middle pick stamp blow knife',
      'Sample check',
      'Map ash flat middle',
      'Door flag east saltKnee outline',
      'Poles stone wall long north beam',
      'Ditch roll1 roll2 roll3 out3 block1 block2',
      'Wind inside cover',
      'Door spoon join left',
      'Wind start'
    )
    win(
      s,
      'stake/north',
      'hammer/north stake/south shade',
      'hammer/south stake/west',
      'hammer/west shade',
      'lift beam'
    )
    tour(
      s,
      'Door enter',
      'Lan give two',
      'Liang chop',
      'Cases look0 look1 look2 wood',
      'Ji sit view left hat promise',
      'Curtain leave',
      'Door needle',
      'Needle east screen day se',
      'Well take',
      'Spring swap',
      'Water pour',
      'Dune swap',
      'Hook station confirmStation',
      'Station ridge'
    )
  }
  assert.equal(s.entry, 'ridgeFork')
}

function arrival(order: Region[] = ['harbor', 'grove'], role: Role = 'hero') {
  const s = team(role)
  s.journey!.visited.push('church')
  for (const r of order) {
    if (s.journey!.regions.length < 2) {
      assert.ok(!visible(s, 'ridgeCapital'))
      assert.throws(() => advance(s, { type: 'travel', map: 'capital' }))
    }
    district(s, r)
  }
  assert.deepEqual(s.journey!.regions, order)
  tour(s, 'Fork capital', 'Capital')
  assert.equal(s.map, 'capital')
  assert.equal(s.entry, '')
  return s
}

function unavailable(s: GameState, ...points: string[]) {
  for (const suffix of points)
    assert.throws(() => advance(s, { type: 'interact', id: 'capital' + suffix }), /没有东西/)
}
function well(s: GameState) {
  const [first, second, third] = s.journey!.regions
  unavailable(s, 'Fish', 'Door', 'Lock', 'Ladder', 'Wen', 'Echo', 'Book', 'Old', 'Desk')
  const text = visit(s, 'Well', 'map', second, first, 'close')
  assert.match(text, /封泥没松/)
  visit(s, 'Cart', 'ridge')
  advance(s, { type: 'travel', map: 'capital' })
  assert.ok(s.flags.capitalGrid && !s.flags.capitalSight)
  assert.match(visit(s, 'Well', second, 'col2', 'row2', 'col3', 'close'), /没经过/)
  assert.equal(s.puzzle.capitalColumn, 3)
  visit(s, 'Well', 'row3', 'peel', ...(third ? [third] : []))
  assert.equal(!!s.flags.capitalThird, !!third)
  assert.ok(s.flags.capitalWell)
  return text
}
function sleeve(s: GameState) {
  visit(s, 'Door', 'touch')
  assert.match(visit(s, 'Box', 'give', 'left', 'close'), /落回木托/)
  assert.ok(!s.items.capitalCuff)
  visit(s, 'Box', 'right', 'take', 'give')
  assert.equal(s.items.capitalCuff, 1)
  const a = s.party[0],
    before = a.def
  advance(s, { type: 'equip', id: 'capitalCuff', target: a.id })
  assert.equal(a.def, before + 2)
  assert.equal(ITEMS.capitalCuff.name, '交班袖盾')
  visit(s, 'Box')
  assert.ok(!s.items.capitalCuff)
}
function lock(s: GameState, trial = false) {
  tour(s, 'Canal wood', 'Mud lift', 'Fish right left', 'Gauge first third', 'Boatman corks')
  if (trial) visit(s, 'Holes', 'rightLow', 'leftHigh', 'leftHigh', 'leftLow')
  const gold = s.gold
  visit(s, 'Lock', 'near', 'start')
  turn(s, 'drain')
  assert.equal(
    skillsFor(s, 'hero').some((k) => k.id === 'borrow'),
    trial
  )
  if (trial) turn(s, 'borrow', 'drain')
  else turn(s, 'drain', 'upper', 'lower')
  turn(s, 'plug', 'drain')
  assert.equal(s.battle?.field?.progress, 3)
  win(s, 'tow')
  assert.equal(s.gold, gold + 30)
  unavailable(s, 'Lock', 'Old', 'Track')
  visit(s, 'Ladder', 'lower')
  const pair = s.journey!.regions.slice(0, 2)
  const clue = !pair.includes('harbor') ? 'Roll' : pair.includes('grove') ? 'Keeper' : 'Letter'
  assert.deepEqual(objective(s).ids, ['capital' + clue])
  unavailable(s, 'Wen')
  visit(s, clue)
}

function image(s: GameState) {
  tour(
    s,
    'Wen clip badge',
    'Wall take',
    'Foot cord foot',
    'Cord leaf cord',
    'Leaf leaf',
    'Catch throw hold wait'
  )
  assert.match(visit(s, 'Print', 'first', 'adults', 'late', 'changes'), /松子坑/)
  tour(s, 'Wall join after before', 'Season cloth moon star', 'Peaks rubbing east close')
  unavailable(s, 'Day')
  assert.match(visit(s, 'Peaks', 'west', 'both'), /上升气流/)
  assert.ok(s.flags.capitalProjection)
  tour(s, 'Day fall letters start close', 'Day voices fall', 'Shears plates bell sleeve jaw storm close')
  unavailable(s, 'Track')
  const clips = visit(s, 'Shears', 'sever', 'splice', 'wax')
  assert.match(clips, /剪断总线/)
  assert.equal(clips.includes('岑叔'), s.journey!.regions.includes('grove'))
  assert.match(visit(s, 'Track', 'weld', 'rust', 'cut', 'weld', 'give'), /照月/)
  assert.match(visit(s, 'Shears', 'splice', 'close'), /焊痕/)
  assert.match(visit(s, 'Peaks', 'east', 'west', 'both'), /左翼/)
  unavailable(s, 'Echo', 'Desk', 'Book')
  assert.equal(visible(s, 'capitalDrum'), Boolean(s.journey?.record))
}
function side(s: GameState) {
  const noel = s.party[0].id !== 'ranger'
  const text = visit(s, 'Pie', 'wrapper')
  assert.equal(text.includes('诺尔'), noel)
  tour(s, 'Print match tear post', 'Basket pick')
  assert.equal(visit(s, 'Pie', 'open').includes('诺尔'), noel)
  tour(s, 'Wen pot', 'Sun try', 'Shaft try', 'Window try trace close', 'Sun trace')
  assert.match(visit(s, 'Sun'), /多了一片叶子/)
  visit(s, 'Rope', 'fist', 'open', 'open', 'fist', 'two')
  assert.ok(s.flags.capitalGesture)
  for (const name of ['最快的馅饼', '借你一扇窗', '接班手势', '请最累的人先戴'])
    assert.ok(quests(s).find((q) => q.name === name)?.done)
}
function echo(s: GameState, practice = false) {
  visit(s, 'Trial', 'shut', 'blank', 'lower', practice ? 'upper' : 'close')
  const gold = s.gold
  visit(s, 'Echo', 'start')
  assert.equal(!!s.battle?.field?.seen, practice)
  if (!practice) turn(s, 'inspect')
  win(s, practice ? 'prop detach' : 'mold prop detach', 'lockAxis', 'crank', 'wait')
  assert.equal(s.gold, gold + 50)
  unavailable(s, 'Echo', 'Desk', 'Book')
  tour(s, 'Ferry insert test close', 'Relay insert test remove')
  assert.ok(!s.flags.capitalFerryModel)
  unavailable(s, 'Desk')
  visit(s, 'Ferry', 'insert', 'test', 'remove')
  assert.ok(!s.journey?.nodes.includes('capital'))
}
function beforeCore(order?: Region[], role?: Role) {
  const s = arrival(order, role)
  well(s)
  lock(s)
  image(s)
  echo(s)
  return s
}
function assign(s: GameState, core: Core) {
  advance(s, { type: 'interact', id: 'capitalDesk' })
  assert.ok(s.journey!.nodes.includes('capital') && !s.legacy?.nodes.capital?.panel)
  assert.throws(() => advance(s, { type: 'choose', id: 'confirmRelay' }))
  advance(s, { type: 'close' })
  assert.match(visit(s, 'Desk', 'relay', 'back', 'ferry', 'close'), /本次失去潮汐之门/)
  assert.equal(s.journey!.core, undefined)
  visit(s, 'Desk', core, core === 'ferry' ? 'confirmFerry' : 'confirmRelay')
  assert.equal(s.journey!.core, core)
  assert.ok(!s.legacy?.nodes.capital?.journey?.core)
  unavailable(s, 'Book')
  visit(s, 'Desk')
  if (core === 'ferry') {
    unavailable(s, 'High', 'Low')
    tour(s, 'Ferry load rack bow middle close', 'Pier ridge')
    advance(s, { type: 'travel', map: 'capital' })
    tour(s, 'Ferry board cast')
  } else {
    tour(s, 'High check', 'Low check', 'High up down', 'Pier ridge')
    advance(s, { type: 'travel', map: 'capital' })
    tour(s, 'Low round square', 'High up')
  }
  assert.ok(!s.journey!.nodes.includes('finale'))
  const text = visit(s, 'Book', 'safe', 'waiting', 'answer', 'pass', 'needle', 'hands')
  assert.match(text, /守夜人去交班台/)
  assert.match(text, core === 'ferry' ? /新路去大船渡口/ : /潮汐之门去新传讯台/)
  assert.equal(s.legacy?.nodes.finale?.journey?.core, core)
  assert.equal(s.legacy?.nodes.finale?.panel, null)
  assert.ok(s.flags.capitalHandover)
  return text
}
function send(s: GameState, ending: Ending) {
  const id = routes[ending]
  advance(s, { type: 'interact', id })
  assert.throws(() => advance(s, { type: 'choose', id: 'leave' }), /无效选项/)
  advance(s, { type: 'choose', id: 'preview' })
  assert.match(s.panel!.choices[0].label, new RegExp(ENDING_NAMES[ending] + '.*不能改道'))
  assert.equal(Boolean(s.legacy?.beforeFinale), false)
  advance(s, { type: 'choose', id: 'back' })
  advance(s, { type: 'close' })
  visit(s, id.slice(7), 'preview', 'close')
  assert.ok(!s.journey!.finale)
  visit(s, id.slice(7), 'preview', 'leave')
  assert.equal(s.map, 'summit')
  assert.equal(s.journey!.finale, ending)
  assert.equal(s.legacy?.beforeFinale?.map, 'capital')
  assert.equal(s.legacy?.beforeFinale?.panel, null)
  assert.ok(!s.legacy?.beforeFinale?.journey?.finale)
  assert.throws(() => advance(s, { type: 'travel', map: 'capital' }))
  assert.throws(() => advance(s, { type: 'interact', id: 'capitalBook' }))
  assert.ok(visible(s, 'summitRoll'))
}

test('三路坡实走六种先后，按交点查人证，双战真打，二次确认进入三条主要归途', () => {
  const probes = new Set<string>()
  const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']
  for (const first of REGIONS)
    for (const second of REGIONS) {
      if (first === second) continue
      const s = arrival([first, second], roles[probes.size % 4])
      assert.deepEqual([s.party[0].level, s.party[0].xp], [13, 31])
      probes.add(well(s))
      sleeve(s)
      lock(s, first === 'grove')
      image(s)
      side(s)
      echo(s, second === 'salt')
      assert.deepEqual([s.party[0].level, s.party[0].xp], [14, 146])
      unavailable(s, 'Old', 'Drum', 'Roof')
      for (const core of ['ferry', 'relay'] as const) {
        const copy = structuredClone(s)
        const chapter = assign(copy, core)
        const absent = { hero: '雷恩', ranger: '诺尔', mage: '莉娅', healer: '米娅' }[s.party[0].id]
        assert.ok(!chapter.includes(absent))
        const lost = core === 'ferry' ? 'Relay' : 'Ferry'
        assert.match(visit(copy, lost), /本次失去/)
        for (const ending of availableEndings(copy)) send(structuredClone(copy), ending)
      }
    }
  assert.equal(probes.size, 6)
})

test('先到三地与两次晚到，旧图不会改写来路或已铆死的机芯，林海可在回看时认出岑叔', () => {
  const full = beforeCore(['salt', 'harbor', 'grove'])
  assert.ok(full.flags.capitalThird)
  const start = beforeCore(['harbor', 'salt'])
  for (const after of [false, true]) {
    const s = structuredClone(start)
    if (after) assign(s, 'relay')
    else visit(s, 'Desk', 'relay', 'close')
    visit(s, 'Ladder', 'down')
    assert.equal(s.entry, 'capitalCart')
    visit(s, 'Cart', 'up')
    assert.equal(s.entry, 'capitalLadder')
    visit(s, 'Cart', 'ridge')
    district(s, 'grove')
    advance(s, { type: 'travel', map: 'capital' })
    assert.deepEqual(s.journey!.regions, ['harbor', 'salt', 'grove'])
    assert.match(visit(s, 'Well', 'grove'), /三把尺/)
    assert.match(visit(s, 'Shears', 'sever', 'close'), /岑叔/)
    assert.equal(s.journey!.core, after ? 'relay' : undefined)
    if (!after) assign(s, 'ferry')
    assert.match(visit(s, 'Book', 'close'), /青禾/)
    send(s, 'watch')
  }
})

test('分水兽撞船失败可原地重来，双轴代答失败撤退保留试验，装备能在战后补领', () => {
  const s = arrival()
  well(s)
  tour(
    s,
    'Gauge third',
    'Canal wood',
    'Mud lift',
    'Fish left',
    'Boatman corks',
    'Holes leftLow leftHigh',
    'Lock near start'
  )
  const before = s.gold
  for (let i = 0; i < 6; i++) turn(s)
  assert.ok(s.battle?.defeated)
  assert.equal(s.gold, before)
  advance(s, { type: 'retry' })
  win(s, 'drain', 'borrow drain', 'drain plug', 'tow')
  sleeve(s)
  tour(s, 'Ladder lower', 'Keeper', 'Bed rest')
  image(s)
  tour(s, 'Trial shut blank lower upper', 'Echo start')
  for (const moves of ['prop detach', 'lockAxis', 'crank', 'fake', 'crank', 'fake'])
    turn(s, ...moves.split(' '))
  assert.ok(s.battle?.defeated)
  advance(s, { type: 'retreat' })
  assert.ok(s.flags.capitalTested && !s.flags.capitalEcho)
  visit(s, 'Echo', 'start')
  win(s, 'prop detach', 'lockAxis', 'crank', 'wait')
  assert.equal(s.gold, before + 80)
})

// 账号已达成的结局及专属地图调查结果是王城入口条件，旧室、三地任务和接力全部走真实动作。
function record(s: GameState, story: Story) {
  unavailable(s, 'Old', 'Drum', 'Roof')
  assert.equal(s.journey!.story, story)
  Object.assign(s.journey!, { score: true, evidence: true })
  assert.ok(!canRelay(s, s.journey!.regions[0]))
  const steps = {
    watch: 'north nw zero one two',
    road: 'six nine down up outside inside round',
    tide: 'rod long rod short long wall'
  }
  const gold = s.gold,
    items = structuredClone(s.items)
  visit(s, 'Old', ...steps[story].split(' '))
  assert.ok(!s.journey!.record)
  visit(s, 'Drum', 'turn', 'lift', 'replay', 'close')
  advance(s, { type: 'travel', map: 'church' })
  advance(s, { type: 'travel', map: 'capital' })
  visit(s, 'Drum', 'extend', 'press', 'same', 'show', 'close')
  assert.ok(!s.journey!.record)
  visit(s, 'Drum', 'answer')
  assert.ok(s.journey!.record && canRelay(s, s.journey!.regions[0]))
  visit(s, 'Drum')
  assert.deepEqual(s.items, items)
  assert.equal(s.gold, gold)
}

function relay(s: GameState, r: Region) {
  const first = s.journey!.relays[0]
  advance(s, { type: 'travel', map: r })
  if (r === 'grove') {
    tour(s, 'Crown relay', 'Relay loose', 'Curtain screen raise', 'Relay bird grip unlink start')
    win(s, 'tail pad', 'loop deflect', 'reel pad', 'pass deflect')
    tour(
      s,
      first === 'salt'
        ? 'Relay gap4 tight send'
        : first === 'harbor'
          ? 'Relay gap2 tight send'
          : 'Relay gap3 low send'
    )
  } else if (r === 'harbor') {
    tour(
      s,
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
    tour(
      s,
      'Shuo borrow',
      'Relay north south se clip thread straight hold',
      'Peg remove',
      first === 'grove'
        ? 'Relay gap3 release'
        : first === 'harbor'
          ? 'Relay gap2 release'
          : 'Relay pull loose pull press send'
    )
  }
  assert.ok(!canRelay(s, r))
  advance(s, { type: 'travel', map: 'capital' })
}

test('机芯前后两节点重玩 · 三种证据、两种机芯、六种实地接力，旧标记清除，最后一棒保留', () => {
  const start = beforeCore(['harbor', 'grove', 'salt'])
  visit(start, 'Desk', 'close')
  const stories: Story[] = ['watch', 'road', 'tide']
  start.legacy!.endings = [...stories]
  let routes = 0
  for (const core of ['ferry', 'relay'] as const)
    for (const story of stories) {
      const s = structuredClone(start)
      advance(s, { type: 'replay', node: 'capital', story, role: 'healer', name: '清水' })
      assert.ok(!s.journey!.core && !s.flags.capitalHandover)
      assert.equal(s.party[0].name, '清水')
      if (story === 'road') {
        assign(s, core)
        advance(s, { type: 'replay', node: 'finale', story })
        record(s, story)
      } else {
        record(s, story)
        assign(s, core)
      }
      for (const first of REGIONS)
        for (const second of REGIONS) {
          if (first === second) continue
          const run = structuredClone(s)
          relay(run, first)
          unavailable(run, 'Roof')
          relay(run, second)
          assert.deepEqual(run.journey!.relays, [first, second])
          assert.deepEqual(availableEndings(run), ['watch', core === 'ferry' ? 'road' : 'tide', 'chorus'])
          assert.match(visit(run, 'Book', 'close'), /万家应答去旧室露台/)
          const preview = visit(run, 'Roof', 'close')
          const leaders = { harbor: '阿澜', grove: '青禾', salt: '朔' }
          assert.ok(
            preview.indexOf(leaders[first]) >= 0 &&
              preview.indexOf(leaders[first]) < preview.indexOf(leaders[second])
          )
          assert.match(preview, { harbor: /空第二格/, grove: /空第三格/, salt: /空第四格/ }[first])
          assert.match(preview, { harbor: /倒影/, grove: /低索/, salt: /针痕/ }[second])
          send(run, 'chorus')
          assert.ok(!run.flags.chorusAnswered && !run.journey!.ending)
          routes++
        }
      advance(s, { type: 'replay', node: 'finale', story: 'tide', role: 'ranger', name: '松子' })
      assert.equal(s.journey!.core, core)
      assert.ok(!s.journey!.record && !s.journey!.evidence && !s.journey!.score)
      assert.ok(!Object.keys(s.flags).some((k) => k.startsWith('chorus')))
      unavailable(s, 'Old', 'Drum', 'Roof')
      assert.ok(s.flags.capitalProjection && s.flags.capitalHandover)
      send(s, 'watch')
    }
  assert.equal(routes, 36)
})

test('旧鼓允许先于双轴，只有两地与渡船也能从潮汐之门的调查进入露台', () => {
  const s = arrival(['grove', 'salt'])
  s.legacy!.endings = ['tide']
  s.journey!.story = 'tide'
  well(s)
  lock(s)
  record(s, 'tide')
  image(s)
  echo(s)
  relay(s, 'salt')
  relay(s, 'grove')
  unavailable(s, 'Roof')
  assert.match(visit(s, 'Desk', 'ferry', 'back', 'relay', 'close'), /两边均可选万家应答/)
  assign(s, 'ferry')
  const copy = structuredClone(s)
  advance(copy, { type: 'replay', node: 'finale', story: 'tide' })
  assert.deepEqual(copy.journey!.relays, [])
  assert.ok(!Object.keys(copy.flags).some((k) => /^(relay|chorus)/.test(k)))
  assert.equal(copy.journey!.core, 'ferry')
  unavailable(copy, 'Old', 'Drum', 'Roof')
  record(copy, 'tide')
  relay(copy, 'grove')
  relay(copy, 'salt')
  assert.ok(!visit(copy, 'Book', 'close').includes('阿澜'))
  send(copy, 'chorus')
  send(s, 'chorus')
})

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
test('换端确认机芯 · 拒绝越过预览和过时改装，同一次确认只铆死一枚', { skip: !isolated }, async (t) => {
  const s = beforeCore()
  advance(s, { type: 'interact', id: 'capitalDesk' })
  const username = 'capital_' + randomUUID().slice(0, 10),
    password = randomUUID()
  const first = await authenticate(username, password, true)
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
  const request = (id: string, version: number) => ({
    username,
    version,
    requestId: randomUUID(),
    action: { type: 'choose', id } as const
  })
  await assert.rejects(session(first, request('confirmFerry', s.version)), /无效选项/)
  const preview = await session(first, request('ferry', s.version))
  assert.deepEqual(await session(other), preview)
  assert.equal(preview.state.journey?.core, undefined)
  await assert.rejects(session(other, request('confirmRelay', preview.state.version)), /无效选项/)
  const cmd = request('confirmFerry', preview.state.version)
  const [left, right] = await Promise.all([session(first, cmd), session(other, cmd)])
  assert.deepEqual(left, right)
  assert.equal(right.state.version, preview.state.version + 1)
  assert.equal(right.state.journey?.core, 'ferry')
  assert.equal(right.state.legacy?.nodes.capital?.journey?.core, undefined)
  await assert.rejects(session(first, request('back', preview.state.version)), /另一台设备/)
  assert.deepEqual(await session(first), left)
})
