import type { GameState, Item, Landmark, Pos } from '../game'

function point(id: string, name: string, kind: Landmark['kind'], x: number, z: number): Landmark & Pos {
  return { id: 'postroad' + id, name, map: 'postroad', kind, x, z }
}

export const points = [
  point('Back', '回教堂的山路', 'exit', 10, 11),
  point('Box', '闩上的大信箱', 'puzzle', 6, 10),
  point('Qing', '小驿卒豆青', 'npc', 9, 7),
  point('Sign', '翻倒的里程牌', 'puzzle', 9, 1),
  point('Seat', '沟边石座', 'puzzle', 5, 3),
  point('Bridge', '河堤料堆', 'puzzle', 2, 8),
  point('Rope', '对岸的旧索', 'object', -4, 8),
  point('Duck', '鸭塘九号', 'puzzle', -9, 8),
  point('Rail', '鸭塘木栏', 'puzzle', -10, 4),
  point('Yard', '旧九号院', 'puzzle', -9, -1),
  point('Wood', '秤台下的木签', 'object', -10, -5),
  point('Gate', '旧门楼', 'puzzle', -3, 3),
  point('Arch', '石拱内水门', 'puzzle', -2, -2),
  point('Map', '棚下旧路图', 'puzzle', 3, -4),
  point('Bench', '水门后长凳', 'puzzle', -2, -6),
  point('Register', '登记箱', 'object', -8, -10),
  point('Send', '发出箱', 'object', -4, -10),
  point('Proxy', '代收箱', 'object', 0, -10),
  point('Inside', '里墙窄口', 'puzzle', 4, -9),
  point('Hatch', '墙后的收信门', 'puzzle', 8, -11),
  point('Hold', '待领格', 'puzzle', 3, -14)
]

export const items: Item[] = [
  {
    id: 'postroadStamp',
    name: '水门九号邮戳',
    slot: 'quest',
    price: 0,
    power: 0,
    description: '缺齿朝上，水线横过拱脚。水门九号，转山内第一室。'
  }
]

export const addresses = ['postroadDuck', 'postroadYard', 'postroadArch']
export const bins = ['postroadRegister', 'postroadSend', 'postroadProxy', 'postroadInside']

export function visible(s: GameState, id: string) {
  const f = s.flags
  switch (id) {
    case 'postroadBack':
    case 'postroadBox':
      return true
    case 'postroadQing':
      return !!f.postroadBox
    case 'postroadSign':
      return !!f.postroadLetter
    case 'postroadSeat':
      return !!f.postroadSign
    case 'postroadBridge':
      return !!f.postroadSeat
    case 'postroadRope':
      return !!f.postroadBridge
    case 'postroadGate':
      return !!f.postroadRope
    case 'postroadDuck':
      return !!f.postroadRules
    case 'postroadYard':
    case 'postroadArch':
      return !!f.postroadLine
    case 'postroadWood':
      return !!(f.postroadDuck && f.postroadYard)
    case 'postroadRail':
      return !!f.postroadWood
    case 'postroadMap':
      return !!f.postroadSeal
    case 'postroadBench':
      return !!f.postroadMap
    case 'postroadHatch':
      return !!(f.postroadTest || f.postroadSent)
    case 'postroadHold':
      return !!f.postroadCaught
    default:
      return bins.includes(id) && !!f.postroadBench
  }
}

export function objective(s: GameState) {
  const f = s.flags
  const goal = (text: string, ...ids: string[]) => ({ text, ids })
  if (!f.postroadBox) return goal('箱子里有人，先把他救出来', 'postroadBox')
  if (!f.postroadLetter) return goal('找豆青，照照最后一封退信', 'postroadQing')
  if (!f.postroadSign) return goal('找上坡那块翻倒的里程牌', 'postroadSign')
  if (!f.postroadSeat) return goal('接上石座的沟，试试水往哪儿流', 'postroadSeat')
  if (!f.postroadBridge) return goal('在河堤搭一座两头稳的漂木桥', 'postroadBridge')
  if (!f.postroadRope) return goal('过桥，在对岸系牢旧索', 'postroadRope')
  if (!f.postroadLine) return goal('上门楼读规矩，查清门前的水位线', 'postroadGate')
  const missing = addresses.filter((key) => !f[key])
  if (missing.length) return goal('翻门牌、看铰链和脚下，三处都投空纸', ...missing)
  if (!f.postroadSeal) return goal('在水门将缺齿印与信上的邮戳对齐', 'postroadArch')
  if (!f.postroadMap) return goal('查棚下的旧图，找水门背后那条路', 'postroadMap')
  if (!f.postroadBench) return goal('顺图找长凳下的暗闩', 'postroadBench')
  if (f.postroadTest) return goal('去墙后拉开小门，看看空纸还在吗', 'postroadHatch')
  const untried = bins.filter((key) => !f[key])
  if (untried.length) return goal('各投一张试纸，看看纸去了哪儿', ...untried)
  if (!f.postroadSent) return goal('在里墙窄口安排人接信，再投真信', 'postroadInside')
  if (!f.postroadCaught) return goal('到墙后，等纸落定再接住', 'postroadHatch')
  if (!s.journey?.evidence) return goal('让信等它的主人，查收信戳，补全路图', 'postroadHold')
  return goal('带着新邮戳沿旧桥回教堂', 'postroadBack')
}

export function quests(s: GameState) {
  const f = s.flags
  const done = !!s.journey?.evidence
  const entries = [
    {
      name: '拱里九号',
      text: done ? '水门九号邮戳 · 转山内第一室，信还在待领格。' : objective(s).text,
      done
    },
    {
      name: '新门牌',
      text: f.postroadRail
        ? '此户已亲自确认。纸背还有一个泥点。'
        : f.postroadWood
          ? '去鸭塘木栏，给那只鸭子挂上新门牌'
          : f.postroadDuck
            ? '旧九号院的秤台下也许有废木签'
            : '在鸭塘试投一张空纸',
      done: !!f.postroadRail
    }
  ]
  if (f.postroadLetter)
    entries.push({
      name: '无名信 · 试投索引',
      text: [
        '拱里，九……，朝水。缺齿戳。',
        f.postroadDuck ? '鸭塘 · 鱼纹，蹼印。' : '',
        f.postroadYard ? '院子 · 整拱，九仓收货。' : '',
        f.postroadArch ? '水门 · 缺齿，空纸向内。' : ''
      ].join(''),
      done: !!f.postroadSeal
    })
  return entries
}
