import * as T from 'three'
import type { GameState, MapId, Pos } from '../../shared/game'
import { isLand, landPoints, type LandId } from '../../shared/lands'
import type { RoomId } from '../../shared/rooms'
import { interior } from './interior'
import { Garden, shot, type Coord, type State, type Landscape, type Terrain, type Shot } from './land'
import { sky } from './sky'
import { title, village } from './village'
import { forest } from './forest'
import { mill } from './mill'
import { church, tower, arena } from './halls'
import { ridge } from './lands/ridge'
import { harbor } from './lands/harbor'
import { grove } from './lands/grove'
import { salt } from './lands/salt'
import { capital } from './lands/capital'
import { summit } from './lands/summit'
import { outpost } from './lands/outpost'
import { postroad } from './lands/postroad'
import { seabed } from './lands/seabed'
import { breakfast } from './breakfast'

export { createEnemy } from './creatures'
type FirstMap = Exclude<MapId, LandId>
const landscapes: Record<LandId, Landscape> = {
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

export type World = Terrain & {
  scene: T.Scene
  points: (Pos & { id: string })[]
  arrivals: Partial<Record<MapId, Pos>>
  titleCamera?: Shot
  update(dt: number, elapsed: number): void
  dispose(): void
  setPointState(id: string, state: State): void
  syncRoom?(s: GameState): void
  openDoor?(id: string): void
  closeDoor?(id: string): void
}

// 门牌、站位和离开房间时的落脚点共用同一组坐标。
const villageDoors: Record<string, Coord> = {
  shopDoor: [-7.87, -3.32],
  elderDoor: [7.04, -4.45],
  chimeDoor: [-8.2, 2.28],
  bakerDoor: [8.13, 4.13],
  postDoor: [-6.82, 13.53],
  innDoor: [6.82, 13.53]
}
const millDoors: Record<string, Coord> = { machineDoor: [-4.94, -12.55], grainDoor: [5.42, -12.63] }
const doorEntries = (doors: Record<string, Coord>): Record<string, Pos> =>
  Object.fromEntries(Object.entries(doors).map(([id, [x, z]]) => [id, { x, z }]))

const locations: Record<FirstMap, Record<string, Coord>> = {
  village: {
    ...villageDoors,
    elder: [-1.35, 0.18],
    well: [5.94, 0.24],
    lamp: [2.84, 5.69],
    vChest: [-7.19, 7],
    gate: [-0.97, -6.82],
    forestExit: [0, -10.6]
  },
  forest: {
    toVillage: [0, 14.5],
    net: [-6.67, 6.21],
    tracks: [-3.76, 3.45],
    boar: [-0.61, 2.824],
    bridge: [0, 0.4],
    fChest: [9.76, 2.45],
    toMill: [-9.91, -10.46],
    toChurch: [9.87, -10.51],
    toTower: [0, -14.7],
    wolf: [4.21, 2.36],
    mushroom: [7.59, 6.41],
    stump: [5.33, 10.75]
  },
  mill: {
    ...millDoors,
    millBack: [0, 10.7],
    mage: [-2.58, -2.88],
    sluice: [5.09, -5.78],
    wheel: [-4.66, -5.55],
    armor: [-4.91, 2.07],
    mChest: [-9.57, -3.76],
    flour: [7.66, 5.89],
    rat: [4.46, 1.81],
    crate: [-8.13, 6.35]
  },
  church: {
    churchBack: [0, 10.61],
    healer: [2.68, -2.93],
    organ: [0, -8.34],
    hymn: [-7.73, -1.44],
    guard: [-3.62, -5.83],
    cChest: [8.21, -7.76],
    ghost: [-7.78, 2.31],
    bell: [8.25, 3.21],
    candle: [-8.06, 6.31]
  },
  tower: {
    towerBack: [0, 10.98],
    watcher: [1.23, 5.37],
    dragon: [0, -9.7],
    tChest: [-9.75, -9.92],
    altar: [-9, 2],
    echo: [9, -3.3],
    sentinel: [-1.24, -2.13]
  }
}
const entrances: Record<FirstMap, Record<string, Pos>> = {
  village: {
    forestExit: { x: 0.24, z: -8.09 },
    ...doorEntries(villageDoors),
    ridgeBreakfast: { x: 4.14, z: 5.23 },
    ridgeGate: { x: 3.94, z: -6.06 }
  },
  forest: {
    toVillage: { x: 0, z: 12.01 },
    toMill: { x: -7.84, z: -9.15 },
    toChurch: { x: 7.91, z: -9 },
    toTower: { x: 0, z: -12.1 }
  },
  mill: { millBack: { x: 0, z: 8.09 }, ...doorEntries(millDoors) },
  church: { churchBack: { x: 0, z: 7.99 } },
  tower: { towerBack: { x: 0, z: 8.46 } }
}

const exhibits: Record<string, Shot> = {
  seal: shot([4.66, 2.573, 8.473], [2.386, 1.285, 5.689]),
  sluice: shot([3.811, 2.49, -1.174], [5.09, 1.17, -5.831], 44),
  wheel: shot([-5.24, 3.57, -1.14], [-4.66, 1.57, -7.81], 48),
  organ: shot([0.534, 2.667, -5.421], [0, 1.146, -9.101], 46),
  star: shot([-8.56, 2.61, 5.46], [-9, 1.72, 2], 38),
  echo: shot([7.63, 2.92, 0.19], [9, 1.67, -3.3], 38),
  bridge: shot([3.82, 4.112, 5.486], [0, 1.03, -2.097], 48),
  net: shot([-4.873, 2.732, 10.435], [-6.811, 0.882, 6.21], 45),
  tracks: shot([-3.484, 3.923, 6.093], [-3.746, -0.329, 3.44]),
  hymn: shot([-6.517, 2.856, 0.668], [-7.735, 1.138, -1.472]),
  score: shot([-6.517, 2.856, 0.668], [-7.735, 1.138, -1.472])
}

function firstCamera(s: GameState, hero?: Pos) {
  const p = s.panel
  if (p) {
    if (p.point === 'stairs' && p.step === 0) return exhibits.echo
    if (p.point === 'bridge' && p.step >= 4) return shot([0, 5.461, 1.981], [0, 1.376, -13], 54)
    return exhibits[p.point]
  }
  if (
    hero &&
    ((s.map === 'forest' && s.flags.bridge && hero.x < -3.821 && hero.z < -6) ||
      (s.map === 'mill' && hero.z < 1 && hero.z > -9))
  ) {
    const d =
      s.map === 'forest'
        ? Math.min(1, (-hero.x - 3.821) * 0.39, (-hero.z - 6) * 0.38)
        : Math.min(1, (1 - hero.z) * 0.38, (hero.z + 9) * 0.4)
    return shot(
      [hero.x, 10.8 - d, hero.z + 10.1 + d * 0.5],
      [hero.x, 0.77 * d, hero.z - d * 2.1],
      42 + 4 * d
    )
  }
  if (
    s.map === 'forest' &&
    hero &&
    s.flags.bridge &&
    Math.abs(hero.x) < 3.821 &&
    hero.z < -3.952 &&
    hero.z > -8.652
  ) {
    const d = Math.min(
      1,
      (-3.952 - hero.z) * 0.75,
      (hero.z + 8.652) * 0.81,
      (3.821 - Math.abs(hero.x)) * 0.62
    )
    return shot(
      [hero.x, 10.8 - d * 5.443, hero.z + 10.1 - d * 2.077],
      [hero.x * (1 - d * 0.62), 1.319 * d, hero.z - 7.198 * d],
      42 + 12 * d
    )
  }
}

export function createWorld(
  map: MapId,
  mode: 'explore' | 'battle' | 'title' | 'ending',
  room?: RoomId,
  initial?: GameState
): World {
  const g = new Garden()
  const menu = mode === 'title' || mode === 'ending'
  const inside = room && mode === 'explore' ? interior(g, room) : undefined
  const dawn = mode === 'ending' || !!initial?.flags.dawn || !!initial?.flags.summitVillage
  if (!inside) g.ticks.push(sky(g.scene, dawn, menu))
  let terrain: Terrain
  const points: World['points'] = inside ? inside.points : menu ? [] : landPoints(map)
  if (inside) {
    terrain = { spawn: inside.spawn, entries: {}, canWalk: inside.canWalk, surface: () => 'wood' }
  } else if (menu) {
    title(g)
    terrain = { spawn: { x: 1.79, z: 0.72 }, entries: {}, canWalk: () => false }
  } else if (isLand(map)) {
    terrain = landscapes[map](g, mode, initial)
  } else {
    for (const [id, [x, z]] of Object.entries(locations[map])) points.push({ id, x, z })
    const entries = entrances[map]
    const first = Object.values(entries)[0]
    const spawn = map === 'village' ? { x: 0, z: 4.74 } : first
    const arrivals =
      map === 'forest'
        ? {
            village: entries.toVillage,
            mill: entries.toMill,
            church: entries.toChurch,
            tower: entries.toTower
          }
        : map === 'village'
          ? { forest: first, ridge: entries.ridgeGate }
          : { forest: first }
    let canWalk = (x: number, z: number) =>
      Math.abs(x) <= (z > 9.08 ? 7.26 : 10.8) && z >= -11.1 && z <= 15.67 && g.free(x, z)
    let cameraShot: Terrain['cameraShot']
    if (mode === 'battle') arena(g, map)
    else if (map === 'village') {
      village(g)
      if (dawn) cameraShot = breakfast(g)
    } else canWalk = { forest, mill, church, tower }[map](g)
    terrain = {
      spawn,
      entries,
      arrivals,
      canWalk,
      cameraShot: mode === 'explore' ? (s, hero) => cameraShot?.(s, hero) ?? firstCamera(s, hero) : undefined,
      surface: ({ x, z }) => {
        if (map === 'church' || map === 'tower') return 'stone'
        if (map === 'forest' && x < -9 && z <= -12.3) return 'wood'
        if ((map === 'forest' && z <= 0 && z >= -5) || (map === 'mill' && z <= -5.6 && z >= -10.8))
          return 'wood'
        if (map === 'village' && Math.abs(Math.hypot(x, z) - 2.6) < 0.35) return 'stone'
        return g.groundAt(x, z)
      }
    }
  }
  g.finish()
  const world: World = {
    ...terrain,
    scene: g.scene,
    points,
    arrivals: terrain.arrivals ?? {},
    syncRoom: inside?.sync,
    titleCamera: shot([0, 3.02, 8.45], [0.14, 2.26, -5], 39),
    openDoor(id) {
      g.doors[id]?.(true)
    },
    closeDoor(id) {
      g.doors[id]?.(false)
    },
    syncState(s, before, action) {
      for (const [id, set] of Object.entries(g.states)) {
        if (s.flags[id] || !before || before.flags[id]) set(s.flags[id] ? 'done' : 'inactive')
      }
      for (const sync of g.sync) sync(s, before, action)
      terrain.syncState?.(s, before, action)
    },
    update(dt, t) {
      for (const tick of g.ticks) tick(t, dt)
    },
    setPointState(id, state) {
      g.states[id]?.(state)
    },
    dispose() {
      g.scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Sprite || obj instanceof T.Points) {
          if (!(obj instanceof T.Sprite)) obj.geometry.dispose()
          if (Array.isArray(obj.material)) for (const m of obj.material) m.dispose()
          else obj.material.dispose()
        }
      })
      g.scene.clear()
    }
  }
  if (initial) {
    inside?.sync(initial)
    world.syncState?.(initial)
  }
  return world
}
