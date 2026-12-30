import type { BattleEvent, GameState, Pos } from '../../shared/game'

export type Footfall = Pos & {
  kind: 'idle' | 'walk' | 'run' | 'jump' | 'air' | 'land'
  foot: 'L' | 'R' | 'both'
  variant: string
  surface: string
  armor?: string | null
}

let listener: ((event: Footfall) => void) | undefined

export function onFootfall(fn: (event: Footfall) => void) {
  listener = fn
  return () => {
    if (listener === fn) listener = undefined
  }
}

export function footfall(event: Footfall) {
  listener?.(event)
}

// 声音和骨架共用同一次命中判定，威胁强度按受击者最大体力计算。
export function impactLevel(e: BattleEvent, s: GameState) {
  if (e.revived) return 'rise'
  if (e.fell) return 'fall'
  if (e.guarded || e.covered) return 'block'
  if (e.hp >= 0 || e.kind === 'rescue') return 'none'
  const victim = s.party.find((a) => a.id === e.target) ?? s.battle?.enemies.find((a) => a.id === e.target)
  const critical =
    e.skill === 'charge' ||
    e.skill === 'bellSurge' ||
    e.skill === 'slash' ||
    e.skill === 'lightning' ||
    ((e.armorBefore ?? 0) > 0 && e.armorAfter === 0) ||
    (victim && -e.hp * 4 >= victim.maxHp)
  return critical ? 'heavy' : 'light'
}
