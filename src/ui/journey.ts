import { ITEMS, MAPS, ROLES, type GameState } from '../../shared/game'
import {
  CORE_NAMES,
  DECISION_NAMES,
  ENDING_NAMES,
  KEEPSAKE_NAMES,
  NODE_NAMES,
  REGIONS,
  STORY_MAP,
  canSwitchAdventure,
  replayRoles,
  type Ending,
  type Journey,
  type Replay,
  type Snapshot,
  type Story
} from '../../shared/journey'
import { places } from '../../shared/lands/capital'
import { answer, message } from './signals'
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
  if (!j.finale && (j.nodes.includes('fork') || j.regions.length)) {
    const rest = REGIONS.filter((r) => !j.regions.includes(r)).map((r) => MAPS[r])
    if (rest.length)
      entries.push(
        (rest.length === 1 ? '王城已通 · 仍可补走' : '任选两地通往王城 · 尚可前往') + rest.join('、')
      )
    if (j.core) {
      const option = j.core === 'ferry' ? 'road' : 'tide'
      entries.push(
        '机芯已交给' +
          CORE_NAMES[j.core] +
          ' · 守夜人去' +
          places.watch +
          '，' +
          ENDING_NAMES[option] +
          '去' +
          places[option]
      )
    } else if (j.nodes.includes('capital'))
      entries.push('唯一机芯待定 · 渡船可开新路，传讯室可开潮汐之门，两边都可守夜')
  }
  if (j.keepsake) entries.push('纪念物 · ' + KEEPSAKE_NAMES[j.keepsake])
  if (j.story && !replay) {
    entries.push(
      MAPS[STORY_MAP[j.story]] +
        (j.evidence
          ? ' · 已取得' + evidence[j.story]
          : j.score
            ? ' · 谱架已响应'
            : ' · 四人到齐后查看教堂谱架')
    )
    if (j.record) {
      entries.push('旧鼓已读 · 接力 ' + j.relays.length + ' / 2　' + j.relays.map((r) => MAPS[r]).join(' → '))
      const [first, second] = j.relays
      if (first) entries.push(message[first].join('　') + (second ? '　·　' + answer[second] : ''))
      if (!j.finale) {
        const next = j.regions.filter((r) => !j.relays.includes(r)).map((r) => MAPS[r])
        entries.push(
          j.relays.length === 2
            ? '万家应答 · 交班后去' + places.chorus + '接最后一棒'
            : (j.relays.length ? '选另一地接棒' : '任选两地接力') + ' · ' + next.join('、')
        )
      }
    } else if (j.evidence && !j.finale) entries.push('带物证去王城旧室 · 放下折梯后查旧鼓')
  }
  if (j.finale && !replay) entries.push('归途 · ' + ENDING_NAMES[j.finale])
  return entries.length
    ? '<ol class="route-log">' + entries.map((e) => '<li>' + e + '</li>').join('') + '</ol>'
    : ''
}
export function stories(s: GameState) {
  return s.legacy?.endings.filter((e): e is Story => Object.hasOwn(STORY_MAP, e)) ?? []
}
export function adventureButtons(s: GameState) {
  const log = s.legacy
  if (s.flags.creating) return ''
  if (log?.suspended) return canSwitchAdventure(s) ? button('resume', '返回当前冒险', 'back') : ''
  const canSwitch = canSwitchAdventure(s)
  const firstChapter = !s.flags.dawn && !s.journey?.finale
  if (!canSwitch && !firstChapter) return ''
  if (!stories(s).length || !canSwitch) return button('restart', '重新启程', 'reset')
  const canExplore = log?.cleared && (!s.journey?.exploring || s.journey.ending)
  return (
    (canExplore ? button('explore', '继续探索通关世界', 'map') : '') + button('replay', '再次启程', 'reset')
  )
}
function snapshot(world: Snapshot, replay?: Replay) {
  const roles = replay?.role && replayRoles(world, replay.role)
  // 与换职时相同，先收回武器，再依职业分配。防具始终留在相遇位置。
  const bag = { ...world.items }
  if (roles) for (const { weapon } of world.party) if (weapon) bag[weapon] = (bag[weapon] || 0) + 1
  const members = world.party.map((a, i) => {
    const role = roles?.[i] || a.id
    const person = roles ? (i ? ROLES[role].name : replay?.name || '主角') : a.name
    let weapon = a.weapon
    if (roles) {
      weapon =
        world.party.find((m) => m.id === role)?.weapon ??
        Object.keys(bag).find(
          (id) => bag[id] > 0 && ITEMS[id]?.slot === 'weapon' && ITEMS[id].role === role
        ) ??
        null
      if (weapon) bag[weapon]--
    }
    const training = world.flags[a.id + '_power']
      ? '武器强化'
      : world.flags[a.id + '_guard']
        ? '护具强化'
        : ''
    const gear = [weapon, a.armor]
      .map((id) => id && ITEMS[id]?.name)
      .concat(training)
      .filter(Boolean)
      .join('、')
    return esc(person) + ' · ' + ROLES[role].job + ' Lv.' + a.level + (gear ? '　' + gear : '')
  })
  const items = Object.entries(bag).filter(
    ([id, count]) => count > 0 && ITEMS[id] && !(replay && /^(outpost|postroad|seabed|relay|chorus)/.test(id))
  )
  const stock = items.map(([id, count]) => ITEMS[id].name + ' ×' + count)
  return `<section class="world-preview"><h3>${icon('compass')} ${MAPS[world.map]} · ${world.gold} 金币</h3>
  <p>${members.join('<br>')}</p>
  ${roles ? '<p>等级、训练与防具按相遇顺序保留，武器随职业，余下物品放回行囊。</p>' : ''}
  <details><summary>行囊 · ${items.length} 种</summary><p>${stock.join('、') || '空'}</p></details>
  ${routeLog(world.journey, !!replay)}</section>`
}
export function switchWorld(s: GameState, resume: boolean) {
  const dest = resume ? s.legacy!.suspended! : s.legacy!.cleared!
  const title = resume ? '返回当前冒险' : '继续探索通关世界'
  const message = resume
    ? '保存探索进度，回到暂存的队伍。'
    : s.journey?.ending
      ? '回到终章抉择前。已收录的后日谈会保留。'
      : '先暂存这次冒险。自由活动时，可在游戏菜单里返回。'
  return windowBox(
    title,
    'map',
    `<p>${message}</p>${snapshot(dest)}
    <div class="pick">${button('back', '取消', 'back')}${button('switch', title, 'step', 'gold')}</div>`
  )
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
  const lead = world
    ? snapshot(world, a)
    : `<p>${esc(a.name || '主角')} · ${ROLES[a.role!].job} Lv.1 · ${a.keepsake ? KEEPSAKE_NAMES[a.keepsake] : '不带纪念物'}</p>`
  if (confirm) {
    const warn =
      s.journey?.ending || s.journey?.exploring
        ? '保留通关世界、节点与解锁。'
        : '将替换当前冒险。通关世界、节点与解锁会保留。'
    return windowBox(
      '确认启程',
      'flag',
      `<h3>${title} → ${MAPS[STORY_MAP[a.story]]}</h3>
      ${lead}<p>四人到齐后重新查教堂谱架。旧物证与接力清空。</p><p class="consequence">${warn}</p>
      <div class="pick">${button('back', '返回修改', 'back')}${button('depart', '确认再次启程', 'step', 'gold')}</div>`
    )
  }
  const nodes = Object.entries(NODE_NAMES).filter(([id]) => Object.hasOwn(log.nodes, id))
  const routes = stories(s).map((story) =>
    option('story:' + story, ENDING_NAMES[story] + ' · ' + MAPS[STORY_MAP[story]], a.story === story)
  )
  const roles = Object.entries(ROLES).map(([id, r]) => option('job:' + id, r.job, a.role === id))
  const keepsakes = log.keepsakes.map((id) => option('gift:' + id, KEEPSAKE_NAMES[id], a.keepsake === id))
  return windowBox(
    '再次启程',
    'reset',
    `<form id="replay">
    <h3>从哪里出发</h3><div class="pick">${option('node:start', '从头出发', start)}${nodes.map(([id, name]) => option('node:' + id, name, a.node === id)).join('')}</div>
    <h3>这次的专属故事</h3><div class="pick">${routes.join('')}</div>
    <h3>同行者</h3><div class="pick">${start ? '' : option('job:restore', '恢复原队', !a.role)}${roles.join('')}</div>
    ${a.role ? `<label>主角姓名<input name="name" value="${esc(a.name || '')}" maxlength="12" autocomplete="off" required></label>` : ''}
    ${
      start && keepsakes.length
        ? `<h3>纪念物 · 最多一件</h3><div class="pick">${option('gift:none', '不携带', !a.keepsake)}${keepsakes.join('')}</div>
      ${a.keepsake ? '<div>' + gifts[a.keepsake] + '</div>' : ''}`
        : ''
    }
    ${world ? lead : ''}
    <div id="nameError" role="alert"></div>
    <button class="btn gold" type="submit">${icon('eye')}核对旅程</button></form>`,
    'wide'
  )
}
export function volume(s: GameState, id: Ending, page: number, reading = false) {
  const list = s.legacy!.epilogues[id]!
  const last = page >= list.length - 1
  const heading = list.length === 7 ? ['归途', '岸灯', '树梢', '井边', '同行者', '窗台', '家书'][page] : ''
  const section = `<div class="letter" aria-live="polite"><span>后日谈　${page + 1} / ${list.length}　${heading}</span>
    <svg class="postmark" viewBox="0 0 120 66" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
      <circle cx="82" cy="33" r="29"/><circle cx="82" cy="33" r="23" stroke-dasharray="3 2"/>
      <path d="M82 17l-10 14h5l-10 11h30L87 31h5zM82 42v7M71 23l-4 4m26-4 4 4"/>
      <path d="M3 29q12-8 27 0t26 0M3 36q12-8 27 0t26 0M3 43q12-8 27 0t26 0"/>
    </svg><p>${esc(list[page])}</p>${last ? '<b>送达</b>' : ''}</div>
    <div class="pick">${button('page:' + (page - 1), '上一页', 'back', '', page === 0)}${last ? '' : button('page:' + (page + 1), '下一页', 'next', 'gold')}
    ${!last && page + 1 < list.length - 1 ? button('page:' + (list.length - 1), '末页', 'skip') : ''}</div>`
  if (reading) return windowBox(ENDING_NAMES[id], 'book', section)
  return `<div class="front afterword"><section><h1>${ENDING_NAMES[id]}</h1>${section}
    ${last && id !== 'chorus' && !s.legacy?.suspended ? '<p class="discovery">再次启程 · 四人到齐后去教堂谱架，寻找' + MAPS[STORY_MAP[id]] + '</p>' : ''}
    <div class="pick">${last ? adventureButtons(s) : ''}${button('pause', '游戏菜单', 'menu')}${button('home', '返回标题', 'home')}</div></section></div>`
}
export function archive(s: GameState) {
  return (
    s.legacy?.endings
      .filter((e) => s.legacy!.epilogues[e]?.length)
      .map((e) => button('read:' + e, '后日谈 · ' + ENDING_NAMES[e], 'book'))
      .join('') ?? ''
  )
}
