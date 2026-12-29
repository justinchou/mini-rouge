import type { GameState, Item, Landmark, Pos } from '../game'

function point(id: string, name: string, kind: Landmark['kind'], x: number, z: number): Landmark & Pos {
  return { id: 'seabed' + id, name, map: 'seabed', kind, x, z }
}

export const points = [
  point('Back', '礁顶回教堂', 'exit', 1, -13),
  point('Lobby', '候潮室', 'object', 1, -9),
  point('Man', '候潮员满灯', 'npc', -4, -9),
  point('Cards', '四块脚印牌', 'puzzle', -8, -9),
  point('Fifth', '第五块牌', 'puzzle', -8, -5),
  point('Gauge', '水位纸与栏杆', 'object', 4, -5),
  point('Pump', '高处手泵', 'puzzle', -3, -4),
  point('Model', '闸门模型', 'puzzle', 1, -2),
  point('East', '东蓄水槽', 'object', 9, -2),
  point('Gate', '中闸', 'puzzle', 4, 2),
  point('Sea', '排海门', 'puzzle', 9, 6),
  point('Valve', '第五支管', 'puzzle', 5, 10),
  point('Well', '西机井', 'object', -3, 2),
  point('Lever', '旧信号台', 'puzzle', -8, 2),
  point('Tracks', '三路纸带', 'puzzle', -8, 6),
  point('Reed', '波纹末端', 'puzzle', -4, 9),
  point('Drum', '玻璃廊的空鼓', 'puzzle', 0, 12),
  point('Dish', '井边浅碟', 'object', 0, 6),
  point('Shells', '阴影下的空壳', 'puzzle', -10, 10)
]

export const items: Item[] = [
  {
    id: 'seabedReed',
    name: '隔声簧片',
    slot: 'quest',
    price: 0,
    power: 0,
    description: '夹住同格盖章的短簧与随杆而动的墙簧，留下地底长簧。'
  }
]

export const sluices = ['seabedGate', 'seabedSea', 'seabedValve']

// 止回阀把两处合计的三格水串起来，只有最后一口气能选择出口。
export function levels(step = 0) {
  return { east: (step + 1) % 2, west: 2 - Math.floor(step / 2), air: 5 - step }
}

export function visible(s: GameState, id: string) {
  const f = s.flags
  switch (id) {
    case 'seabedLobby':
    case 'seabedBack':
      return true
    case 'seabedMan':
      return !!f.seabedLobby
    case 'seabedCards':
    case 'seabedFifth':
      return !!f.seabedMan
    case 'seabedGauge':
      return !!f.seabedBell
    case 'seabedPump':
      return !!f.seabedGauge
    case 'seabedModel':
    case 'seabedEast':
    case 'seabedGate':
    case 'seabedSea':
    case 'seabedValve':
    case 'seabedWell':
      return !!f.seabedPump
    case 'seabedDish':
    case 'seabedLever':
      return !!f.seabedClear
    case 'seabedShells':
      return !!f.seabedShade
    case 'seabedTracks':
      return !!f.seabedOff
    case 'seabedReed':
      return !!f.seabedAlone
    case 'seabedDrum':
      return !!f.seabedWaiting
    default:
      return false
  }
}

export function objective(s: GameState) {
  const f = s.flags
  const goal = (text: string, ...ids: string[]) => ({ text, ids })
  if (!f.seabedLobby) return goal('走进候潮室，数数墙上的牌', 'seabedLobby')
  if (!f.seabedMan) return goal('问满灯谁是第五位客人', 'seabedMan')
  if (!f.seabedCards) return goal('查一到四号底板，看清踏脚传动', 'seabedCards')
  if (!f.seabedShoe) return goal('拿木鞋试第五块牌', 'seabedFifth')
  if (!f.seabedBell) return goal('请满灯从廊后按试铃', 'seabedMan')
  if (!f.seabedGauge) return goal('磨出水尺，看清两处还剩多少水', 'seabedGauge')
  if (!f.seabedPump) return goal('到高处手泵试拉空柄', 'seabedPump')
  const missing = sluices.filter((key) => !f[key])
  if (missing.length) return goal('沿高台看完三处机关', ...missing)
  if (!f.seabedTide)
    return goal('试模型，再到手泵开始退潮', ...(!f.seabedModel ? ['seabedModel'] : []), 'seabedPump')
  if (f.seabedDry) return goal('在手泵回转试验柄，重试最后两步或重新蓄气', 'seabedPump')
  if (!f.seabedClear) {
    const { east, west, air } = levels(s.puzzle.seabedStep)
    return goal('东' + east + ' 西' + west + ' 余气' + air + ' · 让水冲过细管', ...sluices)
  }
  if (!f.seabedOff) return goal('到西井旧台，改变问讯，再拔杆对照', 'seabedLever')
  if (!f.seabedAlone) return goal('压住两条纸带，只留下独自起伏的来路', 'seabedTracks')
  if (!f.seabedReed) return goal('等下一圈，顺着细小的波纹取簧片', 'seabedReed')
  if (!f.seabedWaiting) return goal('回候潮室，给第五位客人翻牌', 'seabedFifth')
  if (!s.journey?.evidence) return goal('去玻璃廊，把这一圈记在空鼓上', 'seabedDrum')
  return goal('带着簧片沿礁顶回教堂', 'seabedBack')
}

export function quests(s: GameState) {
  const done = !!s.journey?.evidence,
    f = s.flags
  return [
    {
      name: '第五位客人',
      text: done ? '隔声簧片 · 夹住翻牌声和墙声，地底的呼吸还在。' : objective(s).text,
      done
    },
    {
      name: '螺壳住户',
      text: f.seabedShells
        ? '玻璃廊里多了两行细小的脚印。'
        : f.seabedShade
          ? '到阴影里帮两只蟹找到合适的壳'
          : '西井排水后，去井沿找浅碟',
      done: !!f.seabedShells
    }
  ]
}
