import assert from 'node:assert/strict'
import { advance, initialState } from '../server/engine'
import { actor } from '../server/party'
import { skillsFor, type GameState, type Role } from '../shared/game'

const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']

export function team(first: Role = 'hero') {
  const s = initialState(first)
  s.party = [first, ...roles.filter((r) => r !== first)].map((role) => actor(role, 10, 6))
  s.party[0].name = '小满月'
  s.flags = { named: true, dawn: true, ridgeOpen: true, ridgeArrow: true, ridgeAnchor: true }
  s.map = 'ridge'
  s.journey = { visited: ['ridge'], nodes: ['fork'], regions: [], relays: [], choices: {} }
  return s
}

export function turn(s: GameState, ...actions: string[]) {
  const moves = roles.map((actor, i) => {
    const [skill, target] = (actions[i] ?? 'guard').split('/')
    const move = skillsFor(s, actor).find((v) => v.id === skill)
    assert.ok(move && !move.disabled, s.battle!.id + ' ' + actor + ' ' + skill)
    return { actor, skill, target: target ?? move.targets[0].id }
  })
  return advance(s, { type: 'turn', moves })
}
