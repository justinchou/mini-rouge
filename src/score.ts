import type { MapId } from '../shared/game'

export const timbres = {
  flute: [1, 0.09, 0.035, 0.01],
  reed: [1, 0.12, 0.36, 0.04, 0.1],
  pizz: [1, 0.44, 0.19, 0.12, 0.05],
  mallet: [1, 0.02, 0.015, 0.32, 0.015, 0.08],
  strings: [1, 0.45, 0.26, 0.22, 0.11, 0.06, 0.035],
  horn: [1, 0.68, 0.38, 0.21, 0.1, 0.025],
  organ: [1, 0.55, 0.15, 0.32, 0.03, 0.07, 0.01, 0.06],
  harp: [1, 0.29, 0.18, 0.052, 0.07]
}
export type Voice = keyof typeof timbres
type Score = {
  name: string
  bpm: number
  voice: Voice
  pulse: Voice
  melody: number[][]
  bass: number[]
  boss?: boolean
}
// 每格为八分音符，0 为延音，-1 为休止。普通战保留试听 A 的 D 小调旋律。
const journey = [
  [69, 74, 0, 77, 76, 74, 69, -1],
  [70, 77, 0, 0, 81, 79, 77, 76],
  [0, 79, 76, 72, 74, 76, 0, 73],
  [69, 73, 76, 81, 0, 0, -1, -1],
  [81, 86, 0, 84, 81, 79, 77, 0],
  [79, 77, 74, 0, 70, 74, 79, 0],
  [76, 73, 69, 0, 73, 76, 81, 79],
  [77, 0, 76, 73, 74, 0, 0, -1]
]
const ordinary = (name: string, bpm: number, voice: Voice, pulse: Voice): Score => ({
  name,
  bpm,
  voice,
  pulse,
  melody: journey,
  bass: [50, 46, 48, 45, 50, 43, 45, 50]
})
export const regional = {
  village: ordinary('小麦与晨风', 144, 'reed', 'pizz'),
  forest: ordinary('林间追逐', 150, 'flute', 'strings'),
  mill: ordinary('追着水花跑', 142, 'mallet', 'pizz'),
  church: ordinary('烛火与星光', 126, 'flute', 'organ'),
  tower: ordinary('指针舞步', 146, 'pizz', 'mallet')
}
export const bosses: Record<string, Score> = {
  boar: {
    name: '吊桥震颤',
    bpm: 154,
    voice: 'horn',
    pulse: 'strings',
    boss: true,
    bass: [38, 41, 43, 45, 46, 43, 45, 38],
    melody: [
      [50, 57, 62, 0, 65, 64, 62, -1],
      [53, 60, 65, 0, 69, 67, 65, -1],
      [55, 62, 67, 70, 74, 0, 70, 67],
      [69, 0, 0, 64, 61, -1, -1, -1],
      [70, 69, 65, 0, 62, 65, 70, 74],
      [79, 0, 77, 74, 70, 67, 62, -1],
      [64, 69, 73, 76, 81, 0, 79, 76],
      [74, 69, 65, 62, 0, -1, -1, -1]
    ]
  },
  armor: {
    name: '逆转的水轮',
    bpm: 136,
    voice: 'strings',
    pulse: 'mallet',
    boss: true,
    bass: [38, 45, 46, 41, 43, 38, 45, 38],
    melody: [
      [50, 53, 57, 62, 57, 53, 50, 57],
      [52, 57, 61, 64, 61, 57, 52, 57],
      [74, 70, 65, 58, 65, 70, 74, 77],
      [72, 69, 65, 60, 65, 69, 72, 76],
      [55, 58, 62, 67, 70, 74, 70, 67],
      [69, 65, 62, 57, 53, 50, 53, 57],
      [73, 76, 81, 76, 73, 69, 64, 61],
      [62, 57, 53, 50, 0, -1, 57, 53]
    ]
  },
  guard: {
    name: '石厅回响',
    bpm: 104,
    voice: 'organ',
    pulse: 'horn',
    boss: true,
    bass: [41, 39, 37, 36, 41, 46, 36, 41],
    melody: [
      [72, 0, 0, 0, 68, 0, 65, 0],
      [70, 0, 67, 0, 63, 0, -1, -1],
      [68, 0, 0, 0, 65, 0, 61, 0],
      [64, 0, 60, 0, 55, 0, 0, -1],
      [65, 0, 68, 0, 72, 0, 77, 0],
      [77, 0, 73, 72, 70, 0, 65, 0],
      [67, 0, 64, 0, 60, 0, 64, 0],
      [65, 0, 0, 0, 0, -1, -1, -1]
    ]
  },
  sentinel: {
    name: '钟楼试炼',
    bpm: 128,
    voice: 'horn',
    pulse: 'pizz',
    boss: true,
    bass: [40, 40, 36, 47, 40, 45, 47, 40],
    melody: [
      [64, 0, 64, 67, 71, 0, 64, -1],
      [76, 0, 71, -1, 67, 64, 67, 71],
      [72, 0, 72, 76, 79, 0, 72, -1],
      [71, 0, 66, 0, 63, 0, -1, -1],
      [59, 64, 67, 71, 76, 0, 74, 71],
      [72, 0, 69, -1, 64, 69, 72, 76],
      [75, 0, 71, 66, 63, 0, 66, 71],
      [64, 0, 0, 59, 64, 0, -1, -1]
    ]
  },
  dragon: {
    name: '听见你了',
    bpm: 132,
    voice: 'strings',
    pulse: 'harp',
    boss: true,
    bass: [45, 41, 48, 43, 45, 41, 43, 40],
    melody: [
      [76, 0, 76, 0, -1, 72, 71, 69],
      [69, 0, 65, 0, 60, -1, 65, 69],
      [72, 0, 72, 0, 76, 0, 79, 0],
      [74, 0, 0, 71, 67, 0, -1, -1],
      [81, 0, 81, 0, -1, 79, 76, 72],
      [77, 0, 76, 0, 72, 0, 69, 0],
      [71, 0, 74, 0, 79, 0, 74, 71],
      [76, 0, 0, 71, 68, 0, -1, -1]
    ]
  }
}
export const home: Score = {
  name: '归巢',
  bpm: 86,
  voice: 'flute',
  pulse: 'harp',
  bass: [48, 43, 45, 41, 48, 41, 43, 48],
  melody: [
    [76, 0, 76, 0, 0, -1, 72, 74],
    [79, 0, 0, 0, 74, 0, 0, -1],
    [72, 0, 72, 0, 76, 0, 0, 0],
    [77, 0, 0, 76, 72, 0, 69, 0],
    [67, 0, 72, 0, 76, 0, 79, 0],
    [81, 0, 79, 0, 77, 0, 76, 0],
    [74, 0, 71, 0, 67, 0, 71, 0],
    [72, 0, 0, 0, 0, 0, -1, -1]
  ]
}
// 新地图沿用首章的五种配器。
const arrangement: Record<MapId, Score> = {
  ...regional,
  ridge: regional.tower,
  harbor: regional.mill,
  grove: regional.forest,
  salt: regional.village,
  capital: regional.church,
  summit: regional.tower,
  outpost: regional.forest,
  postroad: regional.village,
  seabed: regional.mill
}
export function scoreFor(map: MapId, encounter?: string) {
  return encounter ? (bosses[encounter] ?? arrangement[map]) : home
}
