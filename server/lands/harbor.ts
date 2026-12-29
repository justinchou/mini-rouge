import type { GameState, Panel } from '../../shared/game'
import { ApiError } from '../errors'

export function enter(s: GameState, id: string) {
  throw new ApiError('这条路还没有开通')
}
export function advancePanel(s: GameState, p: Panel, choice: string) {
  throw new ApiError('请重新选择地点')
}
