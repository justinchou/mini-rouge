import * as T from 'three'
import { REGIONS, type Region } from '../../../../shared/journey'
import { type V, type Clay } from '../../clay'
import type { Garden } from '../../land'
import { createEnemy, poseCreature } from '../../creatures'
import { brass, bronze, rimGold, iron, part, gear, bench, motion } from '../../workshop'
import { drive, flat, sides, scarlet, teal, post, foot, reveal } from '../regions/craft'
import { beam, lens } from '../regions/sea'
import { night, stone, jade, spire, compass } from './court'

// 港口半窗、林地软环和风墙铜针。按玩家这次接力的实际次序取样。
export function relic(b: Clay, id: Region, p: V, size = 1) {
  b.at(p, 0, size, () => {
    if (id === 'harbor') {
      b.box(teal, [0, 0, 0], [0.47, 0.47, 0.062])
      b.box(rimGold, [-0.112, 0, 0.041], [0.18, 0.4, 0.039])
      b.box(brass, [0, 0, 0.07], [0.033, 0.48, 0.024])
    } else if (id === 'grove') {
      b.ring(0xe59c58, [0, -0.064, 0], 0.183, 0.052)
      b.box(scarlet, [0, 0.137, 0.054], [0.213, 0.12, 0.133])
    } else {
      b.bar(rimGold, [-0.179, -0.217, 0], [0.174, 0.22, 0], 0.056)
      b.ring(bronze, [0.157, 0.183, 0], 0.098, 0.036)
    }
  })
}

function horizon(g: Garden, battle: boolean) {
  let change = 0
  const leaving = motion(g, 3.91, (t) => (change = t))
  g.sync.push((s, prev) => leaving(s.flags.chorusAnswered ? 1 : 0, !!prev))
  for (const other of [false, true]) {
    if (other && battle) continue
    const shell = createEnemy('ancient', { id: 'ancient', kind: 'ancient', quality: 'field' })
    shell.name = other ? '回应的壳' : '山口远古生物'
    shell.scale.setScalar(other ? 2.424 : battle ? 1.51 : 3.19)
    // 远古生物由场景管理，在世界释放网格时一并清理骨架纹理。
    shell.traverse((obj) => {
      if (obj instanceof T.SkinnedMesh) obj.geometry.addEventListener('dispose', () => obj.skeleton.dispose())
    })
    g.scene.add(shell)
    g.ticks.push((t) => {
      if (other) {
        shell.visible = change > 0.03
        shell.position.set(26.48, 3.21 + Math.min(1, change * 4) * 6.3, -29.94)
        shell.rotation.y = -1.17
      } else {
        shell.position.set(
          (battle ? -2.6 : 1.47) + change * 5.03,
          (battle ? 0.45 : 1.74) + change * 1.84 + 0.16 * Math.sin(t),
          battle ? -10.28 : -21.18 - change * 2
        )
        shell.rotation.y = 0.41 + change * 0.43
      }
      poseCreature(
        shell,
        'ancient',
        change > 0 ? 'Calm' : 'Idle',
        other ? 0.36 : Math.min(1, change * 1.87),
        t
      )
    })
  }
  for (let j = -6; j <= 6; j++) {
    const x = j * 3.29,
      z = battle ? -15 : -20.32 + Math.abs(j) * 0.61,
      y = 1.37 + g.rand() * 1.51
    g.land.box(0x40344c, [x, -1.61, z], [3.31, 3.22, 3.71])
    spire(g.land, x, z, y, 0.731)
    const glow = g.glow([x, y - 0.85, z + 0.53], 3.9, 0.81, 0xffb334)
    const threshold = 0.14 + 0.84 * g.rand()
    g.ticks.push(() => (glow.visible = change >= threshold))
  }
}

export function chorus(g: Garden, battle: boolean, ferry: boolean, relays: Region[]) {
  const b = g.land
  const [first = 'harbor', second = 'grove'] = relays,
    gap = REGIONS.indexOf(first) + 1
  horizon(g, battle)
  compass(g, 0, battle ? 0 : -1.33, 3.82)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * (battle ? 4.39 : 10)
    const z = battle ? -4.44 : i === 1 ? -5 : -2
    const key = 'chorus' + ['West', 'North', 'East'][i]
    b.rock(stone, [x, 1.15, z], [0.749, 1.59, 0.541])
    b.box(night, [x, 1.56, z + 0.412], [0.922, 1.491, 0.278])
    b.box(brass, [x, 2.26, z + 0.579], [0.979, 0.127, 0.113])
    for (let k = 0; k < 4; k++) {
      b.box(
        k === gap ? teal : brass,
        [x - 0.306 + k * 0.204, 1.712, z + 0.554],
        [0.121, i === 0 ? 0.4 : k === gap ? 0.163 : 0.27, 0.113]
      )
      if ((i === 0 && k === 0) || (i === 1 && k === 0) || (i === 1 && k === 1) || (i === 2 && k === gap))
        b.box(scarlet, [x - 0.306 + k * 0.204, 1.302, z + 0.554], [0.121, 0.202, 0.112])
    }
    reveal(
      g,
      '边碑样本' + i,
      [x, 1, z + 0.61],
      (b) => b.ring(jade, [0, 0, 0], 0.162, 0.034),
      (s) => !!s.flags[key],
      true
    )
    const end: V = battle ? [0, 0.39, -3.22] : [0, 0.064, -2]
    const band = part(g, '旧带' + i, [x, 0.27, z + 0.38], (b) => {
      b.beam(0xc15d2e, [0, 0, 0], [end[0] - x, end[1] - 0.27, end[2] - z - 0.38], 0.129, 0.051)
      b.bar(brass, [0, 0.041, 0], [end[0] - x, end[1] - 0.237, end[2] - z - 0.38], 0.014)
    })
    drive(
      g,
      (s) => (battle ? (s.battle?.field?.progress || 0) > i : !!s.flags.chorusDrum),
      (t) => {
        band.scale.x = band.scale.z = 1 - t * 0.91
        band.position.y = 0.27 - t * 0.34
      }
    )
    foot(g, x, z, 0.69, 0.521)
  }
  if (battle) return
  bench(g, 0, 4, 2.63, 1.09)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.596
    b.box(night, [x, 1.17, 3.81], [0.561, 0.651, 0.134])
    if (i !== gap) {
      reveal(
        g,
        '第一棒' + i,
        [x, 1.177, 3.904],
        (b) => relic(b, first, [0, 0, 0], 0.85),
        (s) => s.puzzle.chorusRecords > 0
      )
    } else {
      reveal(
        g,
        '第二棒',
        [x, 1.177, 3.904],
        (b) => relic(b, second, [0, 0, 0], 0.85),
        (s) => !!s.flags.chorusRecords
      )
    }
  }
  // 露台的小鼓以手摇绞盘或双线读头取样，留出中间的保险杆。
  b.cylinder(bronze, [0, 0.48, 0], 0.72, 0.906, 0.92, 16)
  b.ring(brass, [0, 0.971, 0], 0.693, 0.061, flat)
  b.ring(jade, [0, 0.971, 0], 0.482, 0.019, flat)
  const safety = part(g, '代答保险', [0, 0.446, 0.864], (b) => {
    b.bar(iron, [0, 0, 0], [0, 0.66, 0], 0.053)
    b.bar(scarlet, [-0.213, 0.66, 0], [0.211, 0.66, 0], 0.091)
  })
  drive(
    g,
    (s) => !!s.flags.chorusSafety,
    (t) => (safety.rotation.z = t * 1.97)
  )
  foot(g, 0, 0, 0.81, 0.74)
  if (ferry) {
    for (const d of sides) {
      const x = -6 + d * 0.81
      post(b, x, 2, 1.47)
      const mirror = part(g, '渡船转镜', [x, 1.48, 2], (b) => lens(b, 0.842))
      const ray = beam(g, [x, 1.48, 2], Math.hypot(x, 2), 0.52)
      const count = d < 0 ? 1 : 2
      drive(
        g,
        (s) => s.puzzle.chorusMirrors || 0,
        (t) => {
          const active = t >= count - 0.31
          mirror.rotation.y = active ? (t === 3 ? 1.92 : 1.66) : 0.17
          ray.visible = active
          ray.rotation.order = 'YXZ'
          ray.rotation.set(-0.09, mirror.rotation.y - Math.PI, 0)
        }
      )
      foot(g, x, 2, 0.54, 0.38)
    }
  } else {
    b.box(night, [6, 1, 2], [1.41, 2, 0.751])
    for (let i = 0; i < 2; i++) {
      const y = 1.47 - i * 0.849
      gear(b, 6, y, 2.41, 0.376, 12)
      reveal(
        g,
        '双线' + i,
        [6, y, 2.54],
        (b) => relic(b, i === 0 ? first : second, [0, 0, 0]),
        (s) => s.puzzle.chorusHeads > i
      )
    }
    reveal(
      g,
      '抢答片',
      [6, 0.62, 2.6],
      (b) => b.box(scarlet, [0, 0, 0], [0.684, 0.628, 0.067]),
      (s) => !!s.flags.chorusAxis
    )
    foot(g, 6, 2, 0.754, 0.48)
  }
  const light = beam(g, [0, 1, 0], 7, 0.44)
  light.rotation.set(0.16, -0.914, 0, 'YXZ')
  g.sync.push((s) => (light.visible = !!s.flags.chorusSent && !s.flags.chorusAnswered))
}
