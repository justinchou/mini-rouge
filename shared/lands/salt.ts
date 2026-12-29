import type { GameState, Item, Landmark, Pos } from '../game'
import { GEAR } from '../balance'
import { canRelay, canVisitCapital } from '../journey'
import { landReady } from './index'

function point(id: string, name: string, kind: Landmark['kind'], x: number, z: number): Landmark & Pos {
  return { id, name, kind, map: 'salt', x, z }
}

export const points = [
  point('saltStation', '南口车站', 'exit', 0, 15),
  point('saltTickets', '看雪邮车', 'puzzle', -5, 15),
  point('saltCart', '朔的换水车', 'npc', 5, 15),
  point('saltFamily', '老梁一家', 'npc', 9, 15),
  point('saltShuo', '搭帐师朔', 'npc', 0, 11.5),
  point('saltPot', '水边南帐', 'object', -4, 11),
  point('saltHoof', '水边中帐', 'object', -4, 7.5),
  point('saltPin', '水边北帐', 'object', -4, 4),
  point('saltLight', '路边北帐', 'object', 4, 4),
  point('saltFruit', '路边中帐', 'object', 4, 7.5),
  point('saltWheel', '路边南帐', 'object', 4, 11),
  point('saltStove', '营火与炉架', 'rest', 0, 8),
  point('saltHook', '第七只挂钩', 'puzzle', 0, 4.5),
  point('saltRope', '发水总绳', 'puzzle', -8, 11),
  point('saltBench', '搭帐凳', 'object', -10, 14.5),
  point('saltShoes', '槽边鞋印', 'puzzle', -11, 8),
  { ...point('saltHerd', '惊散的驮队', 'enemy', -8, 5), monster: 'packBeast' as const },
  point('saltSeam', '缝袋摊', 'puzzle', 8, 11),
  point('saltCarrier', '送水人', 'npc', 11, 8),
  point('saltPouch', '翻边水袋', 'object', 8, 5),
  point('saltTrack', '西沟蹄印', 'puzzle', -11, 1),
  point('saltKnee', '北岔卧痕', 'object', -11, -3),
  point('saltSignal', '灯坡双罩', 'puzzle', 0, 1),
  point('saltShard', '反光盐片', 'object', 4, 0),
  point('saltShelter', '东脊凿记', 'puzzle', 11, 1),
  point('saltRail', '涸井矮栏', 'object', 11, -3),
  point('saltSample', '炉边旧帐', 'object', -4, 0),
  point('saltWest', '西地', 'puzzle', -7, -3),
  point('saltMiddle', '中地', 'puzzle', 0, -2.5),
  point('saltEast', '东地', 'puzzle', 7, -3),
  point('saltMap', '三片地的拓印', 'puzzle', -3.5, -4.5),
  point('saltDoor', '第七顶帐篷', 'puzzle', 3.5, -5.5),
  point('saltPoles', '脊杆垫石', 'puzzle', 0, -6.5),
  point('saltDitch', '三道沟', 'puzzle', 0, -10),
  point('saltWind', '门灯架', 'puzzle', 4, -9),
  point('saltPractice', '帐背风旗', 'puzzle', -4, -8),
  point('saltBeast', '宽蹄老兽', 'object', -8, -7),
  // 西北角是帐内。内外通过两道帘相接，地理方位保持不变。
  point('saltLan', '兰姑', 'npc', -7, -11),
  point('saltCases', '旧行李', 'puzzle', -11, -11),
  point('saltJi', '小霁', 'npc', -10, -15),
  point('saltLiang', '修车匠老梁', 'npc', -6.5, -15),
  point('saltCurtain', '内帘', 'exit', -3.5, -13),
  point('saltNeedle', '铜针架', 'puzzle', 0, -14),
  point('saltWell', '结晶井', 'npc', 4, -14),
  point('saltWater', '夜里的水槽', 'object', 8, -6.5),
  point('saltSpring', '泉头村', 'object', 11, -10),
  point('saltDune', '沙尾村', 'object', 11, -14),
  point('saltRelay', '井边小旗', 'puzzle', 7.5, -11),
  point('saltPeg', '旧杆底', 'object', 7.5, -15)
]

export const items: Item[] = [
  ...GEAR.salt,
  {
    id: 'saltFoot',
    name: '门杆的铜脚',
    slot: 'quest',
    power: 0,
    price: 0,
    description: '边缘有一道扁槽，压进地上旧孔就能拓出轮廓。内侧刻着「背风开，迎风压」。'
  }
]

export const homes = ['saltPot', 'saltHoof', 'saltPin', 'saltLight', 'saltFruit', 'saltWheel']
export const sites = ['saltWest', 'saltMiddle', 'saltEast']
export const evidence = ['saltKnee', 'saltShard', 'saltRail']
export const passage = (s: GameState) => canVisitCapital(s) && landReady('capital')
export const roaming = (s: GameState) => s.journey?.choices.salt === 'roam'
export const inspected = (s: GameState, id: string) => s.flags[id + 'Ash'] && s.flags[id + 'Print']
export const plates = (s: GameState) => homes.every((id) => s.flags[id])
export const ready = (s: GameState) => !!(s.flags.saltWater && s.flags.saltSpring && s.flags.saltDune)
const inside = (s: GameState) => s.map === 'salt' && s.entry === 'saltLan'
const indoors = ['saltLan', 'saltLiang', 'saltCases', 'saltJi', 'saltCurtain']

export function visible(s: GameState, id: string): boolean {
  if (!s.flags.ridgeOpen || s.party.length !== 4 || inside(s) !== indoors.includes(id)) return false
  const f = s.flags,
    roam = roaming(s)
  if (homes.includes(id)) return !!f.saltSpoon && !roam
  if (sites.includes(id)) return !!f.saltPick && !roam
  switch (id) {
    case 'saltStation':
    case 'saltStove':
      return true
    case 'saltCart':
    case 'saltFamily':
      return roam
    case 'saltShuo':
      return !roam
    case 'saltShoes':
    case 'saltSeam':
      return !!f.saltSpoon
    case 'saltBench':
      return !!f.saltShoes
    case 'saltRope':
      return plates(s) || !!f.saltShoe
    case 'saltHook':
      return !!f.saltCount
    case 'saltHerd':
      return !!f.saltKettle && !f.saltHerd
    case 'saltCarrier':
      return !!f.saltBag && !roam
    case 'saltTrack':
      return !!f.saltHerd
    case 'saltKnee':
      return !!f.saltTrack
    case 'saltSignal':
      return !!f.saltHerd && !!s.journey?.choices.harbor
    case 'saltShard':
      return !!f.saltSignal
    case 'saltPouch':
      return !!f.saltHerd && !!s.journey?.choices.grove
    case 'saltShelter':
      return !!f.saltPouch
    case 'saltRail':
      return !!f.saltShelter
    case 'saltSample':
      return !!f.saltFoot && !roam
    case 'saltMap':
      return !!f.saltPick
    case 'saltDoor':
      return !!f.saltPlot && !roam
    case 'saltPoles':
      return !!f.saltFrame && !roam
    case 'saltDitch':
      return !!f.saltPoles && !roam
    case 'saltWind':
      return !!f.saltDitch && !roam
    case 'saltBeast':
    case 'saltPractice':
      return !!f.saltBowl && !f.saltWind
    case 'saltCurtain':
    case 'saltLan':
      return !!f.saltWind && !roam
    case 'saltLiang':
      return !!f.saltCups && !roam
    case 'saltCases':
    case 'saltJi':
      return !!f.saltChop && !roam
    case 'saltTickets':
      return !!f.saltName
    case 'saltNeedle':
      return !!f.saltNeedle
    case 'saltWell':
    case 'saltSpring':
    case 'saltDune':
      return !!f.saltBearing
    case 'saltWater':
      return !!f.saltCarry
    case 'saltRelay':
      return !!f.relaySaltStart && (canRelay(s, 'salt') || !!f.relaySaltSent)
    case 'saltPeg':
      return !!f.relaySaltEcho && (canRelay(s, 'salt') || !!f.relaySaltHook)
    default:
      return false
  }
}

const target = (text: string, ...ids: string[]) => ({ text, ids })

function relayGoal(s: GameState) {
  const f = s.flags
  if (!f.relaySaltStart)
    return roaming(s)
      ? target('在南口换水车向朔借三块帐布和杆子', 'saltCart')
      : target('向石灶旁的朔借三块新帐布', 'saltShuo')
  if (!f.relaySaltEcho) return target('看井边旗头，按今天的风搭一只耳朵', 'saltRelay')
  if (!f.relaySaltHook) return target('按住新绳，看看还有什么在拨针', 'saltPeg')
  return target('回井边，请朔试着给王城捎个信', 'saltRelay')
}

export function objective(s: GameState): { text: string; ids: string[] } {
  const f = s.flags,
    j = s.journey
  if (inside(s)) {
    if (!f.saltCups) return target('交给兰姑第七只勺，为门里的人摆杯', 'saltLan')
    if (!f.saltChop) return target('请门边的老梁给自己添一双筷子', 'saltLiang')
    if (!f.saltCup) return target('翻看行李中的杯子，把旧杯交给老梁', 'saltCases')
    if (!f.saltName) return target('坐到女孩对面，试着给她递水', 'saltJi')
    return target(f.saltNeedle ? '从内帘回到营地' : '掀帘回营，铜针还在门外横梁上', 'saltCurtain')
  }
  if (!f.saltSpoon) return target('听搭帐师朔点数，领一只木勺', 'saltShuo')
  if (!plates(s)) return target('到两排帐前核对实物，替六家挂好发水牌', ...homes.filter((id) => !f[id]))
  if (!f.saltCount) return target('把总绳拉直，翻发水单查缺的人', 'saltRope')
  if (!f.saltKettle) return target('找出炉架上空过的勺位，听听茶壶', 'saltHook')
  if (!f.saltHerd) return target('去水槽边帮一帮受惊的驮队', 'saltHerd')
  if (!f.saltFoot) {
    const routes = [f.saltTrack ? 'saltKnee' : 'saltTrack']
    const clues = ['西沟蹄印']
    if (j?.choices.harbor) {
      routes.push(f.saltSignal ? 'saltShard' : 'saltSignal')
      clues.push('灯坡双罩')
    }
    if (j?.choices.grove) {
      routes.push(f.saltShelter ? 'saltRail' : f.saltPouch ? 'saltShelter' : 'saltPouch')
      clues.push('东脊水袋')
    }
    return target('找回门杆铜脚 · ' + clues.join('、'), ...routes)
  }
  if (!f.saltPick) return target('向缝袋摊借针，把三片旧地掸出来', 'saltSeam')
  const pending = sites.filter((id) => !inspected(s, id))
  if (!f.saltSample) pending.push('saltSample')
  if (pending.length) return target('看炉边旧帐，三地逐一验灶、拓孔', ...pending)
  if (!f.saltPlot) return target('把旧帐的两条规矩压在三张拓印上', 'saltMap')
  if (!f.saltFrame) return target('循风试插门框，用路上所得复核门向', 'saltDoor')
  if (!f.saltPoles) return target('寻找两处脊杆垫石，把横梁架平', 'saltPoles')
  if (!f.saltDitch) return target('在三道沟试放盐珠，安好排水口', 'saltDitch')
  if (!f.saltShade) return target('试挂门灯，给灯装一面窗罩', 'saltWind')
  if (!f.saltBowl) return target('把木勺递进门，拼起灰蓝织边', 'saltDoor')
  if (!f.saltWind)
    return target('到门灯架迎风立桩 · 也可先试风、请老兽帮忙', 'saltWind', 'saltPractice', 'saltBeast')
  if (!f.saltName) return target('走进第七顶帐篷，看看谁掀起了帘子', 'saltDoor')
  if (!f.saltNeedle) return target('取下横梁上的铜针', 'saltDoor')
  if (!f.saltBearing) return target('去结晶井，分清风声与地底的回音', 'saltNeedle')
  if (!ready(s)) {
    const water = [f.saltCarry ? 'saltWater' : 'saltWell', 'saltSpring', 'saltDune']
    return target('帮守井人搬一趟水，到东脊的两村换袋', ...water.filter((id) => !f[id]))
  }
  if (!j?.choices.salt) return target('到挂勺处试摆路线牌，和朔商量明年的事', 'saltHook')
  if (canRelay(s, 'salt')) return relayGoal(s)
  return target(passage(s) ? '南口车站可去王城或回三路坡' : '从南口车站回三路坡', 'saltStation')
}

export function quests(s: GameState) {
  const j = s.journey,
    f = s.flags
  if (!j?.visited.includes('salt')) return []
  const list: { name: string; text: string; done: boolean }[] = []
  const log = (name: string, done: boolean, text: string) => list.push({ name, done: !!done, text })
  log(
    '白盐原 · 第七顶帐篷',
    !!j.choices.salt,
    j.choices.salt
      ? (roaming(s) ? '商队带着七块门牌出发，冬营留下路标。' : '朔为夜行的人守井，第七只杯柄朝左。') +
          '铜针指东南。学会按旧桩孔复原建筑。'
      : objective(s).text
  )
  if (f.saltFoot)
    log(
      '背风开，迎风压',
      true,
      evidence
        .map((key, i) => f[key] && ['西沟卧痕开口向东。', '灯坡门布朝着东脊。', '东脊图中卸货槽朝日出。'][i])
        .filter(Boolean)
        .join('')
    )
  if (f.saltName) {
    log('找回小霁的名字', true, '木杯柄一转，老梁喊出了小霁和兰姑的名字。')
    log('第一场雪', true, '已遗失。老梁记不起那场雪。小霁可以讲给他听。')
    log(
      '第一班去看雪的车',
      f.saltSnow,
      f.saltSnow
        ? '父女一起看了新雪，漏水的帽子里夹着松针。'
        : f.saltTickets
          ? '在南口邮车试排两人的座位。'
          : '向' + (roaming(s) ? '换水车旁' : '帐篷里') + '的老梁领取两张空票。'
    )
  }
  if (f.saltSpoon) {
    log(
      '一双忘在风里的鞋',
      f.saltCoat,
      f.saltCoat
        ? '朔换上新鞋，把叠盐护胸送给了我们。'
        : f.saltShoe
          ? '去发水总绳给压坠找个替身。'
          : f.saltShoes
            ? '在搭帐凳下找找。'
            : '看看水槽边的两排脚印。'
    )
    log(
      '不会漏的水袋',
      f.saltTea,
      f.saltTea
        ? '送水人用第一袋清水泡了星露茶。'
        : f.saltBag
          ? '把补过的水袋送到' + (roaming(s) ? '南口换水车。' : '东脊送水人手里。')
          : '在缝袋摊找一找漏口。'
    )
  }
  if (canRelay(s, 'salt') || j.relays.includes('salt'))
    log(
      '风里的门',
      j.relays.includes('salt'),
      j.relays.includes('salt')
        ? j.relays[0] === 'salt'
          ? '朔紧、松、紧，按住第 4 格留空。'
          : '朔在第 ' + s.puzzle.relaySaltBeat + ' 格接上绳。东南铜针敲了王城。'
        : relayGoal(s).text
    )
  return list
}
