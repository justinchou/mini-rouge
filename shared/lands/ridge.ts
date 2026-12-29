import type { GameState, Item, Landmark, Pos } from '../game'
import { canVisitCapital, REGIONS } from '../journey'
import { landReady } from './index'

function point(
  id: string,
  name: string,
  kind: Landmark['kind'],
  x: number,
  z: number,
  map: 'village' | 'ridge' = 'ridge'
): Landmark & Pos {
  return { map, id, name, kind, x, z }
}

// 桌边和两块门牌都在屋外，保留进屋的旧交互。朝北是 z 递减方向。
export const points = [
  point('ridgeBreakfast', '多备的早餐', 'npc', 5.5, 4.7, 'village'),
  point('ridgeGate', '北岭山道', 'exit', 3.6, -6.9, 'village'),
  point('ridgeChimeSign', '钟匠门楣', 'object', -6.3, 1.8, 'village'),
  point('ridgeBreadSign', '面粉袋旁', 'object', 8, 1.9, 'village'),

  point('ridgeHome', '回晨曦村', 'exit', 0, 15),
  point('ridgeCourier', '邮差阿谷', 'npc', 4, 14),
  point('ridgePass', '北岭界碑', 'object', 8, 11.5),
  point('ridgePine', '歪松', 'puzzle', 0, 11.5),
  point('ridgeSign', '倒下的路牌', 'object', -5, 13),
  point('ridgeShovel', '大雪铲', 'object', -10, 14),
  point('ridgeLadder', '回头坡木梯', 'object', -5, 9),
  point('ridgeSlopeChest', '木梯后的箱子', 'chest', -8, 10),

  point('ridgeBirds', '雪翎鸟', 'npc', -8.5, 6.5),
  point('ridgeLoft', '驿站鸟棚', 'object', -11, 3),
  point('ridgeDesk', '分信台', 'puzzle', -5, 4),
  point('ridgePhoto', '窗边的旧照', 'puzzle', 2, 7.5),
  point('ridgeDrum', '回铃筒', 'puzzle', -2, 7.5),
  point('ridgeFire', '禾婶的炉火', 'rest', -1, 4.5),
  point('ridgeBell', '四格试线板', 'puzzle', -4, 1),
  point('ridgeCable', '牵引台', 'puzzle', 5, 4.5),
  point('ridgeVise', '工棚台钳', 'object', 9, 7),
  point('ridgeRack', '折梯', 'object', 10.5, 4),
  point('ridgeGearChest', '原料架后', 'chest', 10, 1),
  point('ridgeRivets', '铆钉机', 'object', 6, 1),
  point('ridgeEscort', '风口吊桥', 'object', 0, 1),

  point('ridgeLetter', '北岸守铃人', 'npc', 0, -6.5),
  point('ridgeNorth', '北岸邮车站', 'rest', -4.5, -6.5),
  point('ridgeSeat', '空副座', 'puzzle', -9, -6.5),
  point('ridgePress', '验印槽', 'puzzle', 5, -6.5),
  point('ridgeTrace', '记录鼓', 'puzzle', 9, -9),
  point('ridgePost', '回程邮袋', 'puzzle', 3.5, -10),
  point('ridgeFork', '三路坡', 'puzzle', -1.5, -10),
  point('ridgeHarbor', '沿河去雾港', 'exit', -11, -11.5),
  point('ridgeGrove', '走进林海', 'exit', 11, -13.5),
  point('ridgeSalt', '翻山去白盐原', 'exit', -4.5, -15),
  point('ridgeCapital', '地下王城', 'exit', 3.5, -15)
]

export const replies = ['我们到了', '山那边也有人', '明早请多烤一张饼']
export function ridgeReply(s: GameState): string {
  return replies[s.puzzle.ridgeReply - 1] || ''
}

export const items: Item[] = [
  ['ridgeEnvelope', '北岭退信封', '封口印着半枚雪松，背面盖了「查无此村」。'],
  ['ridgeCard', '印花明信片', '钟匠、面包师和一只小白鸽各在角上盖了一枚印。'],
  ['ridgePrint', '断线拓片', '一面是生了锈的钳齿印，一面留给记录鼓。'],
  ['ridgeMap', '阿谷的旧路图', '北岭的三条商路都通往山下。把它铺在三路坡的车辕上。']
].map(([id, name, description]) => ({ id, name, description, power: 0, price: 0, slot: 'quest' }))

export const routes = [
  {
    id: 'ridgeHarbor',
    map: 'harbor',
    name: '雾港',
    path: '向西沿河',
    note: '今晚有两艘船，都说自己叫小满。'
  },
  { id: 'ridgeGrove', map: 'grove', name: '林海', path: '向东进林', note: '请别再派人跟着喊声进林子了。' },
  {
    id: 'ridgeSalt',
    map: 'salt',
    name: '白盐原',
    path: '北翻背风坡',
    note: '我们多带了一副帐杆。每年都是。'
  },
  {
    id: 'ridgeCapital',
    map: 'capital',
    name: '地下王城',
    path: '沿交点下山',
    note: '信号在山腹交会，石门露出来了。'
  }
] as const

export function availableRoutes(s: GameState) {
  return routes.filter((r) => landReady(r.map) && (r.map !== 'capital' || canVisitCapital(s)))
}

export function visible(s: GameState, id: string): boolean {
  const f = s.flags
  if (!f.dawn || s.party.length !== 4) return false
  switch (id) {
    case 'ridgeBreakfast':
      return true
    case 'ridgeGate':
      return !!f.ridgeBreakfast
    case 'ridgeChimeSign':
    case 'ridgeBreadSign':
      return !!f.ridgeSigns
    case 'ridgeHome':
      return true
    case 'ridgeCourier':
      return !f.ridgeLadder
    case 'ridgePass':
      return !!f.ridgeCourier
    case 'ridgePine':
      return !!f.ridgeLoop
    case 'ridgeSign':
      return !!f.ridgeProof
    case 'ridgeShovel':
    case 'ridgeLadder':
      return !!f.ridgeSign
    case 'ridgeSlopeChest':
      return !!f.ridgeLadder
    case 'ridgeBirds':
      return !!f.ridgeLadder && !f.ridgeBirds
    case 'ridgeDesk':
    case 'ridgeDrum':
    case 'ridgePhoto':
      return !!f.ridgeLadder
    case 'ridgeLoft':
      return !!f.ridgeSigns || (!!f.ridgeNest && !f.ridgeBirds)
    case 'ridgeFire':
      return !!f.ridgeBirds
    case 'ridgeBell':
      return !!(f.ridgeDesk && f.ridgeDrum)
    case 'ridgeCable':
      return !!(f.ridgeBell && f.ridgePhoto) && !f.ridgeAnchor
    case 'ridgeVise':
      return !!(f.ridgeBell && f.ridgePhoto)
    case 'ridgeRack':
      return !!f.ridgeArrow && !f.ridgeRack
    case 'ridgeGearChest':
      return !!f.ridgeRack
    case 'ridgeRivets':
      return !!f.ridgeAnchor && !f.ridgeRivets
    case 'ridgeEscort':
      return !!(f.ridgeBell && f.ridgeRivets) && !f.ridgeEscort
    case 'ridgeNorth':
    case 'ridgeLetter':
      return !!f.ridgeEscort
    case 'ridgeSeat':
    case 'ridgePress':
      return !!f.ridgeLetter
    case 'ridgeTrace':
      return !!f.ridgePress
    case 'ridgePost':
      return !!f.ridgeTrace
    case 'ridgeFork':
      return !!f.ridgeOpen
    default:
      return !!f.ridgeOpen && availableRoutes(s).some((r) => r.id === id)
  }
}

export function objective(s: GameState): { text: string; ids: string[] } {
  const f = s.flags
  const target = (text: string, ...ids: string[]) => ({ text, ids })
  if (s.map === 'village') {
    if (!f.ridgeBreakfast) return target('面包坊门前 · 赴幼龙的早餐之约', 'ridgeBreakfast')
    if (!f.ridgeCourier) return target('上北岭，把退信封交给邮差', 'ridgeGate')
    return target(f.ridgeOpen ? '乘车回北岸总站，去三路坡看旧路图' : '从北门的岔路回北岭', 'ridgeGate')
  }
  if (!f.ridgeCourier) return target('把信封交给邮差阿谷', 'ridgeCourier')
  if (f.ridgeLoop && !s.puzzle.ridgeMark) return target('在歪松旁选一处留下记号', 'ridgePine')
  if (!f.ridgeProof)
    return target(f.ridgeLoop ? '再穿过界碑，找找刚才的记号' : '跟车试路，穿过界碑', 'ridgePass')
  if (!f.ridgeSign) return target('循旧车辙抬起倒下的路牌', 'ridgeSign')
  if (!f.ridgeLadder) return target('放下回头坡木梯，接通南岸', 'ridgeLadder')
  if (!f.ridgeBirds)
    return f.ridgeNest
      ? target('把巢草送回鸟棚，或回头赶走大鸟', 'ridgeLoft', 'ridgeBirds')
      : target('帮雪翎鸟解围，取回分信台的铜夹', 'ridgeBirds')
  if (!f.ridgeDesk) return target('到分信台夹起破损的值班簿', 'ridgeDesk')
  if (!f.ridgeDrum) return target('按住回铃筒的停杆，听一听', 'ridgeDrum')
  if (!f.ridgeBell)
    return target(f.ridgeWire ? '亲手补上对岸空出的那一拍' : '在铃房试一试，哪一根线有人听？', 'ridgeBell')
  if (!f.ridgePhoto) return target('把旧照片和窗外的石桥对齐', 'ridgePhoto')
  if (!f.ridgeArrow) return target('到工棚，用弓把承重绳送过峡谷', 'ridgeCable')
  if (!f.ridgeAnchor) return target('在南岸找个牢靠的锚点', 'ridgeCable')
  if (!f.ridgeRivets) return target('压住新桥板，阻止铆钉机拆桥', 'ridgeRivets')
  if (!f.ridgeBridge) return target('到桥头放下吊桥', 'ridgeEscort')
  if (!f.ridgeEscort) return target('护送第一班邮车到北岸', 'ridgeEscort')
  if (!f.ridgeLetter) return target('过桥，把副座上的旧信交给石伯', 'ridgeLetter')
  if (!f.ridgePress) return target('把面包坊的退信封放进验印槽', 'ridgePress')
  if (!f.ridgeTrace) return target('把剪痕拓片与记录鼓的新刻度对照', 'ridgeTrace')
  if (!f.ridgeOpen) return target('写一封寄回晨曦村的信，放进回程袋', 'ridgePost')
  const route = routes[s.puzzle.ridgeRoute - 1]
  if (route && visible(s, route.id)) return target(route.path + '，前往' + route.name, route.id)
  return target(
    canVisitCapital(s) ? '方向线相交了，去三路坡看看山腹' : '在三路坡铺开路图，挑一张求助便条',
    'ridgeFork'
  )
}

export function quests(s: GameState): { name: string; text: string; done: boolean }[] {
  const f = s.flags
  const list = [
    {
      name: '北岭驿站',
      done: !!f.ridgeOpen,
      text: f.ridgeOpen
        ? '回信「' + ridgeReply(s) + '」已收寄。'
        : s.map === 'ridge' || s.map === 'village'
          ? objective(s).text
          : '回到晨曦村，经北门去北岭。'
    }
  ]
  if (f.ridgeCourier)
    list.push({
      name: '查无此村',
      done: !!f.ridgeTrace,
      text: f.ridgeTrace
        ? '旧线早已剪断。幼龙坠山的那一天，山里又传来了信号。'
        : '到北岸总站核对退信封上的半枚雪松印。'
    })
  if (f.ridgeLadder) {
    const boxes = Number(!!f.ridgeSlopeChest) + Number(!!f.ridgeGearChest)
    list.push({ name: '北岭的宝箱', text: '回头坡木梯与工棚上层 · ' + boxes + ' / 2', done: boxes === 2 })
  }
  if (f.ridgeSigns) {
    const missing = [
      !f.ridgeChimeSign && '钟匠小屋',
      !f.ridgeBreadSign && '面包坊',
      !f.ridgeLoft && '驿站鸟棚'
    ].filter(Boolean)
    list.push({
      name: '盖错的印',
      done: !missing.length,
      text: missing.length ? '为' + missing.join('、') + '挂回门牌。' : '三块门牌都回家了。'
    })
  }
  if (f.ridgeShovel)
    list.push({
      name: '谁把路铲回来的',
      done: !!f.ridgeSnow,
      text: f.ridgeSnow
        ? '每绕一圈，阿谷都把送信的路再铲一遍。'
        : !f.ridgePine
          ? '找找歪松下的旧印。'
          : !f.ridgeWindow
            ? '看看工棚窗前的浅印。'
            : '去南岸炉边，看看谁的靴底在滴水。'
    })
  if (f.ridgeEscort)
    list.push({
      name: '第一封信',
      done: !!f.ridgeLetter,
      text: f.ridgeLetter ? '已送达。谁都没能记起当年的笑话。' : '找北岸守铃人签收。'
    })
  if (f.ridgeTickets)
    list.push({
      name: '第一班车的空座',
      done: !!f.ridgeSeat,
      text: f.ridgeSeat ? '两位守铃人结伴去晨曦村吃午饭。' : '在邮车副座挑出两人都有人替班的车次。'
    })
  if (f.ridgeOpen)
    list.push({
      name: '三条商路',
      done: canVisitCapital(s),
      text:
        '方向线 · ' +
        REGIONS.filter((r) => s.journey?.regions.includes(r)).length +
        ' / 3。' +
        (canVisitCapital(s) ? '交点在山腹，三条路仍可往返。' : '带回两条线，找出信号的来源。')
    })
  return list
}
