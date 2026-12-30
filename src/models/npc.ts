import * as T from 'three'
import type { ActorLook } from './index'
import { Sculpt, side, sides, sin, cos, clamp } from './sculpt'
import { cast, type Persona, type Profile } from './npc/cast'
import { face, complexion } from './npc/face'
import { coat, legs, arms } from './npc/tailor'
import { gear, tools } from './npc/gear'

export const npcIds = Object.keys(cast) as Persona[]
export function isNpc(variant: string): variant is Persona {
  return Object.hasOwn(cast, variant)
}

type Rig = { id: Persona; bones: Record<string, T.Bone>; parts: Record<string, T.Object3D>; i: number }
const rigs = new WeakMap<T.Group, Rig>()

function childhood(id: string | undefined): Profile {
  const p = cast.childhood
  switch (id) {
    case 'childhood:mage':
      return { ...p, hair: 0x462545, style: '披', coat: 0x663c82 }
    case 'childhood:ranger':
      return { ...p, hair: 0x82391d, style: '短', coat: 0x43734e }
    case 'childhood:healer':
      return { ...p, hair: 0xbe642d, style: '卷', coat: 0xe5c58c }
    default:
      return p
  }
}

export function createNpc(variant: string, look?: ActorLook) {
  if (!isNpc(variant)) throw new Error('未登记人物 ' + variant)
  const id = variant,
    p = id === 'childhood' ? childhood(look?.id) : cast[id],
    i = npcIds.indexOf(id)
  const root = new T.Bone()
  root.name = 'Root'
  const m = new Sculpt(root, look?.quality === 'near')
  m.joint('Torso', 'Root', [0, 0.573, 0])
  m.joint('Head', 'Torso', [0, 1.152, 0])
  face(m, id, p, i)
  coat(m, id, p, complexion(id, i))
  legs(m, id, p)
  arms(m, id, p, complexion(id, i))
  gear(m, id, p)
  tools(m, id, p)
  const group = m.finish()
  group.name = p.name
  rigs.set(group, {
    id,
    bones: Object.fromEntries(m.bones.map((b) => [b.name, b])),
    parts: Object.fromEntries(group.children.map((b) => [b.name, b])),
    i
  })
  poseNpc(group, 'Idle', 0, 0)
  return group
}

// 肩前摆、向心角、肘角、腕旋和前脚偏移。工具和空手分开定姿。
type Rest = [number, number, number, number, number]
const posture: Record<Persona, Rest> = {
  capitalRelief: [0.401, 0.752, 0.256, 0.117, -0.141],
  summitWalker: [-0.142, 0.75, -0.253, 0.379, 0.13],
  capitalWen: [0.19, 0.544, 0, 0, 0.015],
  elder: [-0.04, 0.17, 0.83, 0.16, 0.082],
  gate: [0.292, 0.61, 0.084, 0.24, -0.138],
  shop: [0.074, 0.704, 0.646, 0.615, 0.043],
  baker: [-0.034, 0.963, -0.197, 0.71, -0.074],
  chime: [-0.12, 0.471, -0.29, 0.591, 0.066],
  childhood: [-0.29, 0.298, -0.18, 0.12, -0.046],
  ridgeCourier: [0.374, 0.662, 0.578, 0.412, 0.153],
  ridgeHe: [-0.081, 0.846, -0.168, 0.61, 0.03],
  ridgeLetter: [0.352, 0.071, 1.092, 0.133, -0.119],
  harborLan: [0.238, 0.16, 1.014, 0.246, -0.153],
  harborKwai: [-0.351, 0.611, -0.342, 0.638, 0.108],
  harborDock: [0.423, 0.935, 0.191, 0.611, -0.151],
  harborCook: [0.415, 0.85, 0.141, 0.12, 0.083],
  harborFisher: [-0.353, 0.379, 1.095, 0.277, 0.132],
  groveQing: [-0.237, 0.655, -0.496, 0.426, 0.139],
  groveCen: [0.261, 0.117, 1.124, 0.231, -0.061],
  groveElder: [-0.149, 0.895, -0.181, 0.134, 0.076],
  groveYounger: [0.272, 0.197, 1.119, 0.371, -0.098],
  groveOak: [-0.535, 0.215, -0.511, 0.117, -0.066],
  groveCoal: [0.106, 0.813, 0.309, 0.197, 0.075],
  groveTao: [-0.149, 0.346, 0.912, 0.334, -0.067],
  saltShuo: [0.286, 0.967, 0.071, 0.412, -0.181],
  saltJi: [-0.212, 0.721, -0.112, 0.445, 0.036],
  saltLiang: [-0.065, 0.827, -0.214, 0.424, 0.148],
  saltLan: [0.207, 0.163, 1.136, 0.042, -0.08],
  saltCarrier: [0.431, 0.221, 0.458, 0.161, 0.106],
  saltWell: [-0.327, 0.853, -0.33, 0.126, 0.046],
  capitalKeeper: [-0.314, 0.657, -0.487, 0.299, -0.13],
  capitalChild: [0.283, 0.113, 1.211, 0.223, 0.079],
  capitalMedic: [-0.176, 0.504, -0.063, 0.154, 0.137],
  capitalBoatman: [0.356, 0.107, 0.993, 0.234, -0.141],
  capitalDeck: [-0.182, 0.941, -0.27, 0.102, 0.092],
  capitalMoon: [0.347, 0.287, 1.142, 0.371, 0.073],
  summitReceipt: [0.128, 0.298, 1.213, 0.531, 0.151],
  outpostYu: [-0.261, 0.836, -0.304, 0.321, -0.112],
  postroadQing: [-0.25, 0.148, 0.82, 0.413, 0.135],
  seabedMan: [0.327, 0.93, 0.211, 0.679, -0.119]
}
// 用绝对时间复原一帧。战斗中从到站、换乘或撤退恢复时无需上一帧。
export function poseNpc(group: T.Group, move: string, progress: number, clock: number) {
  const rig = rigs.get(group)
  if (!rig) return
  const { id, bones: b, parts, i } = rig,
    p = cast[id],
    child = p.age === '幼'
  const t = clock * (1 + (i % 7) * 0.037) + i * 1.713,
    breath = sin(t * 2.35),
    blink = cos(t * 1.61 + 0.837) > 0.995
  const talk = move === 'Talk',
    work = move === 'Work' || move === 'Signal' || move === 'Cut' || move === 'Splice'
  const riding = move === 'Ride',
    sit = move === 'Sit' || riding,
    bed = move === 'Bed',
    walk = move === 'Walk'
  const gesture = work
    ? sin(Math.PI * clamp(progress)) * 0.42 + 0.45 - 0.36 * cos(t * 3.8)
    : talk
      ? 0.32 + 0.19 * sin(t * 3)
      : 0
  const gait = walk ? sin(clock * 8.67) : 0
  const rooted = p.tool === '杖' || p.tool === '矛'
  const shears = id === 'capitalWen' && (move === 'Cut' || move === 'Splice')
  const carry = id === 'capitalChild' && move === 'Carry'
  if (id === 'capitalChild') parts.Pot.visible = carry
  if (id === 'capitalWen') {
    parts.Pot.visible = !shears && !sit && move !== 'Empty'
    parts.Pliers.visible = shears
    parts.Weld.visible = move === 'Splice'
  }
  if (parts.Headgear) parts.Headgear.visible = !(id === 'saltLiang' && move === 'Bare')
  if (parts.RouteFlag) parts.RouteFlag.visible = riding
  if (parts.Padding) parts.Padding.visible = bed
  if (parts.Prop)
    parts.Prop.visible = !(
      (id === 'saltLiang' && move !== 'Cup') ||
      (id === 'chime' && move !== 'Recall') ||
      riding ||
      bed ||
      carry ||
      (id === 'groveTao' && sit) ||
      move === 'Empty'
    )
  const [swing, inward, bend, roll, step] = posture[id]
  const stride = sit || walk || bed ? 0 : step * 1.08
  const root = b.Root
  root.scale.setScalar(p.height)
  root.position.set(
    bed ? 0.778 * p.height : 0,
    (bed ? 0.31 : sit ? -0.422 : walk ? 0.021 * Math.abs(gait) : (cos(stride) - 1) * 0.416) * p.height,
    0
  )
  root.rotation.set(bed ? -Math.PI / 2 : 0, bed ? Math.PI / 2 : 0, 0, 'YXZ')
  const lean = bed ? 0 : sit ? 0.073 : rooted ? 0.035 : p.stance
  const cant = bed || sit || rooted || id === 'capitalWen' ? 0 : p.stance * 0.422
  const twist = bed || sit || rooted ? 0 : step * 1.44
  b.Torso.rotation.set(
    lean + 0.011 * breath + 0.041 * gesture,
    -0.037 * breath + twist + 0.097 * gait,
    cant + 0.014 * sin(t * 1.47) + 0.013 * gait
  )
  b.Head.rotation.set(
    (bed ? 0.29 : -lean * 0.6) + 0.031 * sin(t * 2.04) + 0.085 * gesture,
    0.089 * sin(0.91 * t) - twist * 0.85 + (talk ? 0.041 : 0),
    -cant + 0.029 * sin(0.88 * t)
  )
  if (move === 'Reach') {
    b.Head.rotation.x += 0.139
    b.Head.rotation.y += 0.365
  }
  if (move === 'Recall') b.Head.rotation.x += 0.132
  if (id === 'childhood') b.Head.rotation.x -= 0.407
  b.Head.scale.setScalar(child ? 1.127 : p.age === '老' ? 0.993 : 1)
  b.Jaw.rotation.x = talk ? 0.21 * (1 + sin(t * 15)) : 0
  b.Jaw.position.y = 0.076 - (talk ? 0.007 * (1 + sin(t * 16)) : 0)
  for (const s of sides) {
    const k = side(s)
    const close = bed || blink
    b['Lid' + k].position.z = close ? 0.108 : 0.22
    b['Shut' + k].position.z = close ? 0.22 : 0.108
    b['Eye' + k].position.x = 0.0043 * sin(t * 1.38)
    b['Brow' + k].rotation.z = s * (0.039 * breath + (talk ? 0.114 * sin(t * 4.72) : 0))
    const left = s === 1
    const apron = id === 'baker' || id === 'ridgeHe',
      wen = id === 'capitalWen'
    const prop = left && p.tool !== '空' && parts.Prop?.visible
    const arm = b['Arm' + k],
      elbow = b['Elbow' + k],
      grip = b['Grip' + k]
    arm.rotation.set(0, 0, 0)
    elbow.rotation.set(0, 0, 0)
    grip.rotation.set(0, 0, 0)
    if (wen) {
      b['Blade' + k].rotation.z = s * (shears ? 0.094 - 0.079 * gesture : 0)
      arm.position.z = !left && shears ? 0.027 : 0
      arm.position.x = 0.207 * p.shoulder * s + (!left && shears ? 0.042 : 0)
    }
    if ((wen && !sit && move !== 'Empty') || carry) {
      arm.rotation.y = -s * (shears ? (left ? 0.765 : 0.826) : carry ? 0.604 : 0.544)
      elbow.rotation.x = shears ? (left ? -0.173 : 0.211 - 0.221 * gesture) : 0
      if (shears && !left) grip.rotation.z = 0.085 + 0.137 * gesture
      if (shears && left) grip.rotation.x = 0.15
    } else if (bed) {
      arm.rotation.z = s * 0.032
      elbow.rotation.x = 1.258
    } else if (sit) {
      arm.rotation.set(-0.141, -s * 0.31, s * 0.033)
      elbow.rotation.x = riding ? (left ? -0.431 - 0.245 * breath : 0.12) : 0.354
      if (left && riding) grip.rotation.x = 0.504 + 0.21 * breath
    } else if (id === 'saltLiang' && move === 'Turn') {
      arm.rotation.set(-0.264, -s * 0.481, 0.117 * s)
      elbow.rotation.x = -0.121 - 0.057 * breath
      grip.rotation.z = s * 1.063
    } else if (id === 'saltJi' && move === 'Reach' && left) {
      arm.rotation.set(-0.631, -0.068, 0.219)
      elbow.rotation.x = -0.796
      grip.rotation.z = 0.536
    } else if (id === 'childhood' && !left) {
      arm.rotation.set(-0.826, 0.42, -0.113)
      elbow.rotation.x = -0.216 - 0.23 * gesture
      grip.rotation.z = -1.071
    } else if (prop) {
      const dangle =
        p.tool === '灯' || p.tool === '钟' || p.tool === '水袋' || p.tool === '绳' || p.tool === '钩'
      const offer =
        p.tool === '铜片' || p.tool === '花' || p.tool === '鸟' || p.tool === '信' || p.tool === '杯' || apron
      const lift = p.tool === '旗' ? 0.523 * gesture : rooted ? 0 : 0.196 * gesture
      arm.rotation.set(
        rooted ? -0.041 : dangle ? 0.143 : -0.112 - lift,
        offer ? -0.315 : dangle ? 0.031 : -0.086,
        rooted ? 0 : dangle ? 0.209 : apron ? 0.028 : 0.095
      )
      elbow.rotation.x = dangle ? 0.428 - lift : rooted ? -0.081 : offer ? -0.186 - lift : lift * -0.91
      grip.rotation.x = -(arm.rotation.x + elbow.rotation.x + lean)
      grip.rotation.y = move === 'Cup' ? -0.76 : 0
      grip.rotation.z = -arm.rotation.z - cant
    } else {
      const give = talk ? 0.319 + 0.32 * gesture : work ? gesture * 0.434 : 0
      arm.rotation.set(
        (walk ? 0.521 * s * gait : left ? 0.015 : swing) - give * 0.81,
        -s * (walk ? 0.072 : left ? 0.166 : inward),
        s * (0.019 + 0.031 * breath + give * 0.181)
      )
      elbow.rotation.x = (walk ? 1.053 : left ? 1.211 : bend) + 0.056 * breath - give * 0.623
      grip.rotation.set(-0.069 - 0.114 * gesture, 0, -s * (roll + 0.087 * gesture))
    }
    for (let j = 0; j < 5; j++)
      b['Tip' + j + k].rotation.y =
        shears && j > 0 ? -s * (left ? 1.192 : 0.728) : prop ? 0 : -s * (0.121 + 0.176 * gesture)
    if (id === 'ridgeLetter' && !left) {
      // 左手持旗。右手随三声铃抬起，第四格无声时松开拇指和小指。
      if (move === 'CountBeats') {
        const open = T.MathUtils.smoothstep(progress, 0.73, 0.95)
        const fold = 1 - open
        const beat = sin((Math.PI * progress * 0.85) / 0.254) ** 2
        arm.rotation.set(-1.35 - 0.4 * open + 0.12 * beat * fold, -0.58 + 0.14 * open, -0.31 - 0.32 * open)
        elbow.rotation.x = -0.47 + 0.49 * open
        grip.rotation.set(-0.29 + 0.13 * open, 0.16 - 0.11 * open, -0.47 + 0.12 * open)
        b.Finger0R.rotation.x = -1.04 + 2.26 * fold
        for (let j = 1; j < 5; j++) {
          b['Finger' + j + 'R'].rotation.set(0.35 * (j - 2), j === 4 ? 1.73 * fold : 0, 0)
          b['Tip' + j + 'R'].rotation.y = j === 4 ? 1.03 * fold : 0
        }
      } else for (let j = 0; j < 5; j++) b['Finger' + j + 'R'].rotation.set(0, 0, 0)
    }
    b['Leg' + k].rotation.set(
      sit ? -1.472 : walk ? 0.472 * s * gait : -s * stride,
      s * (sit ? 0.137 : left ? 0.065 + Math.abs(step) * 1.5 : 0.249),
      0
    )
    b['Knee' + k].rotation.x = sit ? (riding ? 1.535 : 0.179) : walk ? 0.384 * Math.max(0, s * gait) : 0
    b['Boot' + k].rotation.x = sit && !riding ? 0.488 : walk ? -0.127 * s * gait : s * stride
  }
  if (b.Pennant) b.Pennant.rotation.y = sin(t * 6.3) * 0.28
  b.Tool.rotation.y = shears ? 0.944 : 0
  b.Tool.rotation.z = id === 'ridgeLetter' ? -0.18 - 0.49 * gesture : rooted ? -0.075 : 0
}
export { npcCast, type NpcPlace } from './npc/placement'
