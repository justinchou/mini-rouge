import { ITEMS, MAPS, ROLES, type GameState } from '../../shared/game'
import {
  CORE_NAMES, DECISION_NAMES, ENDING_NAMES, KEEPSAKE_NAMES, NODE_NAMES, STORY_MAP, canSwitchAdventure,
  replayRoles, type Ending, type Journey, type Replay, type Snapshot, type Story
} from '../../shared/journey'
import { button, esc, icon, windowBox } from '../ui'

const gifts = {
  ticket: '阿谷与第一封信',
  mirror: '回头坡的试灯',
  whistle: '撤离刻痕与鸟脚环',
  knot: '邮袋上的商路结'
}
const evidence = { watch: '交班簿拓页', road: '水门九号邮戳', tide: '隔声簧片' }

export function routeLog(j?: Journey, replay = false) {
  if (!j) return ''
  const entries = j.regions.map((r) => {
    const label = (DECISION_NAMES[r] as Record<string, string>)[j.choices[r] || '']
    return MAPS[r] + ' · ' + label
  })
  if (j.core) {
    entries.push('机芯已交给' + CORE_NAMES[j.core] + ' · 可走守夜人、' + (j.core === 'ferry' ? '新路' : '潮汐之门'))
  }
  if (j.keepsake) entries.push('纪念物 · ' + KEEPSAKE_NAMES[j.keepsake])
  if (j.story && !replay) {
    entries.push(MAPS[STORY_MAP[j.story]] + (j.evidence ? ' · 已取得' + evidence[j.story] : j.score ? ' · 谱架已响应' : ' · 四人到齐后查看教堂谱架'))
    if (j.record) entries.push('旧鼓已读 · ' + (j.relays.map((r) => MAPS[r]).join(' → ') || '等第一棒'))
  }
  if (j.finale && !replay) entries.push('归途 · ' + ENDING_NAMES[j.finale])
  return entries.length ? '<ol class="route-log">' + entries.map((e) => '<li>' + e + '</li>').join('') + '</ol>' : ''
}
export function stories(s: GameState) {
  return s.legacy?.endings.filter((e): e is Story => Object.hasOwn(STORY_MAP, e)) ?? []
}
export function adventureButtons(s: GameState) {
  const log = s.legacy
  if (s.flags.creating) return ''
  if (log?.suspended) return canSwitchAdventure(s) ? button('resume', '返回当前冒险', 'back') : ''
  if (!stories(s).length) return button('restart', '重新启程', 'reset')
  if (!canSwitchAdventure(s)) return ''
  const canExplore = log?.cleared && (!s.journey?.exploring || s.journey.ending)
  return (canExplore ? button('explore', '继续探索通关世界', 'map') : '') + button('replay', '再次启程', 'reset')
}
function snapshot(world: Snapshot, replay?: Replay) {
  const roles = replay?.role && replayRoles(world, replay.role)
  const members = world.party.map((a, i) => {
    const role = roles?.[i] || a.id
    const person = roles ? i ? ROLES[role].name : replay?.name || '主角' : a.name
    const gear = [a.weapon, a.armor].map((id) => id && ITEMS[id]?.name).filter(Boolean).join('、')
    return esc(person) + ' · ' + ROLES[role].job + ' Lv.' + a.level + (!roles && gear ? '　' + gear : '')
  })
  const items = Object.entries(world.items).filter(([id, count]) =>
    count > 0 && ITEMS[id] && !(replay && /^(outpost|postroad|seabed|relay|chorus)/.test(id)))
  const stock = items.map(([id, count]) => ITEMS[id].name + ' ×' + count)
  if (roles) {
    for (const a of world.party) for (const id of [a.weapon, a.armor]) if (id) stock.push(ITEMS[id].name)
  }
  return `<section class="world-preview"><h3>${icon('compass')} ${MAPS[world.map]} · ${world.gold} 金币</h3>
  <p>${members.join('<br>')}</p>
  ${roles ? '<p>等级、训练与防具按相遇顺序保留，武器随职业，余下物品放回行囊。</p>' : ''}
  <details><summary>${roles ? '装备与行囊' : '行囊'}</summary><p>${stock.join('、') || '空'}</p></details>
  ${routeLog(world.journey, !!replay)}</section>`
}
export function switchWorld(s: GameState, resume: boolean) {
  const dest = resume ? s.legacy!.suspended! : s.legacy!.cleared!
  const title = resume ? '返回当前冒险' : '继续探索通关世界'
  const message = resume ? '保存探索进度，回到暂存的队伍。' : s.journey?.ending ?
    '回到终章抉择前。已收录的后日谈会保留。' : '先暂存这次冒险。在游戏菜单里可随时返回。'
  return windowBox(title, 'map', `<p>${message}</p>${snapshot(dest)}
    <div class="pick">${button('back', '取消', 'back')}${button('switch', title, 'step', 'gold')}</div>`)
}

function option(id: string, text: string, selected: boolean) {
  return `<button type="button" class="btn tiny" aria-pressed="${selected}" data-do="${id}">${selected ? icon('check', 16) : ''}${text}</button>`
}
export function replaySetup(s: GameState, a: Replay, confirm = false) {
  const log = s.legacy!
  const node = a.node
  const start = node === 'start'
  const title = start ? '晨曦村 · 从头出发' : NODE_NAMES[node]
  const world = start ? undefined : log.nodes[node]
  const lead = world ? snapshot(world, a) :
    `<p>${esc(a.name || '主角')} · ${ROLES[a.role!].job} Lv.1 · ${a.keepsake ? KEEPSAKE_NAMES[a.keepsake] : '不带纪念物'}</p>`
  if (confirm) {
    const warn = s.journey?.ending || s.journey?.exploring ? '保留通关世界、节点与解锁。' : '将替换当前冒险。通关世界、节点与解锁会保留。'
    return windowBox('确认启程', 'flag', `<h3>${title} → ${MAPS[STORY_MAP[a.story]]}</h3>
      ${lead}<p>专属故事从教堂谱架重新调查，旧接力清空。</p><p class="consequence">${warn}</p>
      <div class="pick">${button('back', '返回修改', 'back')}${button('depart', '确认再次启程', 'step', 'gold')}</div>`)
  }
  const nodes = Object.entries(NODE_NAMES).filter(([id]) => Object.hasOwn(log.nodes, id))
  const routes = stories(s).map((story) => option('story:' + story, ENDING_NAMES[story] + ' · ' + MAPS[STORY_MAP[story]], a.story === story))
  const roles = Object.entries(ROLES).map(([id, r]) => option('job:' + id, r.job, a.role === id))
  const keepsakes = log.keepsakes.map((id) => option('gift:' + id, KEEPSAKE_NAMES[id], a.keepsake === id))
  return windowBox('再次启程', 'reset', `<form id="replay">
    <h3>从哪里出发</h3><div class="pick">${option('node:start', '从头出发', start)}${nodes.map(([id, name]) => option('node:' + id, name, a.node === id)).join('')}</div>
    <h3>这次的专属故事</h3><div class="pick">${routes.join('')}</div>
    <h3>同行者</h3><div class="pick">${start ? '' : option('job:restore', '恢复原队', !a.role)}${roles.join('')}</div>
    ${a.role ? `<label>主角姓名<input name="name" value="${esc(a.name || '')}" maxlength="12" autocomplete="off" required></label>` : ''}
    ${start && keepsakes.length ? `<h3>纪念物</h3><div class="pick">${option('gift:none', '不携带', !a.keepsake)}${keepsakes.join('')}</div>
      ${a.keepsake ? '<div>' + gifts[a.keepsake] + '</div>' : ''}` : ''}
    ${world ? lead : ''}
    <div id="nameError" role="alert"></div>
    <button class="btn gold" type="submit">${icon('eye')}核对旅程</button></form>`, 'wide')
}
export function volume(s: GameState, id: Ending, page: number, reading = false) {
  const list = s.legacy!.epilogues[id]!
  const last = page >= list.length - 1
  const section = `<div class="letter"><span>后日谈　${page + 1} / ${list.length}</span>
    <p>${esc(list[page])}</p>${last ? '<b>送达</b>' : ''}</div>
    <div class="pick">${button('page:' + (page - 1), '上一页', 'back', '', page === 0)}${last ? '' : button('page:' + (page + 1), '下一页', 'next', 'gold')}
    ${!last && page + 1 < list.length - 1 ? button('page:' + (list.length - 1), '末页', 'skip') : ''}</div>`
  if (reading) return windowBox(ENDING_NAMES[id], 'book', section)
  return `<div class="front afterword"><section><h1>${ENDING_NAMES[id]}</h1>${section}
    <div class="pick">${last ? adventureButtons(s) : ''}${button('pause', '游戏菜单', 'menu')}${button('home', '返回标题', 'home')}</div></section></div>`
}
export function archive(s: GameState) {
  return s.legacy?.endings.filter((e) => s.legacy!.epilogues[e]?.length).map((e) =>
    button('read:' + e, '后日谈 · ' + ENDING_NAMES[e], 'book')).join('') ?? ''
}
