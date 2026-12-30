import { ROLES, type GameState, type Panel, type Role } from '../shared/game'
import { cast, type Persona } from './models/npc/cast'

// 只在剧情里开口的人物，用随身物件代替头像。
export const guests = {
  churchGuard: { name: '铜像守卫', icon: 'guard' },
  towerGuard: { name: '铜卫长', icon: 'guard' },
  ridgeGuard: { name: '铜卫', icon: 'sword' },
  harborSkipper: { name: '河船老大', icon: 'boat' },
  harborOilKeeper: { name: '灯油铺掌柜', icon: 'shop' },
  groveApprentice: { name: '药童', icon: 'herb' },
  saltVendor: { name: '摊主', icon: 'shop' },
  springElder: { name: '泉头村老人', icon: 'home' },
  sandKids: { name: '沙尾村的孩子们', icon: 'boat' },
  littleCourier: { name: '小个子的信差', icon: 'letter' },
  nightWatch: { name: '守夜人', icon: 'moon' },
  driver: { name: '车夫', icon: 'wheel' },
  boatChild: { name: '船上的小孩', icon: 'boat' },
  yardClerk: { name: '九仓收货人', icon: 'box' }
}

export type Speaker = Persona | Role | keyof typeof guests
export function isGuest(speaker: Speaker): speaker is keyof typeof guests {
  return Object.hasOwn(guests, speaker)
}
export type Passage = {
  text: string
  speaker?: Speaker
  name?: string
  hidden?: boolean
  prefix?: string
}

const villagers = new Map<string, Speaker>([
  ['铜像守卫', 'churchGuard'],
  ['铜卫', 'ridgeGuard'],
  ['河船老大', 'harborSkipper'],
  ['药童', 'groveApprentice'],
  ['摊主', 'saltVendor'],
  ['老板娘', 'harborCook'],
  ['巡林人青禾', 'groveQing'],
  ['孩子', 'capitalChild'],
  ['值守人', 'capitalRelief']
])
for (const id of Object.keys(cast) as Persona[]) villagers.set(cast[id].name, id)
const roles = Object.keys(ROLES) as Role[]
const profiles = { ...cast, ...ROLES, ...guests }

// 标题不总是姓名。这里仅登记没有署名的口头对白，不把信、题字和机关提示当作发言。
const byTitle = new Map<string, Speaker>([
  ['邮差阿谷', 'ridgeCourier'],
  ['怎么又是你', 'ridgeCourier'],
  ['谁把路铲回来的', 'ridgeCourier'],
  ['又到交班时', 'ridgeLetter'],
  ['汤铺门前的渔户', 'harborFisher'],
  ['水手小葵', 'harborKwai'],
  ['掌舵人麦姨', 'harborDock'],
  ['灯油铺', 'harborOilKeeper'],
  ['三张黑纸', 'harborOilKeeper'],
  ['谁家先开饭', 'harborOilKeeper'],
  ['第三下才收摊', 'harborKwai'],
  ['无人领航，收缆', 'harborLan'],
  ['小栎想往哪边走？', 'groveOak'],
  ['矮一点的路', 'groveOak'],
  ['门板上的名册', 'groveCen'],
  ['朝外的一刀', 'groveOak'],
  ['那声师父', 'groveCen'],
  ['空筐排练', 'groveQing'],
  ['搭帐师朔', 'saltShuo'],
  ['一只空碗', 'saltJi'],
  ['炉边的女人', 'saltLan'],
  ['端汤的人', 'saltLiang'],
  ['两张空票', 'saltLiang'],
  ['缝袋摊', 'saltVendor'],
  ['泉头村', 'springElder'],
  ['夜里也有人来', 'littleCourier'],
  ['树冠的灯', 'nightWatch'],
  ['远户的窗', 'driver'],
  ['留守的缆工', 'capitalKeeper'],
  ['窗边的老人', 'capitalWen'],
  ['水落三尺见旧城', 'capitalWen'],
  ['借你一扇窗', 'capitalChild'],
  ['守护者闻砚', 'capitalWen'],
  ['窗台朝南', 'capitalWen'],
  ['四只软木塞', 'capitalBoatman'],
  ['扶栏边的两位渡工', 'capitalBoatman'],
  ['当班人阿榆', 'outpostYu'],
  ['灶边的筷筒', 'outpostYu'],
  ['岩后的听雪板', 'outpostYu'],
  ['小驿卒豆青', 'postroadQing'],
  ['闩上的大信箱', 'postroadQing'],
  ['旧九号院', 'yardClerk'],
  ['待领格', 'postroadQing'],
  ['候潮员满灯', 'seabedMan']
])

// 这几页省略了说话人或混入了别人的回信。按引号顺序标记，null 保留为书面文字。
type Parts = (Speaker | 'lead' | null)[]
const points = new Map<string, Parts>([
  ['postroadQing', [null]], // 信上的地址和邮戳小字。豆青答话时用同标题的 postroadAside。
  ['postroadGate', [null]], // 门楼刻着的投递规矩。
  ['summitBook', ['capitalWen', 'lead']],
  ['summitStone', ['boatChild']],
  ['summitReceipt', ['summitReceipt']]
])
const parts = new Map<string, Parts>([
  ['给面包坊的退信', ['baker', 'lead', 'baker', 'lead']],
  ['查无此村', [null, 'baker', 'lead']],
  ['还是这里', ['ridgeCourier', 'lead', 'ridgeCourier']],
  ['倒着走的引航员', ['harborLan', 'lead', 'harborLan']],
  ['停井眼，通浪花', [null, 'harborLan', 'lead', 'harborLan']],
  ['缺口叠在一起', ['harborKwai', 'harborLan', 'harborKwai']],
  ['写在簿上的四个勾', ['groveCen']],
  ['手心里的路', ['lead', 'groveQing']],
  ['灯坡 · 一高一低', ['healer']],
  ['缝袋摊的旧水袋', ['ranger']],
  ['两张挨在一起的票', ['saltLiang', 'saltJi']],
  ['家门开了', ['groveCen']],
  ['沙尾村', ['sandKids']],
  ['工牌磨白的那一行', ['capitalWen', null]],
  ['另一边在回答', ['lead', 'capitalRelief']],
  ['两个针孔 · 发与收', [null, null]],
  ['哪两张该查机器？', [null, null]],
  ['旧界碑', ['lead']],
  ['第一位过路人', ['lead', 'summitReceipt']]
])

// 这些段落会根据通关顺序增减发言。以职业和当时的路线确定身份，玩家取名不参与匹配。
function script(s: GameState, p: Panel): Parts | undefined {
  if (p.point === 'note') {
    if (p.title === '铜卫长') return [p.text.startsWith('「') ? 'towerGuard' : null]
    if (p.title === '狼口的红布条' || p.title === '没有面粉的粮仓') return ['ranger']
  }
  if (p.point === 'stairs') {
    if (!p.step) return ['towerGuard']
    if (p.speakerRole) return [p.speakerRole]
    // 旧档没有记录带队职业。名字相互包含时，优先完整的长名。
    const actors = s.party.filter((a) => p.text.startsWith(a.name))
    return [actors.sort((a, b) => b.name.length - a.name.length)[0]?.id ?? null]
  }
  const choices = s.journey?.choices
  switch (p.title) {
    case '有一格没落在水上':
      return s.journey?.regions.length ? ['harborLan'] : ['lead', 'harborLan']
    case '六顶帐，两根杆':
      return s.flags.saltCall
        ? ['saltLiang', 'saltShuo', 'lead', 'saltShuo']
        : ['saltShuo', 'lead', 'saltShuo']
    case '请按家数领汤':
    case '两次同向': {
      const order: Parts = p.title === '请按家数领汤' ? ['saltShuo'] : []
      if (choices?.harbor) order.push('healer')
      if (choices?.grove) order.push('ranger')
      return order
    }
    case '桦林岔道':
    case '空出来的手':
    case '两块练习树皮': {
      const order: Parts = p.title === '桦林岔道' ? [null] : []
      if (p.title !== '两块练习树皮') order.push('groveQing')
      if (choices?.harbor) order.push('ranger')
      if (choices?.salt) order.push('healer')
      return order
    }
  }
  return points.get(p.point) ?? parts.get(p.title)
}

function direct(s: GameState, p: Panel): Speaker | undefined {
  if (p.speakerRole && p.point !== 'stairs') return p.speakerRole
  if (p.point === 'training') return s.party[p.step]?.id
  if (p.speaker) {
    if (p.speaker === '童年的' + s.party[0].name) return 'childhood'
    return villagers.get(p.speaker)
  }
  if (p.point === 'note') return villagers.get(p.title) ?? roles.find((id) => ROLES[id].name === p.title)
  if (p.point === 'ridgeAside' && !p.text.includes('「')) return villagers.get(p.title)
}

// 混排对白保留引号、换行和动作原文。只有紧邻发言的署名才移入姓名签。
function conversation(s: GameState, p: Panel, text: string): Passage[] {
  const names = new Map<string, Speaker>(villagers)
  for (const member of s.party.slice(1)) names.set(member.name, member.id)
  const defaultSpeaker = byTitle.get(p.title) ?? villagers.get(p.title)
  const order = script(s, p)
  const result: Passage[] = []
  let offset = 0
  let index = 0
  const recent: Speaker[] = []
  for (const match of text.matchAll(/(?:「[^「」\n]+」|“[^“”\n]+”)[。！？，]?/g)) {
    const quote = match[0]
    const before = text.slice(offset, match.index)
    const tag = before.split(/[。？！\n，]/).at(-1)!
    const part = order?.[index++]
    if (part === null) continue
    let speaker: Speaker | undefined = part === 'lead' ? s.party[0].id : (part ?? names.get(tag))
    const prefix = names.has(tag) || (speaker === s.party[0].id && tag === s.party[0].name) ? tag : ''
    const attribution = before.replace(/(?:小声提醒|说|问|看着缆绳图)[，：]?$/, '')
    if (!speaker && attribution !== before) speaker = names.get(attribution.split(/[。？！\n，]/).at(-1)!)
    if (!speaker && /[。！？…]」[。！？，]?$/.test(quote)) {
      const sentence = before
        .trimEnd()
        .replace(/。$/, '')
        .split(/[。？！\n]/)
        .at(-1)!
      if (/[。\n]$/.test(before) && !/写下|刻着|信上|欠条|小字|纸上|题字|信封|铅笔/.test(sentence)) {
        speaker = [...names].find(([name]) => sentence.startsWith(name))?.[1]
        if (!speaker && /^[她他]/.test(sentence)) speaker = recent.at(-1)
      }
      if (!speaker && !before.trim()) speaker = recent.at(-2)
      if (!speaker) speaker = defaultSpeaker
      if (!speaker && p.point === 'summitRelease') speaker = names.get(quote.slice(3).split('。')[0])
    }
    if (!speaker) continue
    const name =
      speaker === 'capitalWen' && !s.flags.capitalWen
        ? '窗边的老人'
        : speaker === 'saltLiang' && p.title === '端汤的人'
          ? p.title
          : prefix || s.party.find((a) => a.id === speaker)?.name || profiles[speaker].name
    const hidden =
      (p.point === 'postroadBox' && !s.flags.postroadBox) || (speaker === 'saltJi' && p.title === '一只空碗')
    if (before.length > prefix.length) result.push({ text: before.slice(0, before.length - prefix.length) })
    result.push({ speaker, name: hidden ? '???' : name, hidden, prefix, text: prefix + quote })
    offset = match.index! + quote.length
    recent.push(speaker)
  }
  if (offset < text.length) result.push({ text: text.slice(offset) })
  return result
}

export function passages(s: GameState, text = s.panel?.text ?? ''): Passage[] {
  const p = s.panel
  if (!p || !text || p.kind === 'victory') return []
  if (p.kind === 'shop') return [{ speaker: 'shop', name: cast.shop.name, text }]
  const speaker = direct(s, p)
  if (speaker) {
    const hidden = p.step === 0 && (p.point === 'net' || p.point === 'metHealer')
    return [{ speaker, name: p.speaker || p.title, hidden, text }]
  }
  if (p.speaker || !/[「“]/.test(text)) return [{ text }]
  return conversation(s, p, text)
}

export function spokenBy(s: GameState): Speaker[] {
  return passages(s).flatMap(({ speaker }) => (speaker ? [speaker] : []))
}

export function speakerOnRight(speakers: Speaker[], lead: Role, speaker: Speaker): boolean {
  return (
    speaker === lead ||
    speaker === 'childhood' ||
    (!speakers.includes(lead) && speakers.indexOf(speaker) % 2 === 1)
  )
}
