import { ITEMS, SHOP, POINTS, visible, type GameState, type Action, type BattleEvent } from '../shared/game'
import { add, wear, drink, actor } from './party'
import { recover, turn } from './battle'
import { check, ApiError } from './errors'
import { enter, advancePanel } from './story'

export function initialState(): GameState {
  return {
    version: 0,
    map: 'village',
    entry: '',
    position: null,
    party: [actor('hero')],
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

export function advance(s: GameState, a: Action): BattleEvent[] {
  if (a.type === 'restart') {
    const { plays, version } = s
    Object.assign(s, initialState(), { plays: plays + 1, version })
    return []
  }
  if (s.battle) {
    if (a.type === 'turn') return turn(s, a.moves)
    check(a.type === 'retry' || a.type === 'retreat', '请先完成当前战斗')
    recover(s, a.type === 'retry')
    return []
  }
  if ('id' in a) check(typeof a.id === 'string' && a.id.length <= 64, '操作对象无效')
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
  if (a.position != null) {
    const { x, z } = a.position
    check(Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) <= 30 && Math.abs(z) <= 30, '位置超出地图')
    s.position = { x, z }
  }
  switch (a.type) {
    case 'interact':
      check(Object.hasOwn(POINTS, a.id) && visible(s, a.id), '这里已经没有东西了')
      enter(s, a.id)
      break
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
  return []
}
