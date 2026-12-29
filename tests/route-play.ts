import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { advance, initialAccount } from '../server/engine'
import { POINTS, skillsFor, type Action, type GameState, type Role } from '../shared/game'
import {
  REGIONS,
  STORY_MAP,
  availableEndings,
  canRelay,
  type Region,
  type Core,
  type Ending
} from '../shared/journey'
import { routes } from '../shared/lands/capital'
import { guides } from '../shared/lands/summit'
import { ridgeReply } from '../shared/lands/ridge'

// 89f1ca6 的 initialState 经 elder → lamp → gate → forestExit → net → tracks → wolf → boar → bridge
// → toChurch，沿该版 tests/engine.test.ts 的 interact、fight 原样采集。新账号不能走这条旧入口。
export function churchSave(): GameState {
  return JSON.parse(readFileSync(new URL('./fixtures/church-89f1ca6.json', import.meta.url), 'utf8'))
}

export const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']
export const orders = REGIONS.flatMap((a) => REGIONS.filter((b) => b !== a).map((b) => [a, b] as const))

function totals() {
  return {
    actions: 0,
    interactions: 0,
    rounds: 0,
    moves: 0,
    pages: 0,
    choices: 0,
    chars: 0,
    optionChars: 0,
    gold: 0,
    herb: 0,
    tea: 0,
    level: 0,
    xp: 0
  }
}

// 一份动作表同时供服务端、HTTP 逐条重放及独立验收读取。只在真实指令结束后分叉。
export class Route {
  chapter = '首章'
  actions: Action[] = []
  steps: { chapter: string; map: string; point: string; label: string; round?: number }[] = []
  stats: Record<string, ReturnType<typeof totals>> = {}
  private seen = new Set<string>()
  constructor(public state: GameState = initialAccount()) {}
  fork() {
    return Object.assign(new Route(), structuredClone(this))
  }
  private count(text: string) {
    let count = 0
    for (const line of text.split(/[。！？…\n]/u)) {
      const plain = line.replace(/[^\p{L}\p{N}]/gu, '')
      const key = plain.replace(/\d+/g, '#')
      if (!key || this.seen.has(key)) continue
      this.seen.add(key)
      count += Array.from(plain).length
    }
    return count
  }
  act(action: Action) {
    const s = this.state
    const { chapter } = this
    const point = action.type === 'interact' ? action.id : (s.panel?.point ?? s.battle?.id ?? s.entry)
    const label =
      action.type === 'choose'
        ? s.panel?.choices.find((c) => c.id === action.id)?.label
        : action.type === 'interact'
          ? POINTS[action.id]?.name
          : action.type
    const step = { chapter, map: s.map, point, label: label ?? '', round: s.battle?.round }
    const previous = s.journey?.ending
    try {
      advance(s, action)
    } catch (error) {
      throw new Error(
        String(error) +
          ' 第' +
          (this.actions.length + 1) +
          '步 ' +
          JSON.stringify({ step, action, panel: s.panel }),
        { cause: error }
      )
    }
    this.steps.push(step)
    this.actions.push(action)
    const t = (this.stats[chapter] ??= totals())
    t.actions++
    if (action.type === 'interact') t.interactions++
    if (action.type === 'turn') {
      t.rounds++
      t.moves += action.moves.length
    }
    const p = s.panel
    if (p && p.kind !== 'victory') {
      const chars = this.count(p.text)
      if (chars) t.pages++
      t.chars += chars
      if (p.choices.length) {
        const key = JSON.stringify([p.point, p.text, p.choices])
        if (!this.seen.has(key)) t.choices++
        this.seen.add(key)
        for (const option of p.choices) t.optionChars += this.count(option.label)
      }
    }
    if (s.journey?.ending && !previous) {
      for (const page of s.legacy!.epilogues[s.journey.ending]!) {
        const chars = this.count(page)
        if (chars) t.pages++
        t.chars += chars
      }
    }
    Object.assign(t, {
      gold: s.gold,
      herb: s.items.herb ?? 0,
      tea: s.items.tea ?? 0,
      level: s.party[0].level,
      xp: s.party[0].xp
    })
  }
  // 每行以地标开头，之后是选项 id 或 close。普通说明页全部翻完，禁止忽略未解决的选项。
  visit(...lines: string[]) {
    for (const line of lines) {
      const [name, ...keys] = line.split(' ')
      const id = Object.hasOwn(POINTS, name) ? name : this.state.map + name
      this.act({ type: 'interact', id })
      for (const key of keys) {
        this.act(key === 'next' || key === 'close' ? { type: key } : { type: 'choose', id: key })
      }
      while (this.state.panel && !this.state.panel.choices.length) this.act({ type: 'next' })
      assert.ok(!this.state.panel, line + ' ' + JSON.stringify(this.state.panel))
    }
  }
  // 目标战按战士、游侠、法师、牧师指定技能。其余队员逐一防御。
  round(commands = '') {
    const orders = commands.split(' ')
    const moves = roles.map((actor, i) => {
      const [skill, target] = (orders[i] || 'guard').split('/')
      const k = skillsFor(this.state, actor).find((k) => k.id === skill && !k.disabled)
      assert.ok(k, this.state.battle?.id + ' ' + actor + ' ' + skill)
      return { actor, skill, target: target ?? k.targets[0].id }
    })
    this.act({ type: 'turn', moves })
  }
  win(...rounds: string[]) {
    const id = this.state.battle!.id
    for (const row of rounds) this.round(row)
    assert.equal(this.state.panel?.kind, 'victory', id + ' ' + JSON.stringify(this.state.battle?.field))
    assert.ok(this.state.flags[id])
    this.act({ type: 'next' })
  }
}

function first(r: Route, ...ids: string[]) {
  const s = r.state
  const answers: Record<string, string> = {
    seal: '201',
    net: '201',
    sluice: '001',
    wheel: '00',
    organ: '0110',
    star: '120',
    echo: '00111'
  }
  for (const id of ids) {
    r.act({ type: 'interact', id })
    let i = 0
    const start = r.actions.length
    while (s.panel || s.battle) {
      assert.ok(r.actions.length - start < 60, id)
      if (s.panel) {
        const p = s.panel
        if (!p.choices.length) r.act({ type: 'next' })
        else r.act({ type: 'choose', id: p.kind === 'puzzle' ? answers[p.point][i++] : p.choices[0].id })
      } else {
        assert.ok(!s.battle?.defeated, id)
        const injured = s.party.find((a) => a.hp <= a.maxHp / 2)
        const moves = s.party
          .filter((a) => a.hp)
          .map(({ id: actor }) => {
            const skills = skillsFor(s, actor).filter((k) => !k.disabled)
            if (injured && skills.some((k) => k.id === 'prayer'))
              return { actor, skill: 'prayer', target: injured.id }
            const k =
              skills.find((k) => ['slash', 'arrow', 'lightning', 'glow', 'shoot', 'spark'].includes(k.id)) ??
              skills[0]
            return { actor, skill: k.id, target: k.targets[0].id }
          })
        r.act({ type: 'turn', moves })
      }
    }
  }
}

export function chapterOne(r: Route, role: Role = 'hero') {
  r.chapter = '首章'
  const s = r.state
  const mill = () => first(r, 'toMill', 'mage', 'rat', 'sluice', 'wheel', 'armor', 'mage', 'millBack')
  const church = () =>
    first(r, 'toChurch', 'healer', 'ghost', 'hymn', 'organ', 'guard', 'healer', 'churchBack')
  if (s.map === 'church') {
    r.act({ type: 'renameLater' })
    first(r, 'churchBack')
    church()
    assert.equal(s.party[2].id, role === 'healer' ? 'hero' : 'healer')
    mill()
  } else {
    if (s.flags.creating) r.act({ type: 'create', role, name: '雨禾' })
    assert.equal(s.party[0].id, role)
    first(r, 'elder', 'lamp', 'gate', 'forestExit', 'net')
    if (s.journey?.keepsake === 'whistle') r.visit('stump readMark')
    first(r, 'tracks', 'wolf', 'boar', 'bridge')
    mill()
    church()
  }
  assert.deepEqual(new Set(s.party.map((a) => a.id)), new Set(roles))
  first(r, 'toTower', 'watcher', 'altar', 'echo', 'sentinel', 'dragon')
  assert.ok(s.completed && s.flags.dragon && !s.journey?.ending)
}

export function ridge(r: Route, paw = false, reply: 1 | 2 | 3 = 2) {
  r.chapter = '北岭'
  r.act({ type: 'continue' })
  r.visit('ridgeBreakfast next sack wheat')
  if (paw) r.visit('ridgeBreakfast paw')
  r.visit(
    'ridgeGate',
    'Courier letter',
    'Pass',
    'Pine chalk',
    'Pass',
    'Sign',
    'Ladder',
    'Birds feet bag',
    'Loft beam',
    'Desk book',
    'Drum stop',
    'Photo pier',
    'Bell test2 test3 wheat beat4 next signal',
    'Cable thread',
    'Cable shield',
    'Rivets start'
  )
  r.win('press lever', 'press lever', 'press lever')
  r.visit('Escort lower', 'Escort start')
  r.win('bell pull pull', 'pull', 'pull clamp', 'pull')
  r.visit('Letter give', 'Press stamp lift', 'Trace last', 'Post write' + reply + ' send')
  const s = r.state
  assert.ok(s.flags.ridgeOpen && s.flags.ridgeBell && s.flags.ridgeBridge && s.flags.ridgeEscort)
  assert.equal(s.entry, 'ridgeFork')
  assert.equal(s.puzzle.ridgeReply, reply)
}

export function district(r: Route, region: Region, alternate = false) {
  const s = r.state
  const before = [...s.journey!.regions]
  const last = before.at(-1)
  r.chapter = (before.length === 2 ? '第三地·' : '') + region
  if (s.map !== 'ridge') r.act({ type: 'travel', map: 'ridge' })
  r.visit('Fork ' + region, region[0].toUpperCase() + region.slice(1))
  if (region === 'harbor') {
    r.visit(
      'Lan book',
      'Fish down spine',
      'Net down eyes',
      'Soup down chip',
      'Tags flip full',
      'Soup manifest',
      'Dike left right slant spring',
      'Line follow',
      'Crab block back shade'
    )
    if (last === 'grove') r.visit('Trail read', 'Walk in out ladder')
    else if (last === 'salt') r.visit('Pontoon clear round square round rope', 'Hatch door')
    else r.visit('Cage weight1 weight2 balance arrow lamp up')
    r.visit(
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
    r.win('lamp loosen', 'mirror/east rail', 'ring/stern', 'ring/bow pawl', 'dock')
    r.visit(
      'Dock catch',
      'Bowl fit knock',
      last ? 'Lens align day cross' : 'Lens align day',
      'Dock ship',
      'Soup shore',
      alternate ? 'Lens shore confirmShore' : 'Lens ship confirmShip',
      'Station ridge'
    )
  } else if (region === 'grove') {
    r.visit(
      'Root tap two',
      'Path one walk',
      'Bark two one',
      'Cen list',
      'Short',
      'Long',
      'Pounce look basket hold try push'
    )
    if (last === 'harbor') r.visit('Birch knock', 'Line ropes twice pass close')
    else if (last === 'salt') r.visit('Birch sill', 'Kiln', 'Sill square sit', 'Hatch leaves')
    else r.visit('Birch marks', 'Well', 'Kiln', 'East below')
    r.visit(
      'Line lower',
      'Floor one drop turn arrow',
      'High hang brick brick brick',
      'Low hang brick brick brick',
      'Load sisters bed',
      'Rescue high start'
    )
    r.win('haul/high', 'haul/high cog', 'haul/low brace/low', 'haul/low', 'haul/low brace/low', 'haul/low')
    r.visit(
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
      alternate ? 'Bell cart mount' : 'Bell post leave',
      'Gate ridge'
    )
  } else {
    r.visit(
      s.flags.capitalProjection ? 'Shuo call spoon' : 'Shuo spoon',
      'Wheel 轮',
      'Hoof 蹄',
      'Pin 针',
      'Pot 锅',
      'Light 灯',
      'Fruit 果',
      'Rope pull turn pair',
      'Hook hang read tap',
      'Herd cloth sack water side'
    )
    if (last === 'harbor') r.visit('Signal agree low high east', 'Shard take')
    else if (last === 'grove') r.visit('Pouch turn', 'Shelter double', 'Rail take')
    else r.visit('Track rub north', 'Knee take')
    const proof = last === 'harbor' ? 'saltShard' : last === 'grove' ? 'saltRail' : 'saltKnee'
    r.visit(
      'Seam pick',
      'East pick stamp blow knife',
      'West pick stamp blow knife',
      'Middle pick stamp blow knife',
      'Sample check',
      'Map ash flat middle',
      'Door flag east ' + proof + ' outline',
      'Poles stone wall long north beam',
      'Ditch roll1 roll2 roll3 out3 block1 block2',
      'Wind inside cover',
      'Door spoon join left',
      'Wind start'
    )
    r.win(
      'stake/north',
      'hammer/north stake/south shade',
      'hammer/south stake/west',
      'hammer/west shade',
      'lift beam'
    )
    r.visit(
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
      alternate ? 'Hook roam confirmRoam' : 'Hook station confirmStation',
      'Station ridge'
    )
  }
  assert.deepEqual(s.journey!.regions, [...before, region])
  assert.equal(s.entry, 'ridgeFork')
}

export function capital(r: Route, core: Core) {
  const s = r.state
  r.chapter = '王城·' + core
  if (s.map === 'ridge') {
    const [a, b, c] = s.journey!.regions
    r.visit(
      'Fork capital',
      'Capital',
      ['Well map', a, b, 'col3 row3 peel', c].filter(Boolean).join(' '),
      'Canal wood',
      'Mud lift',
      'Fish left',
      'Gauge third',
      'Boatman corks',
      'Lock near start'
    )
    r.win('drain', 'drain upper lower', 'plug drain', 'tow')
    const clue = ![a, b].includes('harbor') ? 'Roll' : [a, b].includes('grove') ? 'Keeper' : 'Letter'
    r.visit(
      'Ladder lower',
      clue,
      'Wen clip badge',
      'Wall take',
      'Foot foot',
      'Cord cord',
      'Leaf leaf',
      'Catch throw hold wait',
      'Print adults changes',
      'Wall join before',
      'Season cloth star',
      'Peaks rubbing west east both',
      'Day letters start voices fall',
      'Shears plates jaw storm sever splice wax',
      'Track rust cut weld give',
      'Trial shut blank upper lower',
      'Echo start'
    )
    r.win('prop detach', 'lockAxis', 'crank', 'wait')
    r.visit('Ferry insert test remove', 'Relay insert test remove')
  }
  if (core === 'ferry') r.visit('Desk ferry confirmFerry', 'Ferry rack middle board cast')
  else r.visit('Desk relay confirmRelay', 'High check', 'Low check', 'High down', 'Low square', 'High up')
  r.visit('Book waiting pass hands')
  assert.equal(s.legacy!.nodes.capital!.journey!.core, undefined)
  assert.equal(s.legacy!.nodes.finale!.journey!.core, core)
}

export function investigate(r: Route) {
  const s = r.state
  const j = s.journey!
  const story = j.story!
  assert.ok(story && !j.score && !j.evidence && !j.record && !j.relays.length)
  r.chapter = STORY_MAP[story]
  r.act({ type: 'travel', map: 'church' })
  r.visit('hymn listen go')
  if (story === 'watch') {
    r.visit(
      'Board sweep',
      'Yu ask',
      'Seat large small',
      'Box take',
      'Low try short',
      'Mid try double',
      'High try long',
      'Tongue look clip',
      'Axle brick',
      'Lamp start'
    )
    r.win('block flag/short', 'guard guard flag/double shovel', 'flag/long', 'guard guard block badge')
    r.visit(
      'Window open',
      'West insert cover turn turn close',
      'North insert cover turn turn close',
      'East insert cover turn turn close',
      'Window stack sign',
      'Yu nw two'
    )
  } else if (story === 'road') {
    r.visit(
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
      'Hatch open',
      'Inside partner send',
      'Hatch wait catch',
      'Hold put shut rub draw'
    )
  } else {
    r.visit(
      'Lobby walk',
      'Man ask',
      'Cards 1 2 3 4',
      'Fifth shoe lift',
      'Man ring',
      'Gauge rub',
      'Pump pull',
      'Sea look',
      'Gate look',
      'Valve look',
      'Model side close',
      'Pump start',
      'Sea drain',
      'Gate gate',
      'Sea drain',
      'Gate gate',
      'Valve flush',
      'Lever tap turn turn more off close',
      'Tracks a c keep',
      'Reed wait press press',
      'Fifth wait',
      'Drum drum crank record'
    )
  }
  assert.ok(j.evidence && !j.record)
  r.visit('Back church')
  r.act({ type: 'travel', map: 'capital' })
  const proof = { watch: 'nw zero two', road: 'nine up inside round', tide: 'rod short wall' }
  r.visit('Old ' + proof[story], 'Drum turn lift replay extend press answer')
  assert.ok(j.record && !availableEndings(s).includes('chorus'))
}

function gap(region: Region) {
  return 'gap' + (REGIONS.indexOf(region) + 2)
}

export function relay(r: Route, region: Region) {
  const s = r.state
  const j = s.journey!
  const first = j.relays[0]
  assert.ok(canRelay(s, region))
  r.chapter = '接力·' + region
  r.act({ type: 'travel', map: region })
  if (region === 'grove') {
    r.visit(
      j.choices.grove === 'post' ? 'Crown relay' : 'Cart relay',
      'Relay loose',
      'Curtain screen raise',
      'Relay bird grip unlink start'
    )
    r.win('tail pad', 'loop deflect', 'reel pad', 'pass deflect')
    r.visit(first ? 'Relay ' + gap(first) + ' tight send' : 'Relay gap3 low send')
  } else if (region === 'harbor') {
    const site = j.choices.harbor === 'ship' ? 'Dock' : 'Lens'
    r.visit(
      site + ' borrow',
      'Fish cover',
      'Net cover',
      'Soup cover',
      'Fish blink',
      'Relay still reef',
      site + (first ? ' ' + gap(first) + ' scarf send' : ' gap2 half send')
    )
  } else {
    const roam = j.choices.salt === 'roam'
    r.visit(
      roam ? 'Cart borrow' : 'Shuo borrow',
      'Relay ' + (roam ? 'plant ' : '') + 'north south se clip thread straight hold',
      'Peg remove',
      first ? 'Relay ' + gap(first) + ' release' : 'Relay pull loose pull press send'
    )
  }
  assert.ok(!canRelay(s, region))
  r.act({ type: 'travel', map: 'capital' })
  assert.equal(availableEndings(s).includes('chorus'), !!first)
}

export function conclude(r: Route, end: Ending) {
  const s = r.state
  const j = s.journey!
  const [a, b] = end === 'chorus' ? j.relays : j.regions
  const ferry = j.core === 'ferry'
  r.chapter = '归途·' + end
  assert.ok(availableEndings(s).includes(end))
  r.visit(routes[end] + ' preview leave', 'Roll set')
  const help = {
    shore: ['Lan east', 'Beam peg'],
    ship: ['Lan stern', 'Beam pool throw'],
    post: ['Qing low high', 'Bell wait cut'],
    cart: ['Qing lower', 'Bell wait bench'],
    station: ['Shuo lee', 'Tent low carry'],
    roam: ['Shuo north', 'Tent back take']
  }
  r.visit(...help[j.choices[a]!], 'Joint ' + b, ...help[j.choices[b]!])
  if (end === 'watch') {
    r.visit('Book hold read', 'Drill hero mage ranger healer try')
    if (ferry) r.visit('Hull seat beam empty sendSeat', 'Rings near far middle back')
    else r.visit('High take', 'Low mark', 'Turn tilt', 'Flag two give')
    r.visit('Watch start')
    r.win(
      ferry ? 'door seal' : 'door seal report',
      ferry ? 'seal flame launch' : 'seal flame reply',
      ferry ? 'buckle guard guard seal' : 'buckle guard report seal',
      ferry ? 'flame launch seal' : 'flame reply seal',
      'guard guard handover'
    )
    r.visit('Release ' + b + ' name press release')
  } else if (end === 'road') {
    r.visit(
      'Stone cover',
      'Post write post',
      'Mud probe',
      'Span probe',
      'Rise probe',
      'Cargo pile beam plank',
      'Model pile beam plank rise',
      'Signs rest dock walk',
      'Road start'
    )
    r.win(
      'send/pile bags',
      'build tension',
      'send/beam push',
      'build bags',
      'send/plank tension',
      'build push'
    )
    r.visit('Pass leave aside', 'Pedlar west', 'Receipt take')
  } else if (end === 'tide') {
    r.visit(
      'Up read',
      'Down read',
      'Tides t3 t4 t5 open3',
      'Ask ask ' + a,
      'Reply two ' + b,
      'Chart late draw',
      'Tide start'
    )
    r.win('ask isolate', 'flow collect/late', 'open lead pick', 'follow isolate', 'flow close')
    r.visit('Dates send flip', 'Calendar ' + (s.flags.ridgePaw ? 'five' : 'last') + ' stamp')
  } else {
    r.visit(
      'Records play ' + gap(a) + ' ' + b,
      ferry ? 'Mirrors first second back' : 'Heads upper lower pin',
      'Safety down',
      'West rub early',
      'North rub repeat',
      'East rub fill',
      'Drum start'
    )
    r.win('mute cut/west', 'wing cut/north', 'mute cut/east', 'shield light')
    assert.ok(s.flags.chorusDrum && !s.flags.chorusAnswered && !j.ending)
    r.visit('Answer send wait')
    assert.ok(s.flags.chorusAnswered && !j.ending)
  }
  r.visit('Sign chalk', 'Loop cross', 'Lamp lift wait')
  for (const [i, region] of guides(s).entries()) r.visit('Guide' + (i + 1) + ' ' + j.choices[region])
  r.visit('Descent go', 'Gate walk', 'Palm palm back', 'Door take turn stamp')
  assert.ok(s.flags.summitDoor && !j.ending)
  r.visit('Meal breakfast')
  assert.equal(j.ending, end)
  const pages = s.legacy!.epilogues[end]!
  assert.equal(pages.length, 7)
  assert.ok(pages[6].includes(ridgeReply(s)))
}
