import * as T from 'three'
import type { GameState } from '../../../../shared/game'
import { Clay, TAU, type V } from '../../clay'
import { type Garden, type Shot } from '../../land'
import { brass, bronze, rimGold, ink, oak, iron, paper, part, gear, cable } from '../../workshop'
import { light, drive, flat, sides, teal, scarlet, lamp, foot } from '../regions/craft'
import { hull } from '../regions/sea'

export const jade = 0x63ebd8,
  night = 0x193451,
  stone = 0x617986,
  ivory = 0xfce1ac

// 井壁一圈内廊留给人，外层高窗按水位依次亮起。
export function city(g: Garden, battle = false) {
  const b = g.land,
    z0 = battle ? -11 : -19
  light(g, 0x8dc9ff, 0xffd297, 0x65daec, 0x253659, 0.031, 0.93)
  g.scene.background = new T.Color(0x122044)
  for (const name of ['Horizon', 'Mountains']) g.scene.getObjectByName(name)!.visible = false
  for (let i = -16; i <= 16; i++) {
    const a = i * 0.143,
      radius = 28 + g.rand() * 4
    b.at([Math.sin(a) * radius, -8, -Math.cos(a) * radius + (battle ? 5 : 0)], -a, 1, () => {
      b.rock(0x1f2946, [0, 13, -6], [7, 23, 6], [0, i, 0])
      for (let j = 0; j < 4; j++) {
        const y = 6 + j * 5
        b.box(j % 2 ? 0x314866 : 0x253a53, [0, y, 0], [5.1, 5, 2.3])
        b.box(stone, [0, y - 1.98, 0.52], [5.1, 0.29, 2.63])
        for (let k = 0; k < 4; k++) {
          const x = (k - 1.5) * 1.04
          b.box(night, [x, y + 0.15, 1.23], [0.85, 2.75, 0.23])
          if (g.rand() > 0.46)
            b.box(g.pick([0xf5a544, 0x68d8ca, 0xffdd88]), [x, y + 0.13, 1.38], [0.42, 1.83, 0.1])
        }
      }
    })
  }
  // 带抱箍的高柱间架双层石券，向上收成井口的星象仪。
  for (let j = -4; j <= 4; j++) {
    const x = j * 4.2,
      z = z0 + Math.abs(j) * 0.58
    const h = j % 2 ? 10.4 : 13.3
    spire(b, x, z, h, 0.92)
    if (j === 4) continue
    const dz = Math.sign(j + 0.5) * 0.58
    for (let k = 0; k < 2; k++) {
      const y = 2.16 + 4.8 * k
      b.at([x + 2.1, y, z + dz * 0.5], -Math.atan(dz / 4.2), 1, () => {
        archway(b, 0, 0, 0, 2.1)
        b.box(stone, [0, 2.31, 0], [4.25, 0.36, 1.44], undefined, 0.45)
        b.box(brass, [0, 2.13, 0.722], [4.28, 0.067, 0.07])
        if (k === 0) for (let p = -2; p <= 2; p++) b.box(0x526e86, [p * 0.64, 2.69, 0], [0.34, 0.5, 0.64])
      })
    }
    for (const d of sides) b.box(bronze, [x + d * 0.55, 5, z + 0.58], [0.16, 12, 0.18])
    if (j % 2 && j < 3) cable(b, [x, 9, z], [x + 8.4, 9, z], 0.066, 2.6, 16)
  }
  for (const d of sides) {
    for (let i = 0; i < 7; i++) {
      const z = z0 + 2.8 + i * 4.6,
        x = d * 15.71
      spire(b, x, z, 5.7 + g.rand() * 6, 0.8)
      b.at([x, -0.9, z], -d * 1.57, 1, () => {
        for (let n = 0; n < 3; n++) {
          const y = n * 3.32
          b.box(0x33516b, [0, y, -1.8], [6, 3.33, 3.9])
          b.box(0x848791, [0, y + 1.48, -0.72], [6, 0.32, 3])
          for (const s of sides) {
            b.box(0x142541, [s * 1.68, y, 0.3], [1.26, 2, 0.19])
            b.box(bronze, [s * 1.68, y - 0.64, 0.67], [1.52, 0.24, 0.7])
            b.box(brass, [s * 1.68, y + 0.99, 0.6], [1.42, 0.137, 0.593])
            b.box(teal, [s * 1.68, y + 0.274, 0.45], [1, 0.091, 0.27])
            for (const k of sides) b.box(bronze, [s * 1.68 + k * 0.51, y + 0.2, 0.52], [0.133, 1.49, 0.194])
            b.bud(rimGold, [s * 1.68, y + 1.09, 0.68], [0.116, 0.222, 0.146])
            if (n === 1 && i % 2 === 0)
              for (const k of sides)
                b.bud(
                  0x458263,
                  [s * 1.68 + k * 0.417, y - 0.367, 0.81],
                  [0.211, 0.326, 0.161],
                  [0, 0, -0.63 * k]
                )
          }
        }
      })
    }
  }
  for (let n = 0; n < 3; n++) {
    const windows = part(
      g,
      '第' + (n + 1) + '排高窗',
      [0, -0.713 + n * 3.32, 0],
      (b) => {
        for (const d of sides)
          for (let i = 0; i < 7; i++) {
            const x = d * 15.178,
              z = z0 + 2.8 + i * 4.6
            b.at([x, 0, z], -d * 1.57, 1, () => {
              for (const s of sides)
                for (const k of sides)
                  b.box(
                    g.pick([0xffcc6a, 0xffe3a6, 0xffa743]),
                    [s * 1.68 + k * 0.19, 0, 0],
                    [0.311, 1.204, 0.172]
                  )
            })
          }
      },
      true
    )
    drive(
      g,
      (s) =>
        battle
          ? s.battle?.id === 'capitalEcho' || (s.battle?.field?.progress || 0) > n
          : !!s.flags.capitalLock,
      (t) => {
        windows.scale.y = t
        windows.visible = t > 0.017
      },
      0.47 + n * 0.28
    )
  }
  // 西南来光落在检修廊，真实照亮附近人物和铜边。
  for (const d of sides) {
    const candle = new T.PointLight(d > 0 ? 0x60eee4 : 0xffae4d, 17, 8.26)
    candle.position.set(5.37 * d, 3.57, battle ? -1.89 : -3.98)
    g.scene.add(candle)
    for (let i = 0; i < 5; i++) {
      const z = z0 + 3.63 + i * 5.02
      b.box(bronze, [12.518 * d, 2.747, z], [0.217, 5.491, 0.241])
      b.box(brass, [12.279 * d, 4.897, z], [0.732, 0.186, 0.313])
      b.bar(iron, [12.09 * d, 4.826, z], [12.09 * d, 4.24, z], 0.043)
      lamp(b, [12.09 * d, 3.88, z], 1.45)
      g.lit.bud(0xffda83, [12.09 * d, 3.88, z + 0.17], [0.186, 0.313, 0.172])
    }
  }
  const clock = part(g, '王城星环', [0, 8.7, z0 + 1.4], (b) => {
    orbit(b, 0, 0, 0, 5.25)
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9,
        x = Math.sin(a),
        y = Math.cos(a)
      b.bar(brass, [x * 1.45, y * 1.45, 0], [x * 4.3, y * 4.3, 0], 0.041)
      b.ring(brass, [x * 3.45, y * 3.45, 0.1], 0.51, 0.078)
      b.bud(jade, [x * 3.45, y * 3.45, 0.1], [0.25, 0.35, 0.23], [0, 0, -a])
    }
    gear(b, 0, 0, 0, 1.5)
  })
  g.ticks.push((t) => (clock.rotation.z = t * 0.037))
  g.glow([0, 8.7, z0 + 2.11], 10, 0.51, 0x38ebe0)
  for (const d of sides) {
    const x = d * 12.92
    b.bar(bronze, [x, -2, -17], [x, -2, 16], 0.38)
    for (let j = 0; j < 5; j++) {
      const z = -16 + j * 5.64
      spire(b, x, z, 3.62, 0.48)
      if (j !== 4) b.box(night, [x, 0.17, z + 2.83], [0.52, 0.44, 5.6])
      g.glow([x, 2.95, z + 0.23], 2.54, 0.56)
    }
  }
}

export function spire(b: Clay, x: number, z: number, h: number, r: number) {
  b.cylinder(0x375574, [x, h * 0.5 - 1, z], r * 0.71, r, h + 2, 8, undefined, 0.26)
  for (const [dy, w, color] of [
    [0, 1.31, night],
    [0.47, 1.2, stone],
    [0.8, 1.04, brass],
    [h - 0.88, 1.02, stone],
    [h - 0.48, 1.23, bronze],
    [h - 0.25, 1.12, rimGold]
  ]) {
    b.cylinder(color, [x, dy, z], w * r, w * r, 0.23, 8)
  }
  b.cylinder(teal, [x, h + r * 0.63, z], 0.08, 1.41 * r, 1.56 * r, 8)
  b.bud(rimGold, [x, h + r * 1.56, z], [0.18, 0.55, 0.19])
  for (const d of sides) b.box(0x72c6bb, [x + d * 0.34 * r, h * 0.53, z + 0.8 * r], [0.083, h * 0.62, 0.092])
}

export function archway(b: Clay, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 13; i++) {
    const a = ((i + 0.5) * Math.PI) / 13
    b.box(
      i === 6 ? brass : i % 2 ? stone : 0x768397,
      [x + r * Math.cos(a), y + r * Math.sin(a), z],
      [0.24 * r, (i === 6 ? 0.46 : 0.31) * r, 0.52 * r],
      [0, 0, a - Math.PI * 0.5],
      0.28
    )
    b.box(
      i % 3 === 0 ? rimGold : bronze,
      [x + 0.89 * r * Math.cos(a), y + 0.89 * r * Math.sin(a), z + 0.267 * r],
      [0.21 * r, 0.057 * r, 0.064 * r],
      [0, 0, a - Math.PI * 0.5]
    )
  }
}

// 错缝的石板、磨亮的金属镶条和嵌入地面的太阳纹。
export function pave(g: Garden, x: number, z: number, w: number, d: number, base = 0x566582) {
  const b = g.land,
    rows = Math.ceil(d / 0.94),
    cols = Math.ceil(w / 1.45)
  b.box(night, [x, -0.51, z], [w, 0.94, d])
  for (let i = 0; i < rows; i++) {
    let a = x - w * 0.5
    for (let j = 0; j < cols + (i % 2); j++) {
      const width = ((i % 2 && (!j || j === cols) ? 0.5 : 1) * w) / cols
      b.box(
        new T.Color(base).multiplyScalar(0.8 + 0.39 * g.rand()),
        [a + width * 0.5, -0.09, z + ((i + 0.5 - rows * 0.5) * d) / rows],
        [width - 0.019, 0.18, d / rows - 0.023],
        undefined,
        0.22
      )
      a += width
    }
  }
  for (const s of sides) {
    b.box(brass, [x, 0.003, z + s * (d * 0.5 - 0.19)], [w, 0.011, 0.048])
    b.box(bronze, [x + s * (w * 0.5 - 0.14), 0.003, z], [0.04, 0.011, d])
  }
}

export function orbit(b: Clay, x: number, y: number, z: number, r: number) {
  b.ring(bronze, [x, y, z], r, 0.033 * r, undefined, 48)
  b.ring(rimGold, [x, y, z + 0.04 * r], r * 0.984, 0.014 * r, undefined, 48)
  b.ring(brass, [x, y, z], r * 0.79, 0.031 * r, undefined, 48)
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48,
      u = Math.sin(a),
      v = Math.cos(a)
    b.box(
      i % 4 ? brass : rimGold,
      [x + u * r * 0.885, y + v * r * 0.885, z],
      [r * (i % 4 ? 0.017 : 0.045), r * (i % 4 ? 0.067 : 0.17), r * 0.031],
      [0, 0, -a]
    )
  }
}

export function compass(g: Garden, x: number, z: number, r: number) {
  const b = g.land
  for (const s of [1, 0.934, 0.64, 0.32])
    b.ring(s === 1 ? bronze : brass, [x, 0.003, z], r * s, 0.031, flat, 64)
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24,
      u = Math.sin(a),
      v = Math.cos(a)
    const p: V = [x + u * r * (i % 3 ? 0.72 : 0.89), 0.013, z + v * r * (i % 3 ? 0.72 : 0.89)]
    const q: V = [x + u * r * 0.24, 0.013, z + v * r * 0.24]
    for (const d of sides)
      b.tri(d > 0 ? 0xc78c47 : 0x84634f, p, q, [
        x + (u * 0.56 + v * d * 0.053) * r,
        0.013,
        z + (v * 0.56 - u * d * 0.053) * r
      ])
    b.box(rimGold, [x + u * r * 0.964, 0.013, z + v * r * 0.964], [0.056, 0.019, 0.14], [0, a, 0])
  }
}

// 岸壁反光随水位移动，细波不参与碰撞。
export function pool(g: Garden, x: number, z: number, w: number, d: number, y = -0.43) {
  const geo = new T.PlaneGeometry(w, d, Math.ceil(w * 2), Math.ceil(d * 2))
  geo.rotateX(-Math.PI / 2)
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time; varying vec3 p;
      void main(){
        p=position;
        p.y+=.031*sin(4.*p.z+time*2.)+.021*cos(2.*p.x+p.z+time);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `uniform float time; varying vec3 p;
      void main(){
        vec2 a=p.xz;
        float k=sin(5.*a.y+time*2.+sin(2.1*a.x+time))+.73*sin(9.*a.y-a.x*3.+time*2.7);
        vec3 col=mix(vec3(.018,.08,.14),vec3(.02,.34,.36),.45+.27*k);
        float ripple=sin(a.x*11.+.89*k+time*.5);
        col+=vec3(.9,.52,.13)*smoothstep(1.14,1.8,k)*smoothstep(.18,.85,ripple);
        col+=vec3(.45,.92,.86)*smoothstep(1.51,1.69,k+.1*sin(a.x*31.));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.name = '水面'
  g.scene.add(mesh)
  g.ticks.push((t) => (mat.uniforms.time.value = t))
  return mesh
}

export function palm(b: Clay, p: V, color: number, r = 1) {
  b.at(p, 0, r, () => {
    b.ball(color, [0, -0.074, 0], [0.167, 0.209, 0.037])
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.092
      b.ball(
        color,
        [x, 0.145 - (i === 3 ? 0.054 : 0), 0],
        [0.039, 0.171 - 0.023 * Math.abs(i - 1), 0.029],
        [0, 0, -x * 0.82]
      )
    }
    b.ball(color, [-0.193, -0.01, 0], [0.051, 0.135, 0.039], [0, 0, 0.62])
  })
}

export function tongs(b: Clay, p: V, weld: boolean) {
  b.at(p, 0, 1, () => {
    for (const d of sides) {
      b.beam(bronze, [d * 0.08, 0, 0.1], [-d * 0.17, 0, 0.52], 0.093)
      b.bar(ink, [-d * 0.15, 0, 0.475], [-d * 0.253, 0, d === 1 ? 0.82 : 0.699], 0.082, 0.069, 12)
      b.box(iron, [d * 0.111, 0, -0.058], [0.146, 0.115, 0.327], [0, -d * 0.22, 0])
      b.box(iron, [0.159 * d, -0.032, -0.376], [0.089, 0.088, 0.382])
      for (let j = 0; j < 4; j++) {
        if (d === 1 && j === 1) {
          if (!weld) continue
          for (const k of sides)
            b.box(0xffb447, [0.13 + k * 0.024, 0.077, -0.36], [0.076, 0.022, 0.092], [0, 0.35, 0])
        }
        b.box(
          d === 1 && j === 1 ? 0xdce8ee : 0x9ba8b5,
          [d * 0.13, 0.01, -0.269 - j * 0.091],
          [0.184, 0.111, 0.075]
        )
      }
    }
    b.cylinder(rimGold, [0, 0.048, 0.163], 0.094, 0.096, 0.086, 8)
  })
}

export function book(b: Clay, x: number, z: number, y = 0.83) {
  b.box(0x6e2723, [x, y, z], [1.42, 0.09, 0.92])
  for (const d of sides) {
    b.box(paper, [x + d * 0.343, y + 0.085, z], [0.665, 0.097, 0.81], [0, 0, d * 0.073])
    for (let i = 0; i < 6; i++)
      b.box(
        0x865239,
        [x + d * 0.32, y + 0.142, z + (i - 2.5) * 0.114],
        [i % 3 ? 0.44 : 0.31, 0.012, 0.018],
        [0, 0, d * 0.073]
      )
  }
  b.box(scarlet, [x + 0.058, y + 0.151, z + 0.24], [0.076, 0.018, 0.58])
}

export function flower(b: Clay, p: V, scale = 1) {
  b.at(p, 0, scale, () => {
    b.cylinder(0xbc542c, [0, 0.194, 0], 0.273, 0.173, 0.388)
    b.cylinder(0xea9452, [0, 0.359, 0], 0.302, 0.307, 0.086)
    b.cylinder(ink, [0, 0.407, 0], 0.255, 0.27, 0.041)
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6
      b.bud(
        i % 2 ? 0x4e9443 : 0x87ae52,
        [0.192 * Math.sin(a), 0.56, 0.192 * Math.cos(a)],
        [0.082, 0.237, 0.095],
        [0, a, -0.88]
      )
    }
    b.bar(0x448450, [0, 0.4, 0], [0.062, 0.99, 0], 0.027)
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      b.bud(
        0xffb829,
        [0.059 + 0.143 * Math.sin(a), 0.98 + 0.143 * Math.cos(a), 0],
        [0.078, 0.126, 0.037],
        [0, 0, -a]
      )
    }
    b.ball(0x8e4224, [0.059, 0.98, 0.039], [0.116, 0.115, 0.059])
  })
}

export function boat(g: Garden, x: number, z: number, scale: number, yaw = 0, freight = false) {
  const ship = part(g, '救生艇', [x, -0.36, z], (b) => {
    hull(b)
    for (const d of sides) {
      b.box(oak, [0.75 * d, 0.84, 0], [0.36, 0.09, 1.14])
      if (freight) b.box(0xae6941, [0, 1, d * 0.23], [4.38, 0.29, 0.34])
      else b.ring(brass, [0.75 * d, 1, 0.36], 0.15, 0.032)
    }
    lamp(b, [1.88, 1.28, 0.42], 0.98)
  })
  ship.rotation.y = yaw
  ship.scale.setScalar(scale)
  g.ticks.push((t) => (ship.rotation.z = 0.025 * Math.sin(1.45 * t + x)))
  return ship
}

export function beacon(g: Garden, x: number, z: number, lit: (s: GameState) => boolean, height = 1.79) {
  const b = g.land
  b.cylinder(iron, [x, height * 0.5, z], 0.083, 0.155, height)
  b.cylinder(brass, [x, height - 0.2, z], 0.216, 0.23, 0.12)
  lamp(b, [x, height, z], 1.5, night)
  const glow = g.glow([x, height, z + 0.2], 2.82, 0.73)
  const lens = part(
    g,
    '灯芯',
    [x, height, z],
    (b) => b.cylinder(0xffec8f, [0, 0, 0], 0.233, 0.254, 0.491, 8),
    true
  )
  g.sync.push((s) => (glow.visible = lens.visible = !!lit(s)))
  foot(g, x, z, 0.23)
}

export function frames(g: Garden, shots: Record<string, Shot>, prefix: string) {
  let current = ''
  g.sync.push((s, before, action) => {
    const point = s.panel?.point
    if (point !== prefix + 'Aside') current = point || ''
    else if (action?.type === 'interact') current = action.id
    else if (before?.panel && before.panel.point !== point) current = before.panel.point
  })
  return (s: GameState) =>
    shots[(s.panel?.point === prefix + 'Aside' ? current : s.panel?.point || '').slice(prefix.length)]
}
export function contact(g: Garden) {
  const hit = part(
    g,
    '环境受力',
    [0, 0.12, -3.05],
    (b) => {
      for (let i = 0; i < 17; i++) {
        const a = (i * TAU) / 17
        b.bud(
          0xffedab,
          [Math.cos(a), 0.25 + 0.38 * g.rand(), Math.sin(a)],
          [0.052, 0.19, 0.059],
          [0, a, -0.77]
        )
      }
    },
    true
  )
  hit.visible = false
  let t = 1
  g.scene.userData.contact = (skill: string) => {
    const water = [
      'wash',
      'flood',
      'wave',
      'drain',
      'flow',
      'pressure',
      'tow',
      'upper',
      'lower',
      'borrow',
      'plug',
      'lead',
      'follow',
      'open',
      'close'
    ].includes(skill)
    if (
      !water &&
      ![
        'tighten',
        'detach',
        'stamp',
        'lockAxis',
        'prop',
        'crank',
        'handover',
        'launch',
        'bash',
        'snuff',
        'shake',
        'seal',
        'crosswind',
        'rock',
        'steal',
        'cut',
        'crash',
        'unwind',
        'build',
        'chain',
        'echo'
      ].includes(skill)
    )
      return
    hit.material.color.setHex(water ? 0x74f9fa : 0xffb453)
    hit.position.x = skill === 'flood' ? 4.36 : skill === 'drain' ? -4.4 : 0
    t = 0
  }
  g.ticks.push((_, dt) => {
    if (t >= 1) return
    t = Math.min(1, t + dt / 0.49)
    hit.visible = t < 1
    hit.scale.setScalar(0.14 + t * 0.97)
    hit.position.y = 3.8 * t * (1 - t) - 0.29 * t
  })
}
