import type { Actor, GameState, Role } from './game'

export function frontCount(n: number) {
  return n > 2 ? 2 : 1
}

// 按排保存相对位置。新队员补到空位，旧队员不随队伍人数增加而被推到前排。
export function defaultFormation(s: GameState): Role[] {
  const ids = s.party.map((a) => a.id)
  const saved = s.lastFormation?.filter((id) => ids.includes(id)) ?? []
  const priority = ['hero', 'ranger', 'mage', 'healer']
  const added = ids
    .filter((id) => !saved.includes(id))
    .sort((a, b) => priority.indexOf(a) - priority.indexOf(b))
  if (saved.length < 2) return ids.sort((a, b) => priority.indexOf(a) - priority.indexOf(b))
  const n = frontCount(saved.length)
  return [...saved.slice(0, n), ...added.splice(0, frontCount(ids.length) - n), ...saved.slice(n), ...added]
}

export function battleOrder(s: GameState): Actor[] {
  return s.battle?.formation?.map((id) => s.party.find((p) => p.id === id)!) ?? s.party
}

export function canArrange(s: GameState) {
  const b = s.battle
  return !!(b?.formation && !b.defeated && b.round === 1 && s.party.length > 1)
}
