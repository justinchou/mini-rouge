import type { GameState, Item, Landmark, Pos } from '../game'
import { GEAR, WEDGE } from '../balance'
import { availableEndings, canVisitCapital, storyUnlocked, type Ending, type Region } from '../journey'

export const items: Item[] = [...GEAR.capital, WEDGE]

function point(id: string, name: string, kind: Landmark['kind'], x: number, z: number): Landmark & Pos {
  return { id: 'capital' + id, name, map: 'capital', kind, x, z }
}

export const points = [
  point('Cart', '井口回程车', 'exit', 11, 14),
  point('Well', '贴了旧图的井盖', 'puzzle', 6, 14),
  point('Door', '值班室侧门', 'object', 10, 10),
  point('Box', '值班室器材箱', 'puzzle', 10, 6),
  point('Gauge', '铜脚印水尺', 'puzzle', 5, 10),
  point('Boatman', '舀水的渡工', 'npc', 2, 6),
  point('Holes', '高低试孔', 'puzzle', 6, 6),
  point('Canal', '引水槽', 'object', 1, 14),
  point('Mud', '仓口泥印', 'object', -3, 14),
  point('Fish', '鱼形牌', 'puzzle', 0, 10),
  { ...point('Lock', '沉阶两端的警绳', 'enemy', -4, 9), monster: 'sluiceBeast' as const },
  point('Ferry', '大船渡口', 'puzzle', -10, 13),
  point('Pier', '回三路坡的小艇', 'exit', -10, 9),
  point('Ladder', '住户廊折梯', 'object', -8, 5),
  point('Keeper', '留守的缆工', 'npc', -11, 1),
  point('Letter', '住户来信', 'object', -7, 1),
  point('Roll', '撤离册', 'object', -4, 4),
  point('Wen', '抱花的闻砚', 'npc', -4, -1),
  point('Pie', '摊号十七', 'object', -11, -3),
  point('Window', '东窗', 'object', 10, -2),
  point('Sun', '朝南的窗', 'object', -2, 6),
  point('Shaft', '井道窗', 'object', 10, 2),
  point('Wall', '信匣墙', 'puzzle', 5, 3),
  point('Cord', '缆工信匣', 'puzzle', 2, 1),
  point('Leaf', '医生信匣', 'puzzle', 6, -1),
  point('Foot', '孩子的信匣', 'puzzle', 8, 1),
  point('Catch', '接球板', 'puzzle', 6, -5),
  point('Print', '回执压板', 'puzzle', 2, -4),
  point('Season', '石柱季节盘', 'puzzle', 0, 3),
  point('Peaks', '两峰听筒', 'puzzle', -2, -5),
  point('Day', '归巢日刻线', 'puzzle', -1, -1),
  point('Shears', '剪线台', 'puzzle', -5, -5),
  point('Track', '沿地的剪痕', 'puzzle', -8, -3),
  point('Bed', '留宿间', 'rest', -11, -7),
  point('Basket', '北檐来信篮', 'object', -7, -8),
  point('Rope', '门前的练习索', 'puzzle', 1, -8),
  point('Trial', '轴前练习槽', 'puzzle', 5, -9),
  { ...point('Echo', '共带双轴', 'enemy', -3, -9), monster: 'echoShaft' as const },
  point('Desk', '机芯检修桌', 'puzzle', -5, -12),
  point('Relay', '新传讯台', 'puzzle', 2, -12),
  point('Low', '山脚灯岗', 'puzzle', -10, -11),
  point('High', '山顶灯岗', 'puzzle', -10, -15),
  point('Book', '交班台', 'puzzle', -2, -15),
  point('Old', '信匣墙背面', 'puzzle', 10, -6),
  point('Drum', '旧室手摇铜鼓', 'puzzle', 10, -10),
  point('Roof', '旧室露台', 'puzzle', 8, -15)
]

export const lines = {
  harbor: { name: '雾港', x: 1, y: 3, dx: 1, dy: 0, direction: '东', tool: '转镜照亮' },
  grove: { name: '林海', x: 5, y: 5, dx: -1, dy: -1, direction: '西南', tool: '顺双凿摸索' },
  salt: { name: '白盐原', x: 1, y: 5, dx: 1, dy: -1, direction: '东南', tool: '按柱洞立梁' }
}

export function firstClue(regions: Region[]) {
  const pair = regions.slice(0, 2)
  if (!pair.includes('harbor')) return 'capitalRoll'
  return pair.includes('grove') ? 'capitalKeeper' : 'capitalLetter'
}

export const boxes = ['capitalCord', 'capitalLeaf', 'capitalFoot']
export const windows = ['capitalWindow', 'capitalSun', 'capitalShaft']
export const routes: Record<Ending, string> = {
  watch: 'capitalBook',
  road: 'capitalFerry',
  tide: 'capitalRelay',
  chorus: 'capitalRoof'
}

export const places: Record<Ending, string> = {
  watch: '交班台',
  road: '大船渡口',
  tide: '新传讯台',
  chorus: '旧室露台'
}
export function oldRoom(s: GameState) {
  return !!(s.flags.capitalLadder && storyUnlocked(s) && s.journey?.score && s.journey.evidence)
}

export function visible(s: GameState, id: string) {
  if (!canVisitCapital(s) || s.party.length !== 4 || s.journey?.finale) return false
  const f = s.flags
  switch (id) {
    case 'capitalCart':
    case 'capitalWell':
      return true
    case 'capitalDoor':
    case 'capitalCanal':
    case 'capitalGauge':
    case 'capitalBoatman':
      return !!f.capitalWell
    case 'capitalBox':
      return !!f.capitalDoor
    case 'capitalMud':
      return !!f.capitalCanal
    case 'capitalFish':
      return !!f.capitalMud
    case 'capitalHoles':
      return !!f.capitalBoatman
    case 'capitalLock':
      return !!(f.capitalFish && f.capitalGauge && f.capitalBoatman) && !f.capitalLock
    case 'capitalPier':
    case 'capitalLadder':
      return !!f.capitalLock
    case 'capitalKeeper':
    case 'capitalLetter':
    case 'capitalRoll':
    case 'capitalBed':
      return !!f.capitalLadder
    case 'capitalWen':
      return !!f[firstClue(s.journey!.regions)]
    case 'capitalPie':
    case 'capitalWall':
      return !!f.capitalWen
    case 'capitalCord':
    case 'capitalLeaf':
    case 'capitalFoot':
      return !!f.capitalWall
    case 'capitalCatch':
      return boxes.every((key) => f[key])
    case 'capitalPrint':
      return !!f.capitalCatch
    case 'capitalSeason':
    case 'capitalPeaks':
      return !!f.capitalPrint
    case 'capitalDay':
      return !!(f.capitalSeason && f.capitalOriginal && f.capitalProjection)
    case 'capitalShears':
      return !!f.capitalDay
    case 'capitalTrack':
      return !!f.capitalWax
    case 'capitalWindow':
    case 'capitalSun':
    case 'capitalShaft':
      return !!f.capitalPot
    case 'capitalBasket':
      return !!f.capitalPosted
    case 'capitalRope':
    case 'capitalTrial':
      return !!f.capitalGuardian
    case 'capitalEcho':
      return !!(f.capitalUpper || f.capitalLower) && !f.capitalEcho
    case 'capitalRelay':
    case 'capitalFerry':
      return !!f.capitalEcho
    case 'capitalDesk':
      return !!(f.capitalFerry && f.capitalRelay)
    case 'capitalHigh':
    case 'capitalLow':
      return s.journey?.core === 'relay'
    case 'capitalBook':
      return !!f.capitalDepart
    case 'capitalOld':
      return oldRoom(s)
    case 'capitalDrum':
      return oldRoom(s) && !!f.chorusReader
    case 'capitalRoof':
      return !!f.capitalHandover && availableEndings(s).includes('chorus')
    default:
      return false
  }
}

export function objective(s: GameState): { text: string; ids: string[] } {
  const f = s.flags,
    j = s.journey!
  const goal = (text: string, ...ids: string[]) => ({ text, ids })
  const missing = (...keys: string[]) => keys.filter((key) => !f[key])
  if (!f.capitalWell) return goal('把来路的方向线铺在井盖上', 'capitalWell')
  if (!f.capitalLock) {
    const tasks = missing(
      !f.capitalCanal ? 'capitalCanal' : !f.capitalMud ? 'capitalMud' : 'capitalFish',
      'capitalGauge',
      'capitalBoatman'
    )
    if (tasks.length) return goal('查水向，找到干阶，向渡工借塞', ...tasks)
    return goal('拉两端警绳分水，或先试借压', 'capitalLock', ...(!f.capitalPressure ? ['capitalHoles'] : []))
  }
  if (!f.capitalLadder) return goal('从湿脚印往上，放下住户廊折梯', 'capitalLadder')
  const clue = firstClue(j.regions)
  if (!f[clue]) return goal('沿着头两地的疑问，先找廊上的人证物证', clue)
  if (!f.capitalWen) return goal('问问抱着花盆的人', 'capitalWen')
  if (!f.capitalWall) return goal('去墙边领三封信', 'capitalWall')
  const mail = missing(...boxes)
  if (mail.length) return goal('把三个信封还给三家', ...mail)
  if (!f.capitalCatch) return goal('和孩子实测往返要几格', 'capitalCatch')
  if (!f.capitalPrint) return goal('压在一起，找该查机器的回执', 'capitalPrint')
  if (!visible(s, 'capitalDay'))
    return goal(
      '复原两峰、求助原件与归巢日的回声',
      ...missing('capitalSeason', 'capitalOriginal', 'capitalProjection').map((id) =>
        id === 'capitalOriginal' ? 'capitalWall' : id === 'capitalProjection' ? 'capitalPeaks' : id
      )
    )
  if (!f.capitalDay) return goal('沿归巢日刻线排出先后', 'capitalDay')
  if (!f.capitalWax) return goal('对齐两块铜板，请闻砚试钳', 'capitalShears')
  if (!f.capitalGuardian) return goal('沿剪痕找回守护者的工作', 'capitalTrack')
  if (!f.capitalEcho) {
    if (!f.capitalUpper && !f.capitalLower) return goal('隔开住户，试试卡住一根轴', 'capitalTrial')
    return goal('摘共带，留下亲手应答的机会', 'capitalEcho', ...(!f.capitalTested ? ['capitalTrial'] : []))
  }
  if (!f.capitalFerry || !f.capitalRelay)
    return goal('用模型试乘渡船、试发灯讯', ...missing('capitalFerry', 'capitalRelay'))
  if (!j.core) return goal('回检修桌决定唯一机芯的去处', 'capitalDesk')
  if (!f.capitalDepart) {
    if (j.core === 'ferry') return goal('到渡口安顿乘客，解开首班船的后缆', 'capitalFerry')
    const lamps = missing('capitalHigh', 'capitalLow')
    if (lamps.length) return goal('到山路两端核灯', ...lamps)
    return goal(
      '空担架下山，等山脚方牌再放人',
      f.capitalDown && !f.capitalSquare ? 'capitalLow' : 'capitalHigh'
    )
  }
  if (!f.capitalHandover) return goal('在交班台写下亲眼见到的事', 'capitalBook')
  return goal('预览归途，确认前仍可回访', ...availableEndings(s).map((key) => routes[key]))
}

export function quests(s: GameState) {
  const f = s.flags
  const list = [
    {
      name: '地下王城',
      text: f.capitalHandover ? '已交班，确认出发前可回访各地' : objective(s).text,
      done: !!f.capitalHandover
    }
  ]
  function side(name: string, text: string, done: boolean) {
    list.push({ name, text: '王城 · ' + text, done: !!done })
  }
  if (f.capitalWell)
    side('请最累的人先戴', f.capitalBox ? '取到交班袖盾' : '井口侧门，照交班牌开器材箱', f.capitalBox)
  if (s.journey?.regions.length === 3 && f.capitalWell)
    side('第三把尺', f.capitalThird ? '三线照在同一点' : '回井口补铺第三条线', f.capitalThird)
  if (f.capitalWen)
    side(
      '最快的馅饼',
      f.capitalPie
        ? '收到了沾油的回条'
        : f.capitalBasket
          ? '回十七号拆信'
          : f.capitalPosted
            ? '去北檐来信篮'
            : f.capitalPaper
              ? '回执压板上叠印，再投一次'
              : '住户廊，摊号十七',
      f.capitalPie
    )
  if (f.capitalGuardian) {
    side(
      '借你一扇窗',
      f.capitalFlower
        ? '孩子画下今日的日影'
        : f.capitalPot
          ? '试东窗、南窗和井道窗，把日影叠上纸条'
          : '找闻砚借花盆',
      f.capitalFlower
    )
    side('接班手势', f.capitalGesture ? '两指向下，换我扶' : '去发信室门口试练习索', f.capitalGesture)
  }
  if (oldRoom(s))
    side(
      '旧鼓上有两道呼吸',
      s.journey!.record ? '听到另一端的回答' : f.chorusReader ? '去旧室手摇铜鼓' : '带上证据看信匣墙背面',
      !!s.journey!.record
    )
  return list
}
