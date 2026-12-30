import type { Field } from './combat'
import type { ExtraMonster } from './balance'
import type { Journey, Legacy, Replay } from './journey'
import type { LandId } from './lands'
import type { RoomId } from './rooms'

// 游戏存档、前后端交互协议与展示数据。坐标限定于当前地图的 XZ 平面。
export type MapId = LandId | 'village' | 'forest' | 'mill' | 'church' | 'tower'
export type Role = 'hero' | 'ranger' | 'mage' | 'healer'
export type Monster =
  ExtraMonster | 'boar' | 'wolf' | 'armor' | 'rat' | 'guard' | 'ghost' | 'watcher' | 'sentinel' | 'dragon'
export type Pos = { x: number; z: number }
export type Actor = {
  id: Role
  name: string
  job: string
  level: number
  xp: number
  nextXp: number
  hp: number
  maxHp: number
  mp: number
  maxMp: number
  atk: number
  def: number
  weapon: string | null
  armor: string | null
}
export type Enemy = {
  aimName?: string
  id: string
  kind: Monster
  name: string
  hp: number
  maxHp: number
  target: Role | 'all'
  intent: string
  charge: boolean
  armor: number
}
export type Battle = {
  field?: Field
  // 老存档中正在进行的战斗保留原有顺序和目标。
  formation?: Role[]
  id: string
  name: string
  round: number
  enemies: Enemy[]
  // 幼龙的绳结、卡扣分别对应索引 rope / lock，数值为剩余耐久，非首领战为 0
  rope: number
  lock: number
  defeated: boolean
  hint: string
  before: { party: Actor[]; items: Record<string, number> }
}
export type Move = { actor: Role; skill: string; target: string }
export type Skill = {
  objective?: boolean
  partner?: Role
  id: string
  name: string
  description: string
  cost: number
  targets: { id: string; name: string }[]
  disabled?: string
}
export type Choice = { id: string; label: string }
export type Panel = {
  kind: 'dialog' | 'shop' | 'puzzle' | 'victory' | 'ending'
  title: string
  text: string
  speaker?: string
  /** 队员身份与显示名分开。null 为非队员，旧存档可能没有此字段。 */
  speakerRole?: Role | null
  cue?: 'call' | 'answer'
  preview?: string
  choices: Choice[]
  // 无选项时点“下一步”，有选项时提交对应 id；仅 canClose 时可关闭
  canClose: boolean
  point: string
  step: number
}
export type GameState = {
  journey?: Journey
  legacy?: Legacy
  lastFormation?: Role[]
  version: number
  map: MapId
  room?: RoomId
  position: Pos | null
  entry: string
  party: Actor[]
  gold: number
  items: Record<string, number>
  flags: Record<string, boolean>
  puzzle: Record<string, number>
  panel: Panel | null
  battle: Battle | null
  completed: boolean
  plays: number
}
export type Action = (
  | { type: 'continue' | 'explore' | 'resume' }
  | { type: 'travel'; map: MapId }
  | Replay
  | { type: 'create' | 'restart'; role: Role; name: string }
  | { type: 'rename'; name: string }
  | { type: 'formation'; order: Role[] }
  | { type: 'interact' | 'choose' | 'buy'; id: string }
  | { type: 'equip' | 'use'; id: string; target?: Role }
  | { type: 'turn'; moves: Move[] }
  | { type: 'close' | 'next' | 'renameLater' | 'retry' | 'retreat' | 'save' }
) & { position?: Pos }
export type BattleEvent = {
  partner?: Role
  object?: string
  aim?: string
  group?: string
  guarded?: boolean
  covered?: boolean
  armorBefore?: number
  armorAfter?: number
  revived?: boolean
  remaining?: number
  targetMp?: number
  fell?: boolean
  actor: string
  target: string
  skill: string
  text: string
  kind: 'attack' | 'magic' | 'heal' | 'guard' | 'item' | 'rescue' | 'hazard' | 'miss'
  // hp / mp 为本次事件的实际变化量，负值表示扣减
  hp: number
  mp: number
}
export type ApiResponse = { username: string; state: GameState; events: BattleEvent[] }
export type Command = { username: string; version: number; requestId: string; action: Action }
export type Item = {
  id: string
  name: string
  description: string
  price: number
  slot: 'weapon' | 'armor' | 'potion' | 'quest'
  role?: Role
  power: number
}
export type Landmark = {
  id: string
  map: MapId
  name: string
  kind: 'npc' | 'shop' | 'exit' | 'chest' | 'enemy' | 'object' | 'puzzle' | 'rest'
  monster?: Monster
}
export const MAPS: Record<MapId, string> = {
  ridge: '北岭驿站',
  harbor: '雾港',
  grove: '林海',
  salt: '白盐原',
  capital: '地下王城',
  summit: '终章归途',
  outpost: '雪线哨所',
  postroad: '废弃驿道',
  seabed: '海底驿站',
  village: '晨曦村',
  forest: '迷雾森林',
  mill: '废弃磨坊',
  church: '古老教堂',
  tower: '遗忘钟楼'
}
export const ROLES = {
  hero: { name: '雷恩', job: '剑盾战士' },
  ranger: { name: '诺尔', job: '游侠' },
  mage: { name: '莉娅', job: '魔法师' },
  healer: { name: '米娅', job: '牧师' }
}
export { POINTS, visible, objective, ITEMS, SHOP, skillsFor, quests } from './data'
