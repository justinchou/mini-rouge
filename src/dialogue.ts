import { ROLES, type GameState, type Panel, type Role } from '../shared/game'
import { cast, type Persona } from './models/npc/cast'

type Speaker = Persona | Role
export type Passage = {
  text: string
  speaker?: Speaker
  name?: string
  hidden?: boolean
  prefix?: string
}

const villagers = new Map<string, Persona>([
  ['老板娘', 'harborCook'],
  ['巡林人青禾', 'groveQing'],
  ['孩子', 'capitalChild'],
  ['值守人', 'capitalRelief']
])
for (const id of Object.keys(cast) as Persona[]) villagers.set(cast[id].name, id)
const roles = Object.keys(ROLES) as Role[]
const profiles = { ...cast, ...ROLES }

// 标题不总是姓名。这里仅登记没有署名的口头对白，不把信、题字和机关提示当作发言。
const byTitle = new Map<string, Persona>([
  ['邮差阿谷', 'ridgeCourier'],
  ['怎么又是你', 'ridgeCourier'],
  ['谁把路铲回来的', 'ridgeCourier'],
  ['又到交班时', 'ridgeLetter'],
  ['汤铺门前的渔户', 'harborFisher'],
  ['水手小葵', 'harborKwai'],
  ['掌舵人麦姨', 'harborDock'],
  ['倒着走的引航员', 'harborLan'],
  ['停井眼，通浪花', 'harborLan'],
  ['小栎想往哪边走？', 'groveOak'],
  ['朝外的一刀', 'groveOak'],
  ['搭帐师朔', 'saltShuo'],
  ['六顶帐，两根杆', 'saltShuo'],
  ['炉边的女人', 'saltLan'],
  ['端汤的人', 'saltLiang'],
  ['两张空票', 'saltLiang'],
  ['留守的缆工', 'capitalKeeper'],
  ['窗边的老人', 'capitalWen'],
  ['守护者闻砚', 'capitalWen'],
  ['窗台朝南', 'capitalWen'],
  ['四只软木塞', 'capitalBoatman'],
  ['扶栏边的两位渡工', 'capitalBoatman'],
  ['当班人阿榆', 'outpostYu'],
  ['灶边的筷筒', 'outpostYu'],
  ['小驿卒豆青', 'postroadQing'],
  ['闩上的大信箱', 'postroadQing'],
  ['候潮员满灯', 'seabedMan']
])

function direct(s: GameState, p: Panel): Speaker | undefined {
  if (p.speakerRole) return p.speakerRole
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
  for (const member of s.party) {
    if (!names.has(member.name)) names.set(member.name, member.id)
  }
  const narrator = byTitle.get(p.title) ?? villagers.get(p.title)
  const result: Passage[] = []
  let offset = 0
  const recent: Speaker[] = []
  for (const match of text.matchAll(/「[^「」\n]+」|“[^“”\n]+”/g)) {
    const quote = match[0]
    const before = text.slice(offset, match.index)
    const tag = before.split(/[。？！\n，]/).at(-1)!
    const prefix = names.has(tag) ? tag : ''
    let speaker = names.get(prefix)
    if (!speaker && /(?:说|问|提醒)[，：]?$/.test(before)) {
      speaker = names.get(before.split(/[。？！\n，]/).filter(Boolean).at(-1)?.replace(/(?:小声提醒|说|问)[:：]?$/, '') ?? '')
    }
    if (!speaker && /[。！？…]」$/.test(quote)) {
      const sentence = before.trimEnd().replace(/。$/, '').split(/[。？！\n]/).at(-1)!
      if (/[。\n]$/.test(before) && !/写下|刻着|信上|欠条|小字|纸上|题字|信封|铅笔/.test(sentence)) {
        speaker = [...names].find(([name]) => sentence.startsWith(name))?.[1]
        if (!speaker && /^她|^他/.test(sentence)) speaker = recent.at(-1)
      }
      if (!speaker && !before.trim()) speaker = recent.at(-2)
      if (!speaker) speaker = narrator
      if (!speaker && p.point === 'stairs' && p.step % 2) {
        speaker = s.party.find((a) => text.startsWith(a.name))?.id
      }
      if (!speaker && p.point === 'summitRelease') speaker = names.get(quote.slice(3).split('。')[0])
    }
    if (!speaker) continue
    const name = prefix || s.party.find((a) => a.id === speaker)?.name || profiles[speaker].name
    const hidden = p.point === 'postroadBox' && !s.flags.postroadBox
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
  if (!p || !text || p.kind === 'shop' || p.kind === 'victory') return []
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
