import { ROLES, ITEMS, type Role, type Actor, type GameState } from '../shared/game'
import { check } from './errors'

const base: Record<Role, [number, number, number, number]> = {
  hero: [70, 12, 13, 3],
  ranger: [56, 14, 14, 2],
  mage: [47, 24, 13, 1],
  healer: [54, 23, 11, 2]
}

export function actor(id: Role, level = 1, xp = 0): Actor {
  const [health, magic, damage, defense] = base[id]
  const hp = health + (level - 1) * 9,
    mp = magic + (level - 1) * 2
  return {
    id,
    ...ROLES[id],
    level,
    xp,
    nextXp: level * 10 + 15,
    hp,
    mp,
    maxHp: hp,
    maxMp: mp,
    atk: damage + (level - 1) * 3,
    def: defense + level - 1,
    weapon: null,
    armor: null
  }
}

export function join(s: GameState, id: Role) {
  const leader = s.party[0]
  if (!s.party.find((p) => p.id === id)) s.party.push(actor(id, leader.level, leader.xp))
}

export function reward(s: GameState, xp: number, gold: number) {
  const level = s.party[0].level
  s.gold += gold
  for (const p of s.party) {
    p.xp += xp
    while (p.xp >= p.nextXp) {
      p.xp -= p.nextXp
      p.level++
      p.nextXp += 10
      p.maxHp += 9
      p.maxMp += 2
      p.atk += 3
      p.def++
      p.hp = p.maxHp
      p.mp = p.maxMp
    }
    p.hp = Math.max(1, p.hp)
  }
  return (
    '经验 +' +
    xp +
    '　金币 +' +
    gold +
    (s.party[0].level > level ? '\n全员升至 ' + s.party[0].level + ' 级，生命和魔力已恢复。' : '')
  )
}

export function rest(s: GameState) {
  for (const p of s.party) {
    p.hp = p.maxHp
    p.mp = p.maxMp
  }
}

export function add(s: GameState, id: string, count = 1) {
  s.items[id] = (s.items[id] || 0) + count
}

export function consume(s: GameState, id: string) {
  check(s.items[id] > 0, '背包里的物品不够了')
  if (--s.items[id] === 0) delete s.items[id]
}

export function wear(s: GameState, id: string, role?: Role) {
  const item = ITEMS[id]
  check(item && (item.slot === 'armor' || item.slot === 'weapon'), '无法装备该物品')
  const p = s.party.find((a) => a.id === (role ?? item.role ?? s.party[0].id))
  check(p && (!item.role || item.role === p.id), '这件装备不适合当前角色')
  const old = p[item.slot]
  check(old !== id, '已装备相同物品')
  consume(s, id)
  if (old) add(s, old)
  const stat = item.slot === 'armor' ? 'def' : 'atk'
  p[stat] += item.power - (old ? ITEMS[old].power : 0)
  p[item.slot] = id
}

export function drink(s: GameState, id: string, role?: Role) {
  const p = s.party.find((a) => a.id === (role ?? s.party[0].id))
  check(p && ITEMS[id]?.slot === 'potion', '无效的道具或角色')
  const stat = id === 'herb' ? 'hp' : 'mp'
  const limit = stat === 'hp' ? p.maxHp : p.maxMp
  check(p[stat] < limit, '当前已满，无需使用')
  consume(s, id)
  const delta = Math.min(limit - p[stat], ITEMS[id].power)
  p[stat] += delta
  return delta
}
