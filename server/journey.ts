import { ITEMS, MAPS, POINTS, ROLES, type GameState, type MapId, type Panel, type Role } from '../shared/game'
import { landReady } from '../shared/lands'
import {
  canEnterLand,
  canRelay,
  canVisitCapital,
  canSwitchAdventure,
  availableEndings,
  destinations,
  storyUnlocked,
  STORY_MAP,
  NODE_NAMES,
  DECISION_NAMES,
  KEEPSAKE_NAMES,
  replayRoles,
  type Core,
  type Decisions,
  type Ending,
  type Journey,
  type Keepsake,
  type Legacy,
  type NodeId,
  type Region,
  type Replay,
  type Snapshot,
  type Story
} from '../shared/journey'
import { nameError } from '../shared/roles'
import { check } from './errors'
import { actor, add, wear } from './party'

export function initialState(role: Role = 'hero'): GameState {
  return {
    version: 0,
    map: 'village',
    entry: '',
    position: null,
    party: [actor(role)],
    items: { herb: 3, tea: 1 },
    gold: 10,
    flags: {},
    puzzle: {},
    battle: null,
    panel: null,
    completed: false,
    plays: 1
  }
}

export function playerName(name: string, role: Role) {
  check(typeof role === 'string' && Object.hasOwn(ROLES, role), '请选择可用的职业')
  check(typeof name === 'string', '请输入主角名字')
  const error = nameError(name, role)
  check(!error, error)
  return name.trim()
}

export function show(s: GameState, id: string, title: string, text: string, other: Partial<Panel> = {}) {
  s.panel = { kind: 'dialog', title, text, point: id, choices: [], step: 0, canClose: false, ...other }
}

function journey(s: GameState): Journey {
  return (s.journey ??= { visited: [], nodes: [], regions: [], choices: {}, relays: [] })
}

function legacy(s: GameState): Legacy {
  return (s.legacy ??= { endings: [], keepsakes: [], nodes: {}, epilogues: {} })
}

export function travel(s: GameState, map: MapId, entry = '') {
  check(!s.battle && canEnterLand(s, map) && landReady(map), '这条路还没有开通')
  check(!entry || POINTS[entry]?.map === map, '找不到目的地')
  s.position = null
  s.entry = entry
  s.map = map
  delete s.room
  s.panel = null
  const j = journey(s)
  if (!j.visited.includes(map)) j.visited.push(map)
}

export function revisit(s: GameState, map: MapId) {
  check(destinations(s).includes(map), '请先到达这个地方')
  travel(s, map, map === 'church' ? 'churchBack' : map === 'ridge' ? 'ridgeFork' : '')
}

export function nextMorning(s: GameState) {
  check(
    s.completed && !s.flags.dawn && !s.battle && (!s.panel || s.panel.kind === 'ending'),
    '请先看完第一章'
  )
  check(
    s.party.length === 4 && Object.keys(ROLES).every((r) => s.party.some((a) => a.id === r)),
    '等四人到齐再出发'
  )
  check(landReady('ridge'), '北岭的邮车还没有到村口')
  travel(s, 'village', 'ridgeBreakfast')
  s.completed = false
  s.flags.dawn = true
  // 旧通关档一定走过教堂，但无法倒推出当时的背包与队伍。
  const j = journey(s)
  if (!j.visited.includes('church')) j.visited.push('church')
}

function snapshot(s: GameState): Snapshot {
  const { legacy, version, plays, ...world } = s
  return structuredClone({ ...world, panel: null, battle: null })
}

export function checkpoint(s: GameState, node: NodeId) {
  const location = { church: 'church', ridge: 'ridge', fork: 'ridge', capital: 'capital', finale: 'capital' }
  check(
    !s.battle && !s.room && !s.completed && !s.journey?.finale && s.map === location[node],
    '不能在这里记录旅程'
  )
  const j = journey(s)
  if (j.nodes.includes(node)) return
  if (node === 'fork') check(s.flags.ridgeOpen, '请先寄出回信')
  if (node === 'capital' || node === 'finale') {
    check(canVisitCapital(s) && (node === 'finale' ? !!j.core : !j.core), '请在正确的时点记录王城')
  }
  j.nodes.push(node)
  legacy(s).nodes[node] = snapshot(s)
}

export function unlockKeepsake(s: GameState, id: Keepsake) {
  const list = legacy(s).keepsakes
  if (!list.includes(id)) list.push(id)
}

const gifts = { harbor: 'mirror', grove: 'whistle', salt: 'knot' } as const

export function completeRegion<R extends Region>(s: GameState, region: R, choice: Decisions[R]) {
  check(
    s.flags.ridgeOpen && s.map === region && Object.hasOwn(DECISION_NAMES[region], choice),
    '地区选择无效'
  )
  const j = journey(s)
  check(!j.choices[region] && !j.regions.includes(region), '当地的决定已经生效')
  j.choices[region] = choice
  j.regions.push(region)
  unlockKeepsake(s, gifts[region])
}

export function assignCore(s: GameState, core: Core) {
  const j = s.journey
  check(
    s.map === 'capital' && canVisitCapital(s) && j && j.nodes.includes('capital'),
    '请先了解机芯的两种用途'
  )
  check(!j.core && (core === 'ferry' || core === 'relay'), '不能更改机芯的去向')
  j.core = core
}

export function completeStory(s: GameState, story: Story) {
  const j = s.journey
  check(
    storyUnlocked(s) && j?.story === story && j.score && s.map === STORY_MAP[story],
    '请先调查本次专属故事'
  )
  check(!j.evidence, '这段调查已经记录')
  j.evidence = true
}

export function readRecord(s: GameState) {
  const j = s.journey
  check(
    j && s.map === 'capital' && storyUnlocked(s) && j.score && j.evidence && canVisitCapital(s),
    '还缺少调查证据'
  )
  check(!j.record, '已经读过这份记录')
  j.record = true
}

export function completeRelay(s: GameState, region: Region) {
  check(s.map === region && canRelay(s, region), '请在不同的地区完成接力')
  journey(s).relays.push(region)
}

export function beginFinale(s: GameState, ending: Ending) {
  const j = s.journey
  check(s.map === 'capital' && j && j.nodes.includes('finale') && !j.finale && !s.battle, '请先回到王城商议')
  check(availableEndings(s).includes(ending) && landReady('summit'), '这条归途尚未开通')
  legacy(s).beforeFinale = snapshot(s)
  j.finale = ending
  travel(s, 'summit')
}

export function finishEnding(s: GameState, ending: Ending, epilogue: string[]) {
  const j = s.journey
  const log = s.legacy
  check(
    j && s.map === 'summit' && !s.battle && j.finale === ending && !j.ending && log?.beforeFinale,
    '请先完成终章任务'
  )
  check(
    availableEndings(s).includes(ending) && (ending !== 'chorus' || s.flags.chorusAnswered),
    '最后一棒尚未完成'
  )
  check(epilogue.length && epilogue.every((line) => line.trim()), '旅途手记尚未写完')
  if (!log.endings.includes(ending)) log.endings.push(ending)
  log.epilogues[ending] = [...epilogue]
  log.cleared = log.beforeFinale
  delete log.beforeFinale
  s.panel = null
  j.ending = ending
}

// 本次专属调查只能由谱架启动。即使是从终章节点启程，也要亲自留出最后一拍。
export function scorePanel(s: GameState, choice = '') {
  const j = s.journey
  check(s.map === 'church' && j?.story && storyUnlocked(s) && s.party.length === 4, '请和同伴一起查看谱架')
  const map = STORY_MAP[j.story]
  const title = '《归巢》 · 日纹'
  if (!j.score) {
    if (choice !== 'listen') {
      const text = choice
        ? '日管奏出了自己的回音。铜片背面还有一行小字。'
        : '星、月、月、星。四个音符之后，日纹下显出一行小字。'
      return show(s, 'score', title, text + '「请把最后一拍留给回家的人。」', {
        kind: 'puzzle',
        canClose: true,
        choices: [
          { id: 'sun', label: '按下日管' },
          { id: 'listen', label: '停下来，听另一端' }
        ]
      })
    }
    j.score = true
  }
  if (choice === 'go') return travel(s, map)
  show(
    s,
    'score',
    title,
    '琴键静止了。很久以后，最远的那根音管轻轻一跳，日纹亮了。光里浮起一条通往' + MAPS[map] + '的路。',
    {
      canClose: true,
      choices: [{ id: 'go', label: '前往' + MAPS[map] }]
    }
  )
}

// 用一个新的世界整体替换旧世界，避免可选字段（室内、编队、专属证据）从前一局漏进来。
function replaceWorld(s: GameState, world: Snapshot, plays: number) {
  const { version, legacy } = s
  if (legacy && s.journey?.exploring && !s.journey.ending) {
    check(canSwitchAdventure(s), '请先完成当前任务，再切换冒险')
    legacy.cleared = snapshot(s)
  }
  if (legacy) delete legacy.beforeFinale
  for (const key of Object.keys(s)) Reflect.deleteProperty(s, key)
  Object.assign(s, world, { version, plays }, legacy ? { legacy } : {})
}

export function start(s: GameState, role: Role, name: string) {
  // 旧首章允许在对话、战斗和日出时重开。次日起和换档共用自由活动条件。
  check((!s.flags.dawn && !s.journey?.finale) || canSwitchAdventure(s), '请先完成当前任务，再重新出发')
  check(!s.legacy?.suspended, '请先返回暂存的冒险，再决定是否重新出发')
  const chosen = playerName(name, role)
  const next = initialState(role)
  next.party[0].name = chosen
  next.flags.named = true
  replaceWorld(s, next, s.plays + (s.flags.creating ? 0 : 1))
}

export function explore(s: GameState) {
  const log = s.legacy
  check(log?.cleared, '还没有可以继续探索的通关记录')
  check(canSwitchAdventure(s) && (!s.journey?.exploring || s.journey.ending), '请在自由探索时切换冒险')
  if (!s.journey?.ending) log.suspended = snapshot(s)
  replaceWorld(s, structuredClone(log.cleared), s.plays)
  journey(s).exploring = true
}

export function resume(s: GameState) {
  const log = s.legacy
  check(log?.suspended && canSwitchAdventure(s), '没有可以返回的冒险')
  const active = log.suspended
  delete log.suspended
  replaceWorld(s, active, s.plays)
}

function changeProfession(s: GameState, role: Role, name: string) {
  const roles = replayRoles(s, role)
  const old = s.party
  const flags = { ...s.flags }
  for (const a of old) {
    if (a.weapon) add(s, a.weapon)
    if (a.armor) add(s, a.armor)
    delete s.flags[a.id + '_power']
    delete s.flags[a.id + '_guard']
    delete s.flags['led_' + a.id]
  }
  // 保留每次相遇时选择的训练。职业专用武器随职业走，缺席角色的武器回到背包。
  s.party = roles.map((id, index) => {
    const prior = old[index]
    const member = actor(id, prior.level, prior.xp)
    if (!index) member.name = name
    for (const kind of ['power', 'guard']) {
      if (!flags[prior.id + '_' + kind]) continue
      member[kind === 'power' ? 'atk' : 'def'] += 3
      s.flags[id + '_' + kind] = true
    }
    if (flags['led_' + prior.id]) s.flags['led_' + id] = true
    return member
  })
  for (const [index, id] of roles.entries()) {
    const previous = old.find((a) => a.id === id)
    const weapon =
      previous?.weapon ??
      Object.keys(s.items).find(
        (item) => ITEMS[item]?.slot === 'weapon' && ITEMS[item].role === id && s.items[item] > 0
      )
    if (weapon) wear(s, weapon, id)
    const armor = old[index].armor
    if (armor) wear(s, armor, id)
  }
  if (s.lastFormation) {
    s.lastFormation = s.lastFormation.map((id) => roles[old.findIndex((a) => a.id === id)]).filter(Boolean)
  }
  s.flags.named = true
}

function resetInvestigation(s: GameState, story: Story) {
  const j = journey(s)
  j.story = story
  j.relays = []
  delete j.score
  delete j.evidence
  delete j.record
  delete j.finale
  delete j.ending
  delete j.exploring
  const special = /^(outpost|postroad|seabed|relay|chorus)/
  j.visited = j.visited.filter((map) => !special.test(map))
  for (const data of [s.items, s.flags, s.puzzle]) {
    for (const key of Object.keys(data)) if (special.test(key)) delete data[key]
  }
}

export function replay(s: GameState, a: Replay) {
  const log = s.legacy
  check(canSwitchAdventure(s), '请先完成当前任务，再重新出发')
  check(!log?.suspended, '请先返回暂存的冒险，再决定是否重新出发')
  check(
    log && typeof a.story === 'string' && Object.hasOwn(STORY_MAP, a.story) && log.endings.includes(a.story),
    '请选择一条已经解锁的专属故事'
  )
  if (a.node === 'start') {
    check(a.role !== undefined && a.name !== undefined, '请先创建主角')
    check(
      a.keepsake === undefined ||
        (typeof a.keepsake === 'string' &&
          Object.hasOwn(KEEPSAKE_NAMES, a.keepsake) &&
          log.keepsakes.includes(a.keepsake)),
      '请选择一件已有的纪念物'
    )
    start(s, a.role, a.name)
    if (a.keepsake) journey(s).keepsake = a.keepsake
  } else {
    check(typeof a.node === 'string' && Object.hasOwn(NODE_NAMES, a.node), '请选择可用的起点')
    const saved = log.nodes[a.node]
    check(saved && saved.journey?.nodes.includes(a.node) && !saved.battle && !saved.panel, '尚未到达这个节点')
    check(a.keepsake === undefined, '从节点出发时沿用当时的物品')
    const next = { ...structuredClone(saved), plays: s.plays + 1, version: s.version }
    if (a.node === 'finale' && !next.journey?.core) {
      // 缺少机芯决定的记录回到本节点的抉择前，不能替玩家补上决定。
      const j = journey(next)
      j.nodes = j.nodes.filter((n) => n !== 'finale')
    }
    if (a.role !== undefined || a.name !== undefined) {
      check(a.role !== undefined && a.name !== undefined, '请同时确认职业和姓名')
      changeProfession(next, a.role, playerName(a.name, a.role))
    }
    replaceWorld(s, next, next.plays)
  }
  resetInvestigation(s, a.story)
}
