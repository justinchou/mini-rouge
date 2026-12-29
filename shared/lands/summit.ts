import type { GameState, Landmark, Pos } from '../game'

export const points: (Landmark & Pos)[] = []
export function visible(s: GameState, id: string) {
  return false
}
export function objective(s: GameState): { text: string; ids: string[] } {
  return { text: '', ids: [] }
}
export function quests(s: GameState): { name: string; text: string; done: boolean }[] {
  return []
}
