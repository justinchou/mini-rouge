import * as T from 'three'
import { Clay } from './clay'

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

const quadrupeds = ['rat', 'boar', 'wolf', 'armor']
// 将造型按关节拆成独立的低面数网格，坐标仍可按同一站姿编写。
function hinge(g: T.Group, w: Clay, key: string, x: number, y: number, z: number) {
  const limb = w.mesh()
  limb.name = key
  limb.geometry.translate(-x, -y, -z)
  limb.position.set(x, y, z)
  g.add(limb)
}

function critter(g: T.Group, w: Clay, kind: string) {
  const wolf = kind === 'wolf',
    rat = kind === 'rat',
    gold = kind === 'armor'
  const fur = wolf ? 0x59738b : rat ? 0xaa8273 : gold ? 0xb46932 : 0x674b52
  const tuft = wolf ? 0x283a5b : rat ? 0x685059 : gold ? 0xf1b256 : 0x3f3347
  const muzzle = wolf ? 0xe6e0dd : rat ? 0xffcea0 : 0xc37e69
  w.ball(fur, [0, 0.69, -0.177], [0.575, 0.544, 0.759])
  hinge(g, w, 'Rib', 0, 0.69, 0)
  for (const d of [-1, 1]) {
    for (const j of [-1, 1]) {
      w.ball(tuft, [d * 0.323, 0.244, j * 0.42], [0.163, 0.23, 0.18])
      w.ball(fur, [d * 0.319, 0.363, j * 0.409], [0.198, 0.25, 0.23])
      hinge(g, w, 'Leg' + d + ':' + j, d * 0.318, 0.5, j * 0.4)
    }
  }
  w.ball(fur, [0, 0.806, 0.42], [0.59, 0.527, 0.53])
  for (const d of [-1, 1]) {
    if (rat) {
      w.ball(tuft, [d * 0.473, 1.18, 0.455], [0.266, 0.288, 0.122])
      w.ball(0xf29d88, [d * 0.473, 1.18, 0.517], [0.204, 0.218, 0.085])
    } else {
      w.cylinder(tuft, [d * 0.392, 1.293, 0.275], 0.01, 0.23, 0.478, 7, [0, 0, -d * 0.21])
      w.cylinder(muzzle, [d * 0.391, 1.269, 0.37], 0.017, 0.165, 0.348, 7, [0, 0, -d * 0.21])
    }
    w.ball(0x42232b, [d * 0.245, 0.877, 0.88], [0.085, 0.11, 0.074])
    w.ball(0xffedd3, [d * 0.245, 0.922, 0.942], [0.021, 0.027, 0.018])
    w.ball(tuft, [d * 0.25, 1.012, 0.846], [0.168, 0.044, 0.074], [0, 0.21 * d, d * 0.304])
    if (!wolf && !rat)
      w.cylinder(0xffde99, [d * 0.297, 0.578, 0.951], 0.017, 0.108, 0.364, 8, [0.22, 0, -d * 0.37])
    if (wolf) w.rock(0xebe2de, [d * 0.355, 0.693, 0.592], [0.311, 0.178, 0.283], [0, -d * 0.37, 0.14 * d])
  }
  w.ball(muzzle, [0, 0.626, 0.882], [0.294, 0.201, 0.218])
  w.ball(rat ? 0xd07377 : 0x372538, [0, 0.722, 1.055], [0.152, 0.103, 0.101])
  if (wolf) {
    w.beam(0xc43234, [-0.071, 0.528, 1.061], [0.296, 0.298, 0.915], 0.067, 0.179)
    w.beam(0xb02936, [0.296, 0.298, 0.915], [0.325, 0.182, 0.54], 0.112, 0.072)
    w.cylinder(0xd34237, [0.325, 0.222, 0.411], 0.195, 0.201, 0.118, 9)
  }
  hinge(g, w, 'Head', 0, 0.78, 0.22)
  if (rat) {
    w.bar(0xd6857d, [0, 0.53, -0.73], [0.36, 0.173, -1.19], 0.06, 0.046)
    w.bar(0xd6857d, [0.36, 0.173, -1.19], [0.791, 0.274, -1.24], 0.046, 0.017)
    hinge(g, w, 'Tail', 0, 0.56, -0.67)
    w.ball(0xe4cba8, [0, 1.25, -0.442], [0.397, 0.359, 0.368])
    w.cylinder(0xa07143, [0, 1.56, -0.442], 0.119, 0.091, 0.109)
    w.cylinder(0xffecd0, [0, 1.676, -0.442], 0.196, 0.101, 0.139)
    hinge(g, w, 'Sack', 0, 0.98, -0.4)
  } else {
    w.ball(fur, [0.255, 0.843, -0.997], [0.22, 0.4, 0.286], [-0.21, 0, -0.73])
    if (wolf) w.rock(muzzle, [0.458, 1.067, -1.039], [0.208, 0.304, 0.244], [-0.21, 0, -0.73])
    hinge(g, w, 'Tail', 0.08, 0.74, -0.78)
  }
  if (kind === 'boar') {
    for (let i = 0; i < 5; i++) {
      const h = 1.29 - 0.08 * i
      w.rock(tuft, [0, h, 0.184 - 0.192 * i], [0.148, 0.341, 0.129], [-0.61, 0, 0])
    }
    hinge(g, w, 'Mane', 0, 1.1, 0)
  }
  if (gold) {
    w.cylinder(0xffc577, [0, 1.233, 0.377], 0.276, 0.642, 0.302, 9)
    w.ring(tuft, [0, 1.087, 0.377], 0.651, 0.061, [1.57, 0, 0])
    w.rock(0x2bcec7, [0, 1.219, 0.871], [0.083, 0.13, 0.09])
    for (let i = 0; i < 3; i++) {
      const z = -0.15 - 0.25 * i
      w.rock(i % 2 === 0 ? 0xd4833a : 0xfdae4d, [0, 0.911, z], [0.689, 0.556, 0.242], [-0.36, 0, 0])
      for (const d of [-1, 1]) w.bud(tuft, [d * 0.641, 0.901, z], [0.052, 0.089, 0.077])
    }
    hinge(g, w, 'Shell', 0, 0.97, 0)
  }
}

export function createEnemy(kind: string): T.Group {
  const g = new T.Group(),
    w = new Clay()
  if (quadrupeds.includes(kind)) {
    critter(g, w, kind)
    if (kind === 'rat') g.scale.setScalar(0.795)
  } else if (['ghost', 'watcher', 'guard', 'sentinel'].includes(kind)) {
    const copper = kind === 'guard' || kind === 'sentinel'
    const armor = copper ? (kind === 'guard' ? 0xac653f : 0x567195) : kind === 'ghost' ? 0x7cafa8 : 0x917aac
    const trim = copper ? 0xe1ae67 : 0xffda8d
    w.cylinder(armor, [0, 0.884, 0], 0.33, 0.494, 0.851, 9)
    w.ring(trim, [0, 0.52, 0], 0.493, 0.036, [1.57, 0, 0])
    w.ball(0x232540, [0, 1.378, 0], [0.445, 0.458, 0.44])
    w.cylinder(armor, [0, 1.763, 0], 0.214, 0.558, 0.437, 10)
    w.cylinder(trim, [0, 1.562, 0], 0.552, 0.58, 0.112, 10)

    for (const d of [-1, 1]) {
      w.ball(0xffe587, [d * 0.158, 1.35, 0.41], [0.063, 0.098, 0.044], [0, 0, d * 0.31])
      if (copper) w.ball(0x473e49, [d * 0.244, 0.262, 0.075], [0.215, 0.259, 0.226])
    }
    hinge(g, w, 'Body', 0, 0.88, 0)
    w.ball(trim, [0, 1.983, 0], [0.139, 0.2, 0.139])
    if (!copper) w.rock(kind === 'ghost' ? 0x72faec : 0xffea6e, [0, 2.15, 0], [0.112, 0.27, 0.112])
    hinge(g, w, 'Light', 0, 1.86, 0)
    for (const d of [-1, 1]) {
      w.ball(armor, [d * 0.47, 1, 0.03], [0.197, 0.215, 0.202])
      w.rock(trim, [d * 0.51, 0.759, 0.127], [0.162, 0.149, 0.181])
      if (copper && d === 1) {
        w.cylinder(0x694632, [0.57, 1, 0.27], 0.056, 0.049, 1.83)
        w.rock(trim, [0.57, 1.92, 0.27], [0.156, 0.39, 0.139])
      } else if (copper) {
        w.cylinder(trim, [-0.499, 0.927, 0.359], 0.436, 0.436, 0.149, 10, [1.57, 0, 0])
        w.cylinder(armor, [-0.499, 0.927, 0.42], 0.367, 0.367, 0.085, 10, [1.57, 0, 0])
      }
      hinge(g, w, d > 0 ? 'Spear' : 'Shield', d * 0.41, 1.06, 0)
    }
  } else {
    villager(w, kind)
    g.add(w.mesh())
  }
  return g
}

// Ready 会在玩家思考时一直循环。攻击由同一时间线驱动，命中点固定在 0.56。
export function poseCreature(g: T.Group, kind: string, move: string, p: number, clock: number) {
  const charge = move === 'Charge',
    attack = charge || move === 'Attack'
  const ready = move === 'Ready',
    idle = move === 'Idle' || ready
  const wave = Math.sin(clock * 3 + g.id)
  const hit = move === 'Recoil' ? Math.sin(Math.PI * Math.sqrt(p)) : 0
  const wind = ready ? 0.82 + 0.14 * wave : attack ? Math.sin(Math.PI * Math.min(1, p / 0.53)) : 0
  const strike = attack ? Math.sin(Math.PI * T.MathUtils.clamp((p - 0.31) / 0.58, 0, 1)) ** 2 : 0
  const step = attack ? Math.sin(p * Math.PI * (charge ? 8 : 4)) * Math.sin(Math.PI * p) : 0
  const sway = idle ? 0.055 * wave : 0
  if (quadrupeds.includes(kind)) {
    const rat = kind === 'rat',
      wolf = kind === 'wolf',
      boar = kind === 'boar'
    const stride = wolf ? 0.88 : rat ? 0.57 : 0.36
    g.rotation.set(
      (wolf ? 0.26 : 0.14) * wind - (rat ? 0.24 : 0.04) * strike - 0.24 * hit,
      kind === 'armor' ? 0.45 * strike : 0,
      rat ? 0.17 * hit : 0
    )
    g.scale.y = (rat ? 0.795 : 1) * (1 + 0.25 * sway - (rat ? 0.24 : 0.12) * wind)
    const scrape = ready ? Math.max(0, Math.sin(clock * 9)) : 0
    for (const d of [-1, 1])
      for (const j of [-1, 1]) {
        g.getObjectByName('Leg' + d + ':' + j)!.rotation.x =
          step * stride * j * d -
          (wolf || rat ? 0.68 : 0.29) * j * strike +
          (d === 1 && j === 1 && boar ? 0.67 * scrape : 0) +
          0.27 * hit * j
      }
    g.getObjectByName('Head')!.rotation.set(
      0.27 * wind + (boar ? -0.45 : 0.14) * strike - 0.3 * hit,
      sway + 0.12 * hit,
      0
    )
    g.getObjectByName('Tail')!.rotation.set(0.25 * strike, 0.17 * Math.sin(clock * 4) + 0.65 * step, 0)
    if (rat)
      g.getObjectByName('Sack')!.rotation.set(
        -0.65 * wind + 0.42 * strike,
        0.5 * hit,
        0.45 * hit + 0.19 * step
      )
    if (boar)
      g.getObjectByName('Mane')!.rotation.x = 0.24 * wind - 0.29 * strike + 0.38 * hit * Math.sin(23 * p)
    if (kind === 'armor')
      g.getObjectByName('Shell')!.rotation.x = 0.19 * wind - 0.17 * strike + 0.21 * hit * Math.sin(15 * p)
    return
  }
  const sentinel = kind === 'sentinel',
    copper = sentinel || kind === 'guard'
  if (!copper && kind !== 'ghost' && kind !== 'watcher') return
  const spin = kind === 'watcher' && charge ? Math.PI * 2 * T.MathUtils.smoothstep(p, 0.02, 0.63) : 0
  g.position.y = copper
    ? Math.abs(step) * 0.09 - 0.13 * wind
    : 0.08 + 1.7 * sway + 0.32 * wind - 0.21 * strike
  g.rotation.set(
    -0.24 * hit + 0.13 * strike,
    spin + (copper ? -0.34 * wind + 0.51 * strike : 0),
    copper ? 0.12 * hit : (kind === 'ghost' ? 0.14 : 0.49) * (strike - wind) + 0.41 * hit
  )
  const lance = g.getObjectByName('Spear')!,
    shield = g.getObjectByName('Shield')!
  if (copper) {
    lance.rotation.set(
      (sentinel ? -0.85 : 0.32) * wind + (sentinel ? 1.96 : charge ? 0.22 : 1.5) * strike,
      0.27 * step,
      (sentinel ? 0.9 : 0.1) * strike - 0.36 * wind
    )
    shield.rotation.set(0.24 * wind - 0.82 * strike, -0.61 * hit - 0.2 * strike, 0.34 * hit)
    shield.position.z = kind === 'guard' && charge ? 0.55 * strike : 0
  } else {
    g.getObjectByName('Light')!.scale.setScalar(1 + sway - 0.81 * wind + 0.95 * strike - 0.76 * hit)
    lance.rotation.z = wind + strike + sway
    shield.rotation.z = -lance.rotation.z
  }
}
