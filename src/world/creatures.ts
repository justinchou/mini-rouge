import * as T from 'three'
import type { Monster } from '../../shared/game'
import type { ActorLook } from '../models'
import { Rig, sample, animate, type Condition } from '../models/beasts/rig'
import { animal } from '../models/beasts/animals'
import { bird, ancient } from '../models/beasts/wings'
import { guard } from '../models/beasts/guard'
import { spirit } from '../models/beasts/spirits'
import { claw, sluice } from '../models/beasts/tide'
import { riveter, harbor, crane } from '../models/beasts/works'
import { press, gate, drum, frost } from '../models/beasts/capital'

const models = {
  rat: animal,
  boar: animal,
  armor: animal,
  wolf: animal,
  guard,
  sentinel: guard,
  watcher: spirit,
  ghost: spirit,
  snowbird: bird,
  riveter,
  bridgeGuard: guard,
  sailCrab: claw,
  winchBuoy: harbor,
  lynx: animal,
  craneArm: crane,
  pulley: crane,
  packBeast: animal,
  saltClaw: claw,
  sluiceBeast: sluice,
  echoShaft: press,
  driveBelt: press,
  sealKeeper: press,
  ferryWinch: harbor,
  tideGate: gate,
  replyDrum: drum,
  frostLamp: frost,
  bellRig: crane,
  ancient
} satisfies Record<Exclude<Monster, 'dragon'> | 'ancient', (w: Rig) => T.Group>

export function isCreature(variant: string): variant is keyof typeof models {
  return Object.hasOwn(models, variant)
}

export function createEnemy(kind: string, look?: ActorLook): T.Group {
  if (isCreature(kind)) return models[kind](new Rig(kind, look?.id ?? kind, look?.quality === 'near'))
  throw new Error('未登记的怪物 ' + kind)
}

export function poseCreature(
  g: T.Group,
  kind: string,
  move: string,
  p: number,
  clock: number,
  state?: Condition
) {
  if (isCreature(kind)) animate(g, sample(move, p, clock, state))
}
