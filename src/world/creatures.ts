import * as T from 'three'
import { Clay } from './clay'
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

function villager(w: Clay, kind: string) {
  const older = kind === 'elder',
    worker = kind === 'baker',
    shop = kind === 'shop'
  const skin = 0xe8a77b,
    hair = older ? 0xd6cebf : worker ? 0xbc613a : shop ? 0x623629 : 0x512e28
  const tunic = worker ? 0x857a59 : shop ? 0x97803d : older ? 0x58477a : 0x52667a
  for (const d of [-1, 1]) {
    w.ball(0x573937, [d * 0.144, 0.147, 0.049], [0.149, 0.147, 0.219])
    w.cylinder(0x4c4145, [d * 0.144, 0.349, 0], 0.107, 0.114, 0.36)
    w.ball(tunic, [d * 0.313, 0.757, 0], [0.142, 0.258, 0.155], [0, 0, d * 0.27])
    w.ball(skin, [d * 0.379, 0.574, 0.014], [0.104, 0.131, 0.118])
  }
  w.cylinder(tunic, [0, 0.684, 0], 0.22, 0.352, 0.629, 9)
  w.cylinder(0x553536, [0, 0.678, 0], 0.295, 0.304, 0.122)
  w.cylinder(0xf0b55a, [0, 0.672, 0.307], 0.059, 0.062, 0.058, 6, [1.56, 0, 0])
  if (worker || shop) w.box(0xffe7be, [0, 0.609, 0.258], [0.42, 0.541, 0.142])
  w.ball(hair, [0, 1.36, -0.08], [0.406, 0.411, 0.381])
  w.ball(skin, [0, 1.29, 0.047], [0.398, 0.367, 0.39])
  if (older) {
    w.ball(hair, [0, 1.092, 0.266], [0.339, 0.284, 0.212])
    w.cylinder(0x6b4625, [0.433, 0.746, 0.14], 0.035, 0.039, 1.42)
    w.ball(0xf8ba44, [0.433, 1.44, 0.14], [0.091, 0.11, 0.095])
  }
  for (const d of [-1, 1]) {
    w.ball(hair, [d * 0.254, 1.479, 0.193], [0.149, 0.215, 0.136], [0, 0, d * 0.615])
    w.ball(0x351f29, [d * 0.145, 1.263, 0.403], [0.04, 0.057, 0.033])
    w.ball(0xffefd6, [d * 0.155, 1.285, 0.427], [0.014, 0.014, 0.012])
    w.ball(hair, [d * 0.149, 1.36, 0.397], [0.08, 0.021, 0.033], [0, 0, d * 0.132])
    if (older) {
      w.ball(hair, [d * 0.118, 1.116, 0.444], [0.154, 0.066, 0.069], [0, 0, -d * 0.247])
      w.ring(0xe2b351, [d * 0.147, 1.252, 0.446], 0.092, 0.012)
    }
  }
  w.ball(0xd58662, [0, 1.179, 0.422], [0.069, 0.057, 0.061])
  if (worker) {
    w.cylinder(0xffdda7, [0, 1.589, 0], 0.419, 0.409, 0.19, 12)
    for (let i = -2; i <= 2; i++)
      w.ball(0xfff0cd, [i * 0.157, 1.727 + 0.11 * Math.cos(i), 0], [0.21, 0.194, 0.386])
  } else {
    w.cylinder(tunic, [0, 1.577, 0], 0.368, 0.477, 0.19, 14)
    w.ball(tunic, [0, 1.647, 0], [0.348, 0.159, 0.35])
    w.cylinder(0xe9a05a, [0, 1.559, 0], 0.429, 0.439, 0.04, 14)
  }
}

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
  if (look) throw new Error('未登记的怪物 ' + kind)
  const g = new T.Group(),
    w = new Clay()
  villager(w, kind)
  g.add(w.mesh())
  return g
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
