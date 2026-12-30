import type { GameState } from '../shared/game'

// 轮轴、水花和环境声共用同一位置、叶片节距和角速度。
export const wheels = {
  forest: { x: -6.22, z: -14.38 },
  mill: { x: -4.66, z: -7.81 }
}
export const blades = 8
export const fullSpeed = 0.87
export function wheelSpeed(s: GameState) {
  if (s.flags.mage) return fullSpeed / 2
  if (s.flags.sluice) return 0
  return fullSpeed * (1 - (s.puzzle.sluice ?? 0) * 0.09)
}
