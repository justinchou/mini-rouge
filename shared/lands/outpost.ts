import type { GameState, Item, Landmark, Pos } from '../game'

function point(id: string, name: string, kind: Landmark['kind'], x: number, z: number): Landmark & Pos {
  return { id: 'outpost' + id, name, map: 'outpost', kind, x, z }
}

export const points = [
  point('Back', '雪墙下回教堂', 'exit', 8, 10),
  point('Board', '雪下黑板', 'object', -2, 10),
  point('Yu', '当班人阿榆', 'npc', 3, 6),
  point('Seat', '一大一小两只凳', 'puzzle', 7, 6),
  point('Stove', '旧灶', 'rest', 8, 1),
  point('Box', '值守箱', 'puzzle', 3, 1),
  point('Bowl', '灶边的筷筒', 'object', 8, -3),
  point('Chip', '卡在帘里的木片', 'object', -8, -1),
  point('Low', '下岗膝灯', 'puzzle', -6, 6),
  point('Mid', '中岗防风帘', 'puzzle', -4, 0),
  point('High', '墙头末灯', 'puzzle', -6, -6),
  point('Tongue', '岩后的听雪板', 'puzzle', -1, -5),
  point('Axle', '末灯轴心', 'puzzle', -8, -10),
  { ...point('Lamp', '风尖上的接班锁', 'enemy', -4, -10), monster: 'frostLamp' as const },
  point('Window', '交班窗', 'puzzle', 8, -8),
  point('West', '西北板槽', 'puzzle', 0, -12),
  point('North', '正北板槽', 'puzzle', 4, -12),
  point('East', '东北板槽', 'puzzle', 8, -12)
]

export const items: Item[] = [
  {
    id: 'outpostPage',
    name: '交班簿拓页',
    slot: 'quest',
    price: 0,
    power: 0,
    description: '缺口贴西北峰。问讯印是零，晚两格，有人在等。'
  }
]

export const boards = ['outpostWest', 'outpostNorth', 'outpostEast']

export function visible(s: GameState, id: string) {
  const f = s.flags
  switch (id) {
    case 'outpostBack':
    case 'outpostBoard':
      return true
    case 'outpostYu':
      return !!f.outpostBoard
    case 'outpostSeat':
      return !!f.outpostYu
    case 'outpostStove':
    case 'outpostBox':
    case 'outpostBowl':
      return !!f.outpostSeat
    case 'outpostChip':
      return !!(f.outpostBowl && f.outpostMidSeen)
    case 'outpostLow':
      return !!f.outpostKit
    case 'outpostMid':
      return !!(f.outpostKit && f.outpostLow)
    case 'outpostHigh':
      return !!(f.outpostKit && f.outpostMid)
    case 'outpostTongue':
      return !!(f.outpostKit && f.outpostHigh)
    case 'outpostAxle':
      return !!(f.outpostKit && f.outpostPulse)
    case 'outpostLamp':
      return !!(f.outpostKit && f.outpostBrickSet && !f.outpostLamp)
    case 'outpostWindow':
      return !!f.outpostLamp
    default:
      return boards.includes(id) && !!f.outpostBook
  }
}

export function objective(s: GameState) {
  const f = s.flags
  const goal = (text: string, ...ids: string[]) => ({ text, ids })
  if (!f.outpostBoard) return goal('去下岗扫开黑板上的雪', 'outpostBoard')
  if (!f.outpostYu) return goal('跟着倒脚印到墙后找人', 'outpostYu')
  if (!f.outpostSeat) return goal('换个高度看手印', 'outpostSeat')
  if (!f.outpostKit && !f.outpostLamp) return goal('从灶边值守箱取值班用具', 'outpostBox')
  if (!f.outpostLow) return goal('试下岗膝灯，挑一面合用的旗', 'outpostLow')
  if (!f.outpostMid) return goal('看看中岗风帘为什么会翻', 'outpostMid')
  if (!f.outpostHigh) return goal('让下岗的人也能看见末灯的旗', 'outpostHigh')
  if (!f.outpostPulse) return goal('从末灯看下坡，找逆着风动的东西', 'outpostTongue')
  if (!f.outpostBrickSet) return goal('到末灯轴心安排暖砖', 'outpostAxle')
  if (!f.outpostLamp) return goal('替阿榆接三岗灯，再递牌', 'outpostLamp', 'outpostStove')
  if (!f.outpostBook) return goal('去交班窗领值守章', 'outpostWindow')
  const missing = boards.filter((key) => !f[key])
  if (missing.length) return goal('三面听雪板各遮风测三格，留下波纹', ...missing)
  if (!f.outpostSigned) return goal('在交班窗把三张纸叠在一起，亲手接班', 'outpostWindow')
  if (!s.journey?.evidence) return goal('把拓页上的方向和时差读给阿榆听', 'outpostYu')
  return goal('沿雪墙回教堂，带拓页去王城旧室', 'outpostBack')
}

export function quests(s: GameState) {
  const f = s.flags
  const done = !!s.journey?.evidence
  return [
    {
      name: '雪线守灯',
      text: done ? '交班簿拓页 · 西北，晚两格。黑板上终于有了两只手。' : objective(s).text,
      done
    },
    {
      name: '最短的一双筷子',
      text: f.outpostNoodles
        ? '刻痕留在门框上，灶上有两份面。'
        : f.outpostChip
          ? '把木片拿回灶边，比一比断口'
          : f.outpostBowl
            ? '拉开中岗的防风帘，找一截断木'
            : '看看雪线旧灶的筷筒',
      done: !!f.outpostNoodles
    }
  ]
}
