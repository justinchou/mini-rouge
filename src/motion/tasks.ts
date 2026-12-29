import { Body, ramp, pulse, plant, foot, face, curl, sin, cos, PI } from './body'

// 右肩蓄势与落点、横向偏角、俯身、支撑手。角度单位为度，负的俯身表示后仰承力。
export type Tool =
  | 'line'
  | 'loop'
  | 'hook'
  | 'rod'
  | 'hammer'
  | 'plate'
  | 'lamp'
  | 'flag'
  | 'bell'
  | 'book'
  | 'shield'
  | 'staff'
  | 'hand'
type Task = [tool: Tool, draw: number, reach: number, sweep: number, bend: number, support: number]
export const tasks: Record<string, Task> = {
  press: ['plate', 82, 31, 21, 38, 34],
  lever: ['hand', 132, 105, 16, 17, 68],
  pull: ['line', 93, 29, -8, -16, 56],
  clamp: ['hook', 125, 49, 16, 32, 58],
  steady: ['shield', 88, 38, 31, 26, 64],
  anchor: ['line', 112, 22, -26, -19, 48],
  observe: ['hand', 26, 104, 25, -8, 8],
  bell: ['bell', 25, 97, 12, -7, 25],
  lamp: ['lamp', 22, 138, 8, -9, 48],
  mirror: ['flag', 50, 121, -43, -3, 66],
  mist: ['staff', 39, 106, 3, -14, 93],
  prism: ['staff', 113, 52, 43, 13, 118],
  slacken: ['line', 36, 95, -15, 11, 77],
  cutSail: ['rod', 44, 113, -34, 13, 103],
  loosen: ['line', 17, 83, 29, 8, 36],
  ring: ['loop', 17, 91, -15, 6, 47],
  rail: ['rod', 95, 19, 23, 44, 32],
  pawl: ['hook', 86, 37, -31, 24, 42],
  dock: ['line', 66, 24, 18, -9, 21],
  branch: ['rod', 52, 147, -12, -14, 106],
  haul: ['line', 121, 37, 16, -21, 69],
  brace: ['line', 37, 88, 13, 21, 77],
  cog: ['hook', 34, 77, 31, 24, 36],
  lure: ['flag', 136, 47, -70, 6, 118],
  stake: ['rod', 18, 58, 26, 38, 51],
  hammer: ['hammer', 153, 43, 13, 34, 18],
  foot: ['rod', 97, 27, -34, 36, 46],
  shade: ['lamp', 55, 63, 28, 18, 83],
  lift: ['line', 26, 128, 17, -11, 114],
  beam: ['flag', 19, 124, -14, -20, 128],
  fork: ['rod', 28, 114, -22, -8, 89],
  drain: ['rod', 49, 94, 56, 14, 35],
  upper: ['rod', 137, 99, -36, 2, 112],
  lower: ['rod', 70, 19, 39, 40, 32],
  borrow: ['rod', 48, 96, -42, -13, 42],
  plug: ['plate', 43, 74, 13, 28, 76],
  tow: ['flag', 65, 92, -46, 2, 83],
  inspect: ['book', 16, 65, 24, 19, 67],
  prop: ['rod', 30, 139, 3, -8, 95],
  detach: ['line', 105, 36, -57, -5, 88],
  slot: ['rod', 67, 39, 13, 29, 91],
  lockAxis: ['hook', 115, 34, 9, 44, 80],
  crank: ['rod', 32, 76, 12, 8, 98],
  mold: ['hammer', 86, 18, 31, 32, 29],
  relax: ['rod', 126, 81, -13, 14, 84],
  wait: ['hand', 85, 17, -42, -3, 14],
  fake: ['plate', 122, 39, 24, 23, 42],
  seal: ['plate', 16, 74, 24, 7, 76],
  door: ['shield', 34, 82, 26, 27, 84],
  flame: ['lamp', 21, 57, 35, 14, 72],
  buckle: ['hook', 74, 45, 31, 21, 47],
  launch: ['line', 29, 106, -51, 16, 39],
  report: ['flag', 13, 146, -11, -5, 103],
  reply: ['flag', 149, 64, 21, 7, 66],
  handover: ['plate', 18, 97, 31, 4, 97],
  send: ['rod', 15, 95, 9, 18, 84],
  build: ['hammer', 133, 35, 7, 42, 29],
  bags: ['plate', 76, 23, 28, 42, 22],
  tension: ['line', 93, 31, 19, -23, 36],
  push: ['rod', 25, 88, -13, 23, 67],
  ask: ['bell', 17, 114, 11, -17, 34],
  collect: ['book', 92, 41, 22, 23, 63],
  open: ['line', 133, 43, 27, -23, 98],
  lead: ['flag', 43, 127, -58, 5, 21],
  follow: ['flag', 87, 49, 50, 16, 76],
  close: ['line', 77, 118, 16, 17, 125],
  isolate: ['plate', 85, 55, -47, 17, 48],
  flow: ['rod', 28, 105, 37, -11, 88],
  pick: ['hook', 29, 85, -18, 9, 34],
  nextTide: ['hand', 107, 41, 34, 18, 41],
  mute: ['rod', 119, 21, 19, 36, 36],
  wing: ['shield', 47, 121, -28, -11, 118],
  shield: ['shield', 72, 93, 15, 15, 106],
  cut: ['hook', 112, 38, -49, 17, 45],
  light: ['lamp', 32, 111, -6, -19, 101],
  flag: ['flag', 38, 115, 17, 8, 65],
  block: ['shield', 69, 48, 36, 31, 74],
  shovel: ['rod', 94, 32, -59, 47, 33],
  warm: ['lamp', 68, 37, 26, 22, 39],
  badge: ['plate', 44, 83, 15, 6, 24],
  tail: ['line', 55, 27, 31, 42, 28],
  loop: ['loop', 29, 114, 6, -9, 81],
  reel: ['flag', 118, 53, 38, 8, 18],
  pass: ['loop', 68, 89, 23, 7, 76],
  pad: ['plate', 24, 51, 32, 35, 54],
  deflect: ['shield', 28, 92, -39, 4, 97]
}

export function operate(body: Body, key: string, p: number, object = '') {
  const [tool, from, to, side, lean, left] = tasks[key]
  const b = body.sample('Idle', 0)
  const degree = PI / 180
  const load = pulse(p, 0, 0.28, 0.35, 0.56),
    act = pulse(p, 0.295, 0.56, 0.68, 0.99),
    hold = pulse(p, 0.01, 0.27, 0.68, 0.99)
  const height =
    object === 'high' || object === 'long' ? 24 : object === 'short' || object === 'low' ? -24 : 0
  const yaw = ['west', 'bow', 'early'].includes(object)
    ? -1
    : ['east', 'stern', 'late', 'south'].includes(object)
      ? 1
      : 0
  const angle = 2 * PI * ramp(p, 0.19, 0.76)
  const circle = key === 'crank' || key === 'relax' || key === 'cog'
  const arc = circle ? sin(angle) * 27 : key === 'bell' || key === 'ask' ? sin(p * PI * 6) * 14 : 0
  const bodyTurn = degree * (-side * 0.37 * load + (side * 0.4 + yaw * 17) * act)
  b.Torso.rotation.set(degree * (lean * act - 6 * load), bodyTurn, degree * yaw * 7 * act)
  b.Head.rotation.set(degree * ((lean > 20 ? -8 : 4) * act - height * 0.45 * hold), -0.54 * bodyTurn, 0)
  b.Cape.rotation.x += 0.32 * load + degree * lean * 0.19 * act
  b.ArmR.rotation.set(
    -degree * (from * load + (to + height) * act + arc * hold),
    degree * (side * act + (circle ? 24 * cos(angle) * hold : 0)),
    -0.18 * load
  )
  b.ElbowR.rotation.x = -0.67 * load - 0.22 * act
  b.GripR.rotation.x = degree * (from * 0.62 * load + (to * 0.66 + height) * act)
  b.ArmL.rotation.set(-degree * (left + height * 0.5) * hold, -0.34 * hold, 0.16 * load)
  b.ElbowL.rotation.x = -0.29 * hold
  b.GripL.rotation.x = degree * left * 0.83 * hold
  const both = tool === 'staff' || (tool === 'shield' && body.look.kind === 'hero')
  body.weapons(both, false)
  if (body.look.kind !== 'hero') curl(b, 'R', tool === 'hand' ? 0.14 * hold : hold)
  if (tool === 'flag') b.GripR.rotation.z = sin(PI * p * 3) * 0.48 * hold
  if (tool === 'shield') b.GripL.rotation.x += 0.35 * act
  if (key === 'observe') b.ElbowR.rotation.x -= 0.58 * act
  face(b, p, 0.75 * yaw, 0.8 * act)
  const stamp = key === 'foot' || key === 'press' || key === 'anchor'
  plant(
    b,
    0.548 - (0.04 + Math.max(0, lean) * 0.0025) * act,
    foot(0.012 + 0.116 * hold),
    foot(
      0.012 + (stamp ? 0.185 : -0.077) * hold,
      stamp ? 0.128 * load : 0,
      stamp ? -0.12 * load : 0.18 * hold
    )
  )
}
