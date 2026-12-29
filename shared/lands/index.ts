import type { GameState, Item, Landmark, MapId, Pos } from '../game'
import * as ridge from './ridge'
import * as harbor from './harbor'
import * as grove from './grove'
import * as salt from './salt'
import * as capital from './capital'
import * as summit from './summit'
import * as outpost from './outpost'
import * as postroad from './postroad'
import * as seabed from './seabed'

type Land = {
  points: readonly (Landmark & Pos)[]
  items?: readonly Item[]
  visible(s: GameState, id: string): boolean
  objective(s: GameState): { text: string; ids: string[] }
  quests(s: GameState): { name: string; text: string; done: boolean }[]
}

const modules = { ridge, harbor, grove, salt, capital, summit, outpost, postroad, seabed }
export type LandId = keyof typeof modules
export const lands: Record<LandId, Land> = modules
export const landIds = Object.keys(lands) as LandId[]
export function landPoints(map?: MapId) {
  return landIds.flatMap((id) => lands[id].points).filter((p) => !map || p.map === map)
}

export function isLand(map: MapId): map is LandId {
  return Object.hasOwn(lands, map)
}

export function landReady(map: MapId) {
  return !isLand(map) || lands[map].points.some((p) => p.map === map)
}

// 村中也有北岭的地标，交互按地标归属分发。
export function landFor(id: string) {
  return landIds.find((map) => id.startsWith(map))
}
