import * as T from 'three'
import type { GameState, MapId, Pos } from '../../shared/game'
import type { RoomId } from '../../shared/rooms'
import { interior } from './interior'
import { Garden, type Coord, type State } from './land'
import { sky } from './sky'
import { title, village } from './village'
import { forest } from './forest'
import { mill } from './mill'
import { church, tower, arena } from './halls'

export { createEnemy } from './creatures'
export type World = {
  scene: T.Scene
  spawn: Pos
  points: (Pos & { id: string })[]
  arrivals: Partial<Record<MapId, Pos>>
  entries: Record<string, Pos>
  titleCamera?: { position: T.Vector3; target: T.Vector3; fov: number }
  canWalk(x: number, z: number): boolean
  update(dt: number, elapsed: number): void
  dispose(): void
  setPointState(id: string, state: State): void
  syncRoom?(s: GameState): void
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

const locations: Record<MapId, Record<string, Coord>> = {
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
const entrances: Record<MapId, Record<string, Pos>> = {
  village: { forestExit: { x: 0.24, z: -8.09 }, ...doorEntries(villageDoors) },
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

export function createWorld(
  map: MapId,
  mode: 'explore' | 'battle' | 'title' | 'ending',
  room?: RoomId
): World {
  const g = new Garden()
  const menu = mode === 'title' || mode === 'ending'
  const inside = room && mode === 'explore' ? interior(g, room) : undefined
  if (!inside) g.ticks.push(sky(g.scene, mode === 'ending', menu))
  const entries = inside ? {} : entrances[map]
  const spawn: Pos = inside
    ? inside.spawn
    : menu
      ? { x: 1.79, z: 0.72 }
      : map === 'village'
        ? { x: 0, z: 4.74 }
        : Object.values(entries)[0]
  const arrivals: Partial<Record<MapId, Pos>> = inside
    ? {}
    : map === 'forest'
      ? { village: entries.toVillage, mill: entries.toMill, church: entries.toChurch, tower: entries.toTower }
      : { forest: Object.values(entries)[0] }
  let canWalk = (x: number, z: number) =>
    Math.abs(x) <= (z > 9.08 ? 7.26 : 10.8) && z >= -11.1 && z <= 15.67 && g.free(x, z)
  const points = inside ? inside.points : Object.entries(locations[map]).map(([id, [x, z]]) => ({ id, x, z }))
  if (inside) canWalk = inside.canWalk
  else if (menu) title(g)
  else if (mode === 'battle') arena(g, map)
  else if (map === 'village') village(g)
  else canWalk = { forest, mill, church, tower }[map](g)
  g.finish()
  return {
    scene: g.scene,
    spawn,
    points,
    entries,
    arrivals,
    canWalk,
    syncRoom: inside?.sync,
    titleCamera: { position: new T.Vector3(0, 3.02, 8.45), target: new T.Vector3(0.14, 2.26, -5), fov: 39 },
    update(dt, t) {
      for (const tick of g.ticks) tick(t)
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
}
