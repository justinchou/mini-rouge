import type { GameState, MapId, Role } from './game'

export const REGIONS = ['harbor', 'grove', 'salt'] as const
export type Region = (typeof REGIONS)[number]
export const STORY_MAP = { watch: 'outpost', road: 'postroad', tide: 'seabed' } as const
export type Story = keyof typeof STORY_MAP
export const ENDING_NAMES = { watch: '守夜人', road: '新路', tide: '潮汐之门', chorus: '万家应答' }
export type Ending = keyof typeof ENDING_NAMES
export const NODE_NAMES = {
  church: '古老教堂门前',
  ridge: '北岭驿站',
  fork: '三路岔口',
  capital: '王城 · 分配机芯前',
  finale: '王城 · 终章抉择前'
}
export type NodeId = keyof typeof NODE_NAMES
export const KEEPSAKE_NAMES = {
  ticket: '双孔车票',
  mirror: '小传讯镜',
  whistle: '刻痕木哨',
  knot: '多余的绳结'
}
export type Keepsake = keyof typeof KEEPSAKE_NAMES
export const CORE_NAMES = { ferry: '渡船', relay: '传讯室' }
export type Core = keyof typeof CORE_NAMES
export const DECISION_NAMES = {
  harbor: { shore: '远光镜留在岸上', ship: '远光镜装上救援船' },
  grove: { post: '引路钟留在哨所', cart: '引路钟装上邮车' },
  salt: { station: '旧营地成为固定驿站', roam: '商队随季节迁徙' }
}
export type Decisions = { [K in Region]: keyof (typeof DECISION_NAMES)[K] }
export type Journey = {
  visited: MapId[]
  nodes: NodeId[]
  regions: Region[]
  choices: Partial<Decisions>
  core?: Core
  story?: Story
  keepsake?: Keepsake
  score?: boolean
  evidence?: boolean
  record?: boolean
  relays: Region[]
  finale?: Ending
  ending?: Ending
  exploring?: boolean
}

// 节点只保存本次冒险。账号版本与重开次数始终取当前事务的值。
export type Snapshot = Omit<GameState, 'legacy' | 'version' | 'plays'>
export type Legacy = {
  endings: Ending[]
  keepsakes: Keepsake[]
  nodes: Partial<Record<NodeId, Snapshot>>
  epilogues: Partial<Record<Ending, string[]>>
  cleared?: Snapshot
  suspended?: Snapshot
  beforeFinale?: Snapshot
}
export type Replay = {
  type: 'replay'
  node: 'start' | NodeId
  story: Story
  role?: Role
  name?: string
  keepsake?: Keepsake
}

export function replayRoles(s: Pick<GameState, 'party'>, role: Role): Role[] {
  const lead = s.party[0].id
  // 旧路线可能先招到教堂伙伴，先还原相遇地点对应的职业，再用新主角置换。
  return s.party.map(({ id }, index) => {
    if (!index) return role
    const original = id === 'hero' ? lead : id
    return original === role ? 'hero' : original
  })
}

type Progress = Pick<GameState, 'journey' | 'flags' | 'legacy'>

export function canVisitCapital(s: Progress) {
  return !!s.flags.ridgeOpen && REGIONS.filter((r) => s.journey?.regions.includes(r)).length >= 2
}

export function storyUnlocked(s: Progress) {
  const story = s.journey?.story
  return !!story && Object.hasOwn(STORY_MAP, story) && !!s.legacy?.endings.includes(story)
}

function relayReady(s: Progress) {
  const j = s.journey
  return canVisitCapital(s) && storyUnlocked(s) && !!j?.score && !!j.evidence && !!j.record
}

export function canRelay(s: GameState, region: Region) {
  const j = s.journey
  return !!(
    j &&
    !j.finale &&
    relayReady(s) &&
    j.regions.includes(region) &&
    !j.relays.includes(region) &&
    j.relays.length < 2
  )
}

export function availableEndings(s: Progress): Ending[] {
  const j = s.journey
  if (!j || !['ferry', 'relay'].includes(j.core || '') || !canVisitCapital(s)) return []
  const choices: Ending[] = ['watch', j.core === 'ferry' ? 'road' : 'tide']
  if (
    relayReady(s) &&
    j.relays.length === 2 &&
    j.relays[0] !== j.relays[1] &&
    j.relays.every((r) => REGIONS.includes(r) && j.regions.includes(r))
  )
    choices.push('chorus')
  return choices
}

export function destinations(s: GameState): MapId[] {
  const j = s.journey
  if (!j || !s.flags.ridgeOpen || s.room || s.panel || s.battle || j.finale || s.completed) return []
  // 通过三路坡前仍需步行。以后只开放已抵达的车站，不跳过当地调查。
  const routes: MapId[] = ['village', 'church', 'ridge', ...REGIONS]
  if (canVisitCapital(s)) routes.push('capital')
  return routes.filter((map) => map !== s.map && j.visited.includes(map))
}

export function canSwitchAdventure(s: GameState) {
  return !s.panel && !s.battle && (!s.journey?.finale || !!s.journey.ending)
}

export function canEnterLand(s: GameState, map: MapId): boolean {
  const j = s.journey
  if (j?.ending) return false
  if (j?.finale) return map === 'summit'
  switch (map) {
    case 'ridge':
      return !!s.flags.dawn
    case 'harbor':
    case 'grove':
    case 'salt':
      return !!s.flags.ridgeOpen
    case 'capital':
      return canVisitCapital(s)
    case 'summit':
      return false
    case 'outpost':
    case 'postroad':
    case 'seabed':
      return !!j?.story && storyUnlocked(s) && !!j.score && STORY_MAP[j.story] === map && s.party.length === 4
    default:
      return true
  }
}
