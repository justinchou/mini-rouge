import { POINTS, ROLES, type GameState, type Role } from './game'

// 剧情地点沿用旧存档的事件编号。队首始终是玩家，阵型不会改变身份。
const encounters = { net: 'ranger', mage: 'mage', healer: 'healer' } as const
export type Encounter = keyof typeof encounters

export function recruit(s: GameState, id: Encounter): Role {
  const role = encounters[id]
  return s.party[0].id === role ? 'hero' : role
}

export function roleName(s: GameState, role: Role): string {
  return s.party[0].id === role ? s.party[0].name : ROLES[role].name
}

export function pointName(s: GameState, id: string): string {
  if (id === 'mage' || id === 'healer') return ROLES[recruit(s, id)].name
  return POINTS[id]?.name ?? ''
}

export function nameError(name: string, role: Role): string {
  const value = name.trim()
  if (!/^[\p{Script=Han}a-zA-Z0-9_·-]{1,12}$/u.test(value) || !/[\p{Script=Han}a-zA-Z0-9]/u.test(value))
    return '请输入 1～12 个汉字、英文字母或数字，可含 _、- 和 ·'
  if (Object.entries(ROLES).some(([id, p]) => id !== role && p.name === value))
    return '这是一位伙伴的名字，请换一个名字'
  return ''
}
