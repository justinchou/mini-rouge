import * as T from 'three'
import { Clay, TAU, type V } from '../clay'
import { type Garden, pine, path, distance } from '../land'
import { brass, bronze, rimGold, iron, ink, oak, paper, motion, part, cable, gear } from '../workshop'
import { flag } from './ridgeCart'

const snow = 0xe0e7f1
export function valley(g: Garden) {
  g.scene.fog = new T.FogExp2(0x9eb5d0, 0.031)
  const sun = g.scene.getObjectByName('Key') as T.DirectionalLight
  sun.position.set(-6, 7, 2)
  sun.color.set(0xffdbaf)
  sun.intensity = 1.55
  const rim = g.scene.getObjectByName('Rim') as T.DirectionalLight
  rim.color.set(0xaddcff)
  rim.intensity = 1.68
  const sky = g.scene.getObjectByName('Sky') as T.HemisphereLight
  sky.color.set(0xc9dcff)
  sky.groundColor.set(0x8ca3c4)
  sky.intensity = 1.4
  g.scene.getObjectByName('Motes')!.visible = false
  const b = g.land
  for (const d of [-1, 1]) {
    for (let i = 0; i < 37; i++) {
      const x = (i - 18) * 1.26,
        z = -22 - g.rand() * 10,
        h = 2.1 + g.rand() * 5
      b.rock(0x6482a4, [x, h - 4, z], [4.24, h + 4, 4.61])
      b.rock(0xb3cddc, [x, h * 1.64, z], [3.54, h * 0.41, 3.6])
      const s = 1 + g.rand() * 2.32,
        a = d * (14.1 + g.rand() * 6),
        t = i - 19
      b.rock(0x697d97, [a, s * 0.21, t], [s, s * 1.24, s])
      b.bud(snow, [a, s * 1.22, t], [s * 0.92, s * 0.46, s])
      if (i % 2 === 0) pine(g, a, t, s * 2.1, s * 1.22)
      if (d === 1 && i % 2) pine(g, x, -17 - g.rand() * 3, 3 + g.rand() * 5)
    }
  }
  const n = 195,
    flakes = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(n * 3), 3)
  flakes.setAttribute('position', pos)
  const specks = new T.Points(
    flakes,
    new T.PointsMaterial({
      color: 0xe4f3fd,
      size: 0.059,
      transparent: true,
      opacity: 0.76,
      depthWrite: false
    })
  )
  g.scene.add(specks)
  const winds = Array.from({ length: n }, () => [g.rand(), g.rand(), g.rand()])
  g.ticks.push((t) => {
    winds.forEach(([a, b, c], i) =>
      pos.setXYZ(
        i,
        ((a + t * (b + 0.7) * 0.051) % 1) * 32 - 16,
        8 - ((b * 8 + t * (0.69 + c)) % 9),
        c * 34 - 17 + Math.sin(t + i) * 0.25
      )
    )
    pos.needsUpdate = true
  })
}

export function snowpack(g: Garden, zMin: number, zMax: number) {
  const b = g.land
  const roads = [
    path(1.28, [-6, 9], [-4, 12], [-1, 13], [3, 12.5], [8, 11], [11, 11]),
    path(1.52, [0, 15], [0, 4], [0, -9], [3, -15]),
    path(1.05, [-5, 9], [-4, 3], [7, 3], [9, 7]),
    path(1.07, [-12, -12], [-7, -9], [-2, -9], [8, -12], [13, -14]),
    path(0.86, [-1, -9], [-4, -16]),
    path(1, [-6, 8], [-8, 4], [-12, 4])
  ]
  const floor = new T.PlaneGeometry(31, zMax - zMin, 74, Math.ceil((zMax - zMin) * 2.45))
  floor.rotateX(-Math.PI / 2)
  floor.translate(0, 0, (zMin + zMax) / 2)
  const pos = floor.getAttribute('position')
  const colors: number[] = []
  const ice = new T.Color(0xd2dfea),
    track = new T.Color(0x8797ad)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const d = distance(x, z, roads) + Math.sin(z * 2.278 + x) * 0.146 + g.rand() * 0.18
    const c = track
      .clone()
      .lerp(ice, T.MathUtils.smoothstep(d, 0.52, 1.75))
      .multiplyScalar(0.87 + g.rand() * 0.14 + Math.sin(x * 0.88 - z * 0.39) * 0.081)
    colors.push(c.r, c.g, c.b)
  }
  floor.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.Mesh(floor, new T.MeshLambertMaterial({ vertexColors: true }))
  mesh.name = 'Terrain'
  g.scene.add(mesh)
  for (let i = 0; i < 380; i++) {
    const x = g.rand() * 29 - 14.5,
      z = zMin + g.rand() * (zMax - zMin)
    if (
      distance(x, z, roads) < 1.08 ||
      (z > 0 && ((z < 7.821 && x > -6.861 && x < -0.289) || (zMax === 15 && Math.abs(z) < 4.22)))
    )
      continue
    const radius = 0.15 + g.rand() * 0.365
    b.bud(
      g.pick([0xe1f1fd, 0xc1d4e0, 0xd4dee9]),
      [x, 0.003, z],
      [radius, 0.038 + g.rand() * 0.064, radius * 0.76]
    )
    if (i % 6 === 0)
      for (let j = -1; j <= 1; j++)
        b.bud(0x6b7981, [x + 0.074 * j, 0.091, z], [0.039, 0.199, 0.062], [0, 0, j * -0.42])
  }
}

export function lodge(g: Garden, p: V, angle: number, scale: number, lit = true) {
  const b = g.land,
    light = new Clay()
  b.at(p, angle, scale, () => {
    b.box(0x50363c, [0, 1.485, 0], [4.4, 3, 3.47])
    for (const d of [-1, 1]) {
      b.tri(oak, [-2.2, 2.95, d * 1.743], [2.2, 2.95, d * 1.743], [0, 5.36, d * 1.743])
      for (let i = 0; i < 10; i++) {
        b.bar(
          i % 2 ? 0x754739 : 0x905a40,
          [-2.42, 0.151 + i * 0.292, d * 1.701],
          [2.42, 0.151 + i * 0.292, d * 1.701],
          0.174,
          0.174,
          8
        )
        b.bar(oak, [d * 2.107, 0.29 + i * 0.296, -1.944], [d * 2.107, 0.29 + i * 0.296, 1.944], 0.17, 0.17, 8)
      }
      for (const y of [0, 0.19]) {
        b.box(y ? snow : 0x393a4e, [1.36 * d, 3.97 + y, 0], [4.18, 0.237, 4.35], [0, 0, -0.805 * d])
        b.beam(y ? 0xa63d2f : 0x723d34, [d * 2.833, 2.46 + y, 2.17], [0, 5.44 + y, 2.17], 0.186)
      }
      for (let j = 0; j < 11; j++) {
        b.bud(0xf3f6f3, [d * 2.706, 2.807, -2.1 + j * 0.415], [0.332, 0.234, 0.376])
        const h = 0.125 + g.rand() * 0.7
        b.bar(
          0xa3cedb,
          [d * 2.644, 2.46, 2.03 - j * 0.437],
          [d * 2.644, 2.46 - h, 2.03 - j * 0.437],
          0.069,
          0.007,
          6
        )
      }
      b.box(ink, [d * 1.256, 1.6, 1.86], [1.197, 1.534, 0.08])
      b.box(brass, [d * 1.256, 1.61, 1.94], [1.078, 0.066, 0.07])
      b.box(oak, [d * 1.256, 1.61, 1.94], [0.078, 1.451, 0.07])
      b.box(0x8d322e, [d * 1.256, 0.829, 2], [1.398, 0.191, 0.406])
      b.bud(snow, [d * 1.256, 0.957, 2.08], [0.721, 0.096, 0.172])
    }
    b.box(0xb13b2c, [0, 1.132, 1.9], [1.132, 2.26, 0.12])
    b.box(brass, [0, 1.912, 2], [1.27, 0.106, 0.078])
    b.ball(rimGold, [0.34, 1.08, 2], [0.068, 0.074, 0.078])
    b.box(iron, [1.42, 4.17, -1.02], [0.69, 2.81, 0.686])
    for (let k = 0; k < 4; k++) b.box(0x6c4c4d, [1.42, 4.86 + k * 0.23, -1.02], [0.724, 0.215, 0.731])
    b.box(snow, [1.42, 5.785, -1.02], [0.753, 0.16, 0.846])
    b.ring(brass, [0, 3.705, 1.829], 0.54, 0.072)
  })
  light.at(p, angle, scale, () => {
    for (const d of [-1, 1]) light.box(0xffb55c, [d * 1.256, 1.6, 1.914], [1.026, 1.34, 0.035])
    light.cylinder(0xffd784, [0, 3.705, 1.824], 0.484, 0.484, 0.028, 12, [1.571, 0, 0])
  })
  const glass = light.mesh(true)
  const glow = g.glow(
    [p[0] + 1.84 * Math.sin(angle) * scale, p[1] + 1.78 * scale, p[2] + 2.04 * Math.cos(angle) * scale],
    5.3 * scale,
    0.53
  )
  g.scene.add(glass)
  g.shade.put(p[0], p[2], scale * 4.247, scale * 3.87, 0x101529, 0.972, 0.033)
  for (let j = -3; j <= 3; j++) {
    const x = p[0] + scale * (0.727 * j * Math.cos(angle) + 1.938 * Math.sin(angle))
    const z = p[2] + scale * (-0.727 * j * Math.sin(angle) + 1.938 * Math.cos(angle))
    g.shade.put(x, z, 1.271, 1.17, 0x14192f, 0.777, 0.041)
    if (Math.abs(j) > 1) b.bud(snow, [x, 0.039, z], [0.746, 0.148 + g.rand() * 0.253, 0.609])
  }
  const lamp = (on: boolean) => {
    glass.material.color.set(on ? 0xffffff : 0x25324f)
    glow.visible = on
  }
  lamp(lit)
  return lamp
}

export function chasm(g: Garden) {
  const b = g.land
  b.box(0x394a69, [0, -6.77, -2.5], [46, 0.336, 12])
  for (const d of [-1, 1]) {
    const z = d === 1 ? 0 : -5
    b.box(0x687c96, [0, -3.41, z + d * 2.531], [31, 6.774, 5.042])
    for (let i = -17; i <= 17; i++) {
      const x = i * 0.862
      const h = 3.67 + g.rand() * 2.43
      b.rock(0x51647c, [x, -h * 0.61, z], [0.923, h * 0.61, 0.706])
      b.bud(0xd7dfeb, [x, -0.081, z], [0.867, 0.179, 0.594])
      b.bar(0xb5d4e5, [x, -0.192, z - d * 0.377], [x, -1.314 - g.rand(), z - d * 0.485], 0.139, 0.016)
    }
    const base = z - d * 0.58
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 3; k++) {
        b.box(
          j % 2 ? 0x8d919c : 0x778294,
          [-8.21 + (k - 1) * 0.919, -0.41 - j * 0.744, base],
          [0.904, 0.729, 1.62],
          undefined,
          0.266
        )
      }
    }
    for (let k = 0; k < 3; k++) {
      b.box(0xc9d5df, [-8.21 + (k - 1) * 0.935, -0.125, base - d * 0.194 * g.rand()], [0.921, 0.287, 1.94])
      b.rock(0x788497, [-8.21 + (k - 1) * 0.861, -0.608, base - d * 1.02], [0.61, 0.419, 0.596])
    }
    for (const x of [-1.47, 1.47]) {
      b.box(0x747582, [x, 0.101, z], [0.638, 0.76, 0.647])
      b.cylinder(oak, [x, 1.687, z], 0.154, 0.208, 2.78)
      b.cylinder(brass, [x, 2.89, z], 0.228, 0.217, 0.154)
      b.ring(rimGold, [x, 2.463, z + d * 0.221], 0.196, 0.041)
    }
  }
  const gate = part(g, 'RaisedDeck', [0, 0, 0.138], (b) => {
    for (let i = 0; i < 13; i++) {
      const z = -0.201 - i * 0.402
      if (i < 5 || i > 7) b.box(i % 2 ? oak : 0xaf683c, [0, -0.086, z], [2.56, 0.17, 0.382])
      for (const d of [-1, 1]) b.cylinder(brass, [d * 1.063, 0.011, z], 0.037, 0.048, 0.029, 6)
    }
    for (const d of [-1, 1]) {
      b.box(iron, [d * 1.129, -0.249, -2.61], [0.199, 0.244, 5.26])
      for (let j = 0; j <= 4; j++) b.cylinder(bronze, [d * 1.25, 0.33, -j * 1.28], 0.064, 0.093, 0.975)
      cable(b, [d * 1.25, 0.786, 0], [d * 1.25, 0.786, -5.11], 0.049, 0.302, 27)
    }
  })
  const repair = part(g, 'BridgeRepair', [0, 0, 0], (b) => {
    for (let j = 0; j < 3; j++) b.box(0xd49156, [0, -0.086, -2.211 - j * 0.402], [2.56, 0.17, 0.382])
  })
  gate.add(repair)
  gate.rotation.x = 1.105
  const wheel = part(g, 'Winch', [1.52, 1.063, 0.427], (b) => gear(b, 0, 0, 0, 0.694))
  const pull = part(g, 'LoadCable', [1.47, 2.46, 0.22], (b) =>
    cable(b, [0, 0, 0], [0, 0, -5.57], 0.076, 0.17, 31)
  )
  const guide = part(g, 'PilotLine', [1.47, 2.46, 0.22], (b) =>
    b.bar(0xffdf9a, [0, 0, 0], [0, 0, -5.57], 0.02)
  )
  const arrow = part(g, 'TowArrow', [1.47, 2.46, 0.21], (b) => {
    b.bar(iron, [0, 0, -0.171], [0, 0, 0.803], 0.03)
    b.bar(rimGold, [0, 0, 0.06], [0, 0, -0.22], 0.091, 0.004)
    for (const d of [-1, 1]) b.bud(0xb33932, [d * 0.041, 0, 0.707], [0.063, 0.032, 0.183], [0, d * 0.26, 0])
  })
  const shield = part(g, 'Shield', [1.47, 0.913, 0.794], (b) => {
    b.cylinder(0x1b6371, [0, 0, 0], 0.666, 0.69, 0.131, 14, [1.57, 0, 0])
    b.ring(brass, [0, 0, 0.041], 0.634, 0.044)
    b.ring(brass, [0, 0, 0.061], 0.323, 0.044)
    b.bud(rimGold, [0, 0, 0.106], [0.177, 0.177, 0.098])
    cable(b, [0, 1.55, -0.546], [0, 0.261, 0.113], 0.058, 0.017, 12)
  })
  const film = motion(g, 1.41, (value) => {
    const travel = Math.min(1, value * 2.7)
    const load = Math.max(0, (value - 0.385) / 0.615)
    guide.visible = value > 0 && value < 1
    guide.scale.z = travel
    arrow.position.z = 0.216 - travel * 5.962
    arrow.position.y = 2.46 + Math.sin(travel * Math.PI) * 0.33
    arrow.visible = travel > 0 && travel < 1
    pull.scale.z = load
    pull.visible = load > 0
  })
  const lower = motion(g, 1.06, (t) => {
    gate.rotation.x =
      1.105 * (1 - Math.min(1, t * 1.24)) + (t > 0.807 && t < 1 ? 0.056 * Math.sin((t - 0.807) * 16) : 0)
    wheel.rotation.z = t * TAU * 1.48
  })
  const north = flag(g, [-2.04, 0, -5.6])
  const lantern = part(
    g,
    'NorthLamp',
    [-1.473, 3.21, -5],
    (b) => b.cylinder(0xffd972, [0, 0, 0], 0.201, 0.153, 0.49, 8),
    true
  )
  const halo = g.glow([-1.473, 3.24, -4.83], 4.21, 0.86)
  const cabin = lodge(g, [-7.81, 0, -10.582], 0.136, 0.861, false)
  const amber = new T.PointLight(0xffb747, 0, 5)
  amber.position.set(-1.49, 2.86, -4.81)
  g.scene.add(amber)
  g.sync.push((s, before) => {
    const f = s.flags
    cabin(!!f.ridgeBell)
    north.rotation.z = f.ridgeSignal ? 0.35 : f.ridgeBell ? 0 : -0.89
    lantern.visible = halo.visible = !!f.ridgeBell
    amber.intensity = f.ridgeBell ? 5 : 0
    film(Number(!!f.ridgeArrow), !!before)
    lower(Number(!!f.ridgeBridge), !!before)
    shield.visible = !!f.ridgeAnchor
    repair.visible = !!f.ridgeRivets
  })
}

export function settlement(g: Garden) {
  const b = g.land
  // 两岸的轮迹在桥前收窄，沿台阶走的脚印只有一行。
  for (const [x, z, u, v] of [
    [4.46, 13.66, 11.94, 10.753],
    [-9, -6.279, -2.6, -6.7],
    [-2.6, -6.7, -0.14, -8.41],
    [-0.14, -8.41, 5.814, -12.434]
  ]) {
    const length = Math.hypot(u - x, v - z),
      n = Math.ceil(length * 4)
    b.at([x, 0, z], Math.atan2(u - x, v - z), 1, () => {
      for (const d of [-1, 1]) {
        b.box(0x657287, [d * 0.671, 0.014, length / 2], [0.11, 0.012, length])
        b.box(0xeefaff, [d * 0.601, 0.018, length / 2], [0.042, 0.021, length])
        for (let i = 0; i < n; i++)
          b.box(0x91a4bf, [d * 0.67, 0.027, (i * length) / n], [0.116, 0.018, 0.061], [0, -0.245 * d, 0])
      }
    })
  }
  for (const [x, z, u, v] of [
    [-9.41, 14.28, -4.411, 12.629],
    [9.571, 6.784, 6.32, 3.81],
    [-10.98, 3.79, -7.131, 7.61],
    [-4.681, -7.514, -2.278, -10.73],
    [3.024, -8.427, 8.134, -8.944]
  ]) {
    const length = Math.hypot(u - x, v - z)
    b.at([x, 0, z], Math.atan2(u - x, v - z), 1, () => {
      for (let j = 0; j < length * 2.441; j++) {
        const a = j % 2 ? 0.118 : -0.118,
          r = j * 0.41
        b.bud(0x60778e, [a, 0.021, r], [0.091, 0.016, 0.132])
        b.box(0x526682, [a, 0.014, r - 0.128], [0.107, 0.017, 0.079])
        b.bud(0xdfedf5, [a - 0.023, 0.017, r + 0.123], [0.092, 0.034, 0.062])
      }
    })
  }
  for (const [x, z, r] of [
    [-10.83, 10.51, 1.2],
    [10.938, 14.444, 1.544],
    [-8.832, 15.691, 1.63],
    [-1.4, 11.1, 0.77],
    [-11.21, 7.29, 0.936],
    [11.34, 6.312, 1.038],
    [8.922, 0.671, 0.519],
    [-4.379, -5.23, 0.686],
    [11.64, -7.48, 0.883],
    [-10.832, -13.626, 1.162]
  ]) {
    for (let i = 0; i < 10; i++) {
      const size = r * (0.221 + g.rand() * 0.593)
      b.rock(
        i % 4 ? snow : 0x657a95,
        [x + (g.rand() - 0.5) * 2 * r, 0.026, z + (g.rand() - 0.5) * r],
        [1.44 * size, 0.68 * size, size]
      )
    }
    g.shade.put(x, z, r * 2.271, r * 1.673, 0x253044, 0.842, 0.031)
  }
  // 木棚的前檐始终朝向走道，两侧堆木料，南缘留出拍摄铃盘和工棚的空间。
  for (const [x, z, a] of [
    [-10.317, 10.813, 1.41],
    [10.899, 6.624, -1.157],
    [7.523, -10.026, -0.163],
    [-10.83, -14.984, 0.13]
  ]) {
    b.at([x, 0, z], a, 1, () => {
      for (const d of [-1, 1]) {
        for (const side of [-1, 1]) b.box(oak, [d * 1.136, 0.991, side * 0.534], [0.142, 1.976, 0.151])
        b.beam(ink, [d * 1.136, 1.304, 0.552], [d * 0.489, 1.908, 0.552], 0.129)
      }
      b.box(ink, [0, 1.957, 0], [2.983, 0.141, 1.737], [0.173, 0, 0])
      for (let i = -6; i <= 6; i++)
        b.box(i % 2 ? 0xa84232 : 0x89332c, [i * 0.219, 2.052, 0], [0.211, 0.083, 1.773], [0.173, 0, 0])
      for (let i = -4; i <= 4; i++)
        b.bud(snow, [i * 0.319, 2.144, -0.223 + g.rand() * 0.254], [0.421, 0.141, 0.716], [0.173, 0, 0])
      for (let i = 0; i < 5; i++)
        for (let j = -2; j <= 2; j++) {
          const dx = j * 0.382 + (i % 2) * 0.092,
            y = 0.182 + i * 0.32
          b.bar(i % 2 ? 0x754336 : 0x916145, [dx, y, -0.624], [dx, y, 0.633], 0.188, 0.182, 8)
          b.cylinder(0xcb9868, [dx, y, 0.647], 0.142, 0.154, 0.047, 8, [1.571, 0, 0])
        }
    })
    g.block(x, z, 0.814, 0.742)
    g.shade.put(x, z, 1.944, 1.64, 0x101526, 0.913, 0.037)
    const lamp: V = [x + Math.sin(a), 1.693, z + Math.cos(a)]
    g.lit.cylinder(0xffca69, lamp, 0.097, 0.128, 0.319, 6)
    g.glow(lamp, 1.726, 0.661)
    g.light.put(lamp[0], lamp[2], 1.933, 1.617, 0xf59852, 0.406, 0.045)
  }
  for (const [x, z, h] of [
    [-6.339, 4.23, 0.483],
    [-3.762, 6.714, 0.62],
    [-7.568, 2.415, 0.699],
    [6.236, 7.21, 0.521],
    [4.095, -11.521, 0.593]
  ]) {
    b.cylinder(0x7a4832, [x, h, z], 0.418, 0.439, h * 2, 10)
    for (const y of [0.181, h * 1.746]) b.cylinder(iron, [x, y, z], 0.454, 0.451, 0.084, 10)
    b.cylinder(oak, [x, 2 * h, z], 0.38, 0.391, 0.051, 10)
    g.block(x, z, 0.512)
    g.shade.put(x, z, 0.953, 0.887, 0x171521, 0.939, 0.032)
  }
  for (let i = 0; i < 3; i++)
    for (const d of [-1, 1]) {
      const x = 5.13 + d * 1.221
      b.box(ink, [x, 0.856, 3.72], [0.129, 1.713, 0.131])
      b.bar(i === 1 ? brass : oak, [x, 0.23 + 0.62 * i, 3.713], [x, 0.27 + 0.62 * i, 4.47], 0.072)
    }
  for (const d of [-1, 1]) {
    const x = -3.471 + d * 3.112
    for (const z of [1.233, 7.224]) {
      b.box(brass, [x, 1.987, z], [0.339, 0.086, 0.327])
      b.box(ink, [x, 0.259, z], [0.422, 0.492, 0.398])
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = -6.583 + 0.773 * i
    const h = 2.796 - 0.193 * Math.sin((i * Math.PI) / 8)
    b.bar(ink, [x, h, 1.172], [x + 0.773, 2.796 - 0.193 * Math.sin(((i + 1) * Math.PI) / 8), 1.172], 0.019)
    if (i === 0 || i > 6)
      b.tri(
        i === 8 ? paper : 0xa3342d,
        [x, h, 1.172],
        [x + 0.55, h - 0.04, 1.172],
        [x + 0.211, h - 0.537, 1.209]
      )
  }
}
