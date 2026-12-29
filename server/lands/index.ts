import type { GameState, Panel } from '../../shared/game'
import { landFor, type LandId } from '../../shared/lands'
import * as ridge from './ridge'
import * as harbor from './harbor'
import * as grove from './grove'
import * as salt from './salt'
import * as capital from './capital'
import * as summit from './summit'
import * as outpost from './outpost'
import * as postroad from './postroad'
import * as seabed from './seabed'

type Handler = {
  enter(s: GameState, id: string): void
  advancePanel(s: GameState, p: Panel, choice: string): void
}

const handlers: Record<LandId, Handler> = {
  ridge,
  harbor,
  grove,
  salt,
  capital,
  summit,
  outpost,
  postroad,
  seabed
}

export function landHandler(point: string) {
  const id = landFor(point)
  return id && handlers[id]
}
