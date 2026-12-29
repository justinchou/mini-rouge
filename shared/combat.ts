import { ACTIONS, OBJECTIVES, skillCost, type ExtraFightId } from './balance'
import type { GameState, Move, Role, Skill } from './game'

// 只保存回合间仍有效的现场信息。战前约定、装备和工具位置随存档保留，重试时重建现场。
export type Field = {
  id: ExtraFightId
  progress: number
  goal: number
  misses: number
  limit: number
  threat: string
  status: string
  note: string
  seen?: boolean
  used?: boolean
  pull?: number
  ally?: boolean
  paper?: boolean
}

export function orderFor(s: GameState, moves: Move[], role: Role) {
  return moves.find((m) => m.actor === role || partnerOf(s, m) === role)
}

function partnerOf(s: GameState, move: Move) {
  if (!s.battle?.field) return
  const action = move.skill === 'steady' ? ACTIONS.steady : move.skill === 'mist' ? ACTIONS.mist : null
  if (action?.actor === move.actor) return action.partner
}

// 两人共享一条指令，不依赖发起者和搭档的行动先后。
export function assignMove(s: GameState, moves: Move[], actor: Role, move?: Move) {
  const old = orderFor(s, moves, actor)
  const partner = move && partnerOf(s, move)
  const other = partner && orderFor(s, moves, partner)
  const next = moves.filter((m) => m !== old && m !== other)
  if (move) next.push(move)
  return next
}

export function traction(moves: Move[]) {
  return moves.reduce(
    (n, m) => n + (m.skill === 'pull' ? 1 : ['towArrow', 'steady'].includes(m.skill) ? 2 : 0),
    0
  )
}

export function planHint(s: GameState, moves: Move[]) {
  const f = s.battle?.field
  if (!f) return ''
  if (f.id === 'ridgeEscort') {
    const total = (f.pull || 0) + traction(moves) + Number(!!f.ally)
    const n = moves.filter((m) => ['steady', 'clamp'].includes(m.skill)).length
    const blocked = ['收桥', '横风'].includes(f.threat) && !n
    const tool = blocked && s.flags.ridgeRatchet && !f.used
    const max = OBJECTIVES.ridgeEscort.pull
    const result = blocked && !tool ? '预计受阻' : total >= max ? '预计前进' : '牵引不足'
    return [
      '牵引 ' + Math.min(total, max) + '/' + max + (total > max ? '（溢出 ' + (total - max) + '）' : ''),
      n > 1 ? '卡盘重复' : n ? '已卡盘' : tool ? '将用棘齿轮' : '未卡盘',
      result
    ].join(' · ')
  }
  const ids = moves.map((m) => m.skill)
  const duplicates = moves.find(
    (m, i) => ids.indexOf(m.skill) < i && extraSkills(s, m.actor).some((a) => a.id === m.skill)
  )
  return duplicates ? '重复操作同一机关只生效一次' : ''
}

type Options = [string, string][]
export function extraSkills(s: GameState, role: Role): Skill[] {
  const b = s.battle
  const f = b?.field
  const actor = s.party.find((a) => a.id === role && a.hp > 0)
  if (!b || !f || !actor || b.defeated) return []
  const result: Skill[] = []
  const add = (id: string, name: string, description: string, options: Options = [[id, name]]) => {
    if (options.length === 0) return
    const targets = options.map(([id, name]) => ({ id, name }))
    result.push({ id, name, description, targets, cost: 0, objective: true })
  }
  const combo = (id: keyof typeof ACTIONS, description: string, options?: Options) => {
    const spec = ACTIONS[id]
    if (spec.actor !== role || (!options?.length && options)) return
    if (
      (id === 'steady' && !s.flags.ridgeAnchor) ||
      (id === 'towArrow' && !s.flags.ridgeArrow) ||
      (id === 'mist' && !s.flags.harborMist)
    )
      return
    const partner = 'partner' in spec ? spec.partner : undefined
    const mate = s.party.find((a) => a.id === partner)
    if (partner && !mate) return
    add(id, spec.name, description, options)
    const k = result[result.length - 1]
    k.cost = skillCost(actor, id, spec.cost)
    if (partner) k.partner = partner
    if (mate && !mate.hp) k.disabled = mate.name + '已倒下'
    if (actor.mp < k.cost) k.disabled = '魔力不足'
  }

  switch (f.id) {
    case 'ridgeRivets': {
      add('press', '压板', '固定一块桥板，每轮上限一块。第三块钉好立即完工。')
      const machine = b.enemies[(b.round - 1) % 2]
      if (machine.hp) add('lever', '压住拨杆', '挡住这台机器本轮的拔板。', [[machine.id, machine.name]])
      break
    }
    case 'ridgeEscort':
      add('pull', '拉索', '牵引增加一点，每段最多两点。')
      add('clamp', '卡盘', '挡住本轮收桥或横风，重复卡盘无额外效果。')
      combo('towArrow', '牵引增加两点。')
      combo('steady', '与游侠各占一格，同时卡盘与牵引两点。')
      if (!f.ally) {
        if (f.seen || s.flags.ridgeSignal) add('bell', '摇铃', '下一轮石伯回铃，铜卫每轮接应一点牵引。')
        else add('observe', '观察旗语', '看清石伯的信号，下一轮能摇铃。')
      }
      break
  }
  return result
}
