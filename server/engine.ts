import { ITEMS, SHOP, POINTS, visible, type GameState, type Action, type BattleEvent } from '../shared/game'
import { add, wear, drink } from './party'
import { initialState, playerName, start, nextMorning, explore, resume, replay, revisit } from './journey'
import { recover, turn, setFormation } from './battle'
import { check, ApiError } from './errors'
import { enter, advancePanel } from './story'

export { initialState }

// 仅新注册账号等待创建角色。旧档即便尚未迈出第一步也保留原队伍。
export function initialAccount(): GameState {
  const s = initialState()
  s.flags.creating = true
  return s
}

export function advance(s: GameState, a: Action): BattleEvent[] {
  if (a.type === 'create' || a.type === 'restart') {
    check((a.type === 'create') === !!s.flags.creating, '请确认当前冒险进度')
    start(s, a.role, a.name)
    return []
  }
  check(!s.flags.creating, '请先创建主角')
  if (a.type === 'replay' || a.type === 'explore' || a.type === 'resume') {
    if (a.type === 'replay') replay(s, a)
    else if (a.type === 'resume') resume(s)
    else explore(s)
    return []
  }
  check(!s.journey?.ending, '请选择继续探索或再次启程')
  if (a.type === 'continue') {
    nextMorning(s)
    return []
  }
  if (a.type === 'rename' || a.type === 'renameLater') {
    check(!s.battle && (!s.panel || (s.completed && s.panel.kind === 'ending')), '请在自由探索时修改主角名字')
    const lead = s.party[0]
    if (a.type === 'rename') lead.name = playerName(a.name, lead.id)
    s.flags.named = true
    return []
  }
  check(!s.completed, '请先选择是否继续旅程')
  if (s.battle) {
    if (a.type === 'formation') {
      setFormation(s, a.order)
      return []
    }
    if (a.type === 'turn') return turn(s, a.moves)
    check(a.type === 'retry' || a.type === 'retreat', '请先完成当前战斗')
    recover(s, a.type === 'retry')
    return []
  }
  if (['interact', 'choose', 'buy', 'equip', 'use'].includes(a.type))
    check('id' in a && typeof a.id === 'string' && a.id.length > 0 && a.id.length <= 64, '操作对象无效')
  if (s.panel) {
    if (a.type === 'buy') {
      check(s.panel.kind === 'shop' && SHOP.includes(a.id), '这里买不到这件物品')
      check(s.gold >= ITEMS[a.id].price, '金币不足')
      s.gold -= ITEMS[a.id].price
      add(s, a.id)
    } else if (a.type === 'close') {
      check(s.panel.canClose, '请先完成对话')
      s.panel = null
    } else if (a.type === 'next' || a.type === 'choose') {
      const selected = a.type === 'choose' ? a.id : ''
      check(
        a.type === 'next' ? !s.panel.choices.length : s.panel.choices.some((c) => c.id === selected),
        '无效选项'
      )
      advancePanel(s, s.panel, selected)
    } else throw new ApiError('请先完成当前交互')
    return []
  }
  let position = s.position
  if (a.position != null) {
    const { x, z } = a.position
    check(Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) <= 30 && Math.abs(z) <= 30, '位置超出地图')
    position = { x, z }
  }
  switch (a.type) {
    case 'travel':
      revisit(s, a.map)
      return []
    case 'interact':
      check(Object.hasOwn(POINTS, a.id) && visible(s, a.id), '这里已经没有东西了')
      // 先验证地标，再记录出发点。交互本身可能切换地图并重设位置。
      s.position = position
      enter(s, a.id)
      return []
    case 'equip':
      wear(s, a.id, a.target)
      break
    case 'use':
      drink(s, a.id, a.target)
      break
    case 'save':
      break
    default:
      throw new ApiError('当前操作不可用')
  }
  s.position = position
  return []
}
