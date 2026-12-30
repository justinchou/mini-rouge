import {
  Swords,
  ScrollText,
  LogIn,
  Sword,
  Shield,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Backpack,
  Map as Chart,
  X,
  Feather,
  CircleHelp,
  Sparkles,
  Coins,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  UserRound,
  Settings,
  Zap,
  Heart,
  Star,
  Check,
  House,
  ArrowUpRight,
  ArrowUpFromLine,
  ShoppingBag,
  Eye,
  EyeOff,
  RotateCcw,
  RotateCw,
  BowArrow,
  FlaskRound,
  Sun,
  Crosshair,
  Hand,
  Info,
  SkipForward,
  Trophy,
  Menu,
  Bell,
  Leaf,
  Footprints,
  Cross,
  Flag,
  MessageCircle,
  GitFork,
  CircleArrowRight,
  Compass,
  LockKeyhole,
  KeyRound,
  CloudCheck,
  Moon,
  CirclePause,
  TentTree,
  Mail,
  Package,
  Sailboat,
  ShipWheel,
  type IconNode
} from 'lucide'
import { muted, scoreOff, effectsOff } from './music'
import { battleOrder, canArrange, frontCount } from '../shared/formation'
import { orderFor, planHint } from '../shared/combat'
import { pointName, roleName } from '../shared/roles'
import { instrument } from './ui/instruments'
import { guests, isGuest, passages, speakerOnRight } from './dialogue'
import { portrait } from './ui/portraits'
import { adventureButtons, archive, routeLog } from './ui/journey'
import { destinations } from '../shared/journey'
import { landReady } from '../shared/lands'
import { routes } from '../shared/lands/ridge'
import { ROOM_NAMES } from '../shared/rooms'
import {
  ITEMS,
  MAPS,
  POINTS,
  ROLES,
  SHOP,
  objective,
  quests,
  skillsFor,
  type GameState,
  type Role,
  type Move,
  type Skill,
  type Actor,
  type Enemy,
  type Item
} from '../shared/game'
const icons: Record<string, IconNode> = {
  fight: Swords,
  scroll: ScrollText,
  login: LogIn,
  sword: Sword,
  guard: Shield,
  mute: VolumeX,
  sound: Volume2,
  full: Maximize,
  exitFull: Minimize,
  bag: Backpack,
  map: Chart,
  x: X,
  feather: Feather,
  help: CircleHelp,
  magic: Sparkles,
  coins: Coins,
  next: ChevronRight,
  back: ChevronLeft,
  book: BookOpen,
  user: UserRound,
  settings: Settings,
  bolt: Zap,
  heart: Heart,
  star: Star,
  check: Check,
  home: House,
  exit: ArrowUpRight,
  jump: ArrowUpFromLine,
  shop: ShoppingBag,
  eye: Eye,
  noeye: EyeOff,
  reset: RotateCcw,
  retry: RotateCw,
  bow: BowArrow,
  tea: FlaskRound,
  sun: Sun,
  target: Crosshair,
  hand: Hand,
  info: Info,
  skip: SkipForward,
  win: Trophy,
  menu: Menu,
  bell: Bell,
  herb: Leaf,
  step: Footprints,
  heal: Cross,
  flag: Flag,
  chat: MessageCircle,
  turn: GitFork,
  right: CircleArrowRight,
  compass: Compass,
  lock: LockKeyhole,
  key: KeyRound,
  save: CloudCheck,
  moon: Moon,
  letter: Mail,
  box: Package,
  boat: Sailboat,
  wheel: ShipWheel,
  tent: TentTree
}
export function icon(name: string, size = 20) {
  const shapes = (icons[name] || Star)
    .map(
      ([tag, attr]) =>
        `<${tag} ${Object.entries(attr)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ')}/>`
    )
    .join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`
}
export const esc = (str: string) =>
  str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const button = (act: string, label: string, pic = '', cls = '', disabled = false) =>
  `<button type="button" data-do="${act}" class="btn ${cls}" ${disabled ? 'disabled' : ''}>${pic ? icon(pic) : ''}<span>${label}</span></button>`
export const round = (act: string, pic: string, label: string) =>
  `<button type="button" class="round" title="${label}" aria-label="${label}" data-do="${act}">${icon(pic, 21)}</button>`
const crest = `<div class="sigil"><b></b><img alt="" src="/crest.svg"><b></b></div>`
export const border = `<div class="border" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`
const titleTools = () =>
  `<div class="tools top">${round('sound', muted ? 'mute' : 'sound', muted ? '开启声音' : '关闭声音')}${document.fullscreenEnabled ? round('full', document.fullscreenElement ? 'exitFull' : 'full', '全屏切换') : ''}</div>`
export function title(data?: { username: string; state: GameState }) {
  const s = data?.state
  const j = s?.journey
  const chapter = !s?.flags.dawn
    ? 0
    : j?.finale
      ? 5
      : j?.nodes.includes('capital') || s.map === 'capital'
        ? 4
        : s.flags.ridgeOpen
          ? j?.regions.length
            ? 3
            : 2
          : 1
  return `<div class="front">
  ${border}${titleTools()}
  <section class="title">
   <div class="logo" aria-label="Mini Rouge">
    <div class="rays"><span>✦</span><strong>Mini</strong><span>✦</span></div>
    <h1>Rouge</h1>
    <div class="subtitle"><i></i>消失的晨钟<i></i></div>
   </div>
   <div class="title-actions">
    ${button('start', data ? (data.state.flags.creating ? '创建主角' : '继续冒险') : '开始冒险', 'sword', 'gold')}
    ${data ? button('account', `<span class="save-label">${esc(data.username)} · ${zoneName(data.state)}</span>`, 'user', 'dark') : button('login', '读取存档', 'book', 'dark')}
    <button data-do="help" class="plain">${icon('help', 16)} 玩法指南</button>
   </div>
  </section>
  <div class="footer"><span>CHAPTER &nbsp; ${['I', 'II', 'III', 'IV', 'V', 'VI'][chapter]}</span><i></i>${['第一章', '北岭驿站', '第三章', '第四章', '地下王城', '归途'][chapter]}</div>
 </div>`
}
export function windowBox(title: string, pic: string, inside: string, cls = '', back = 'back') {
  return `<div class="shade"><section class="window ${cls}" role="dialog" aria-label="${title}" aria-modal="true">
 <header>${icon(pic, 25)}<h2>${title}</h2>${back ? round(back, 'x', '关闭') : ''}</header><div class="body">${inside}</div></section></div>`
}
export function auth(register: boolean) {
  const text = register ? '创建账号' : '读取存档'
  return windowBox(
    text,
    register ? 'feather' : 'book',
    `<form id="auth" data-register="${register}">
 <label>用户名<input name="username" required minlength="2" maxlength="24" autocomplete="username" placeholder="2～24 位汉字、字母或数字" autocapitalize="off"></label>
 <label>密码<div class="secret"><input name="password" required type="password" minlength="8" maxlength="72" autocomplete="${register ? 'new' : 'current'}-password" placeholder="游戏专用密码，至少 8 位"><button type="button" aria-label="显示密码" data-do="peek">${icon('eye', 19)}</button></div></label>
 <div id="loginError" role="alert"></div>
 <button class="btn gold" type="submit">${icon(register ? 'sword' : 'login')}${register ? '注册并选择职业' : '登录并继续'}</button>
 <button class="plain" type="button" data-do="${register ? 'login' : 'register'}">${register ? '已有账号，登录续玩' : '第一次来？创建账号'}</button>
 </form>`,
    'compact'
  )
}
export function manual() {
  return windowBox(
    '玩法指南',
    'book',
    `<div class="guide">
 <h3>${icon('compass')} 寻找晨钟</h3><p>晨曦村已三天没有日出。先去村口广场找村长，追寻同伴与铜钟的下落。金色叹号标记当前目标。沿森林、磨坊、教堂寻找伙伴。村内与磨坊对岸的八栋房屋都可入内。</p>
 <h3>${icon('step')} 走近并交谈</h3><p>按 WASD 或方向键移动，按住 Shift 奔跑，K 跳跃，E 或空格交互。手机轻推左下摇杆行走，推到底奔跑，用右下按钮跳跃。点地面行走，点路标或任务可自动走近。M 打开地图，J 查看手记，B 打开行囊。通车后从地图乘车回访。按 Esc 返回。</p>
 <h3>${icon('fight')} 并肩作战</h3><p>开战前可以交换两人站位。前排先行动，也更容易被近战攻击。第一轮确认行动后，阵型锁定到战斗结束。普通攻击恢复魔力，防御化解重击。全员就绪后确认行动。点队员可撤回指令。协作技占用两人，撤销时同时释放。点战况查看机关、上轮结果和行动目标。演出中按空格可跳过。</p>
 <h3>${icon('save')} 再会</h3><p>每回合自动存档。换设备时连接同一游戏服务，使用原账号登录即可续玩。离线时冒险暂停，重连后自动恢复。</p></div>`
  )
}
const portraits = { hero: 'sword', ranger: 'bow', mage: 'magic', healer: 'sun' }
function meter(a: Actor) {
  return `<div class="stats"><div><b>${esc(a.name)}</b><span>Lv.${a.level}</span></div>
 <div><progress class="life" value="${a.hp}" max="${a.maxHp}"></progress><small>${a.hp}/${a.maxHp}</small></div>
 <div><progress value="${a.mp}" max="${a.maxMp}"></progress><small>${a.mp}/${a.maxMp}</small></div></div>`
}
const badge = (role: Role) => `<span class="badge ${role}">${icon(portraits[role], 21)}</span>`
const purse = (s: GameState) => `<b class="coins">${icon('coins', 18)} ${s.gold}</b>`
export const actionIcon = (id: string) =>
  id.endsWith('Door')
    ? 'home'
    : {
        enemy: 'fight',
        exit: 'step',
        shop: 'shop',
        rest: 'heart',
        npc: 'chat',
        puzzle: 'key',
        object: 'hand',
        chest: 'bag'
      }[POINTS[id].kind]
export function nearby(id: string, s?: GameState) {
  return id
    ? button('poi:' + id, (s ? pointName(s, id) : POINTS[id].name) + ' <kbd>E</kbd>', actionIcon(id), 'gold')
    : ''
}
export function zoneName(s: GameState) {
  if (s.room) return ROOM_NAMES[s.room]
  if (s.map === 'salt' && s.entry === 'saltLan') return POINTS.saltDoor.name
  if (s.map === 'summit' && s.flags.summitVillage) return MAPS.village
  return MAPS[s.map]
}
export function hud(s: GameState, near: string, markers: boolean) {
  const q = objective(s)
  return `<div class="hud">
 <div class="leftTop"><div class="zone">${icon('compass', 23)}<b>${zoneName(s)}</b><i></i>${purse(s)}</div>
 ${markers && q.ids.length ? `<button class="goal" data-do="lead">${icon('flag', 16)}<span>${esc(q.text)}</span>${icon('next', 15)}</button>` : ''}</div>
 <div class="tools top">${round('journal', 'scroll', '任务手册 J')}${round('atlas', 'map', '区域地图 M')}${round('bag', 'bag', '背包 B')}${round('pause', 'menu', '游戏菜单')}</div>
 <div class="party">${s.party.map((a) => `<button data-do="bag:${a.id}" class="friend ${!a.hp ? 'down' : ''}">${badge(a.id)}${meter(a)}</button>`).join('')}</div>
 <div class="keys">移动 <kbd>W A S D</kbd>　奔跑 <kbd>Shift</kbd>　跳跃 <kbd>K</kbd>　交互 <kbd>E</kbd></div>
 <div class="stick" id="stick"><i></i></div>
 <button class="round jump" data-do="jump" aria-label="跳跃" title="跳跃 K">${icon('jump', 24)}</button>
 <div id="near">${nearby(near, s)}</div>
 <div class="synced">${icon('save', 15)} 已保存</div>
 </div>`
}
export function journal(s: GameState) {
  const destination = routes[s.puzzle.ridgeRoute - 1]
  const church =
    s.journey?.story && !s.journey.evidence && s.party.length === 4 && destinations(s).includes('church')
  const location = s.journey?.exploring ? '通关世界' : s.journey?.story ? '本次冒险' : ''
  const lead = objective(s)
  return windowBox(
    '旅途手记',
    'scroll',
    `<h3>${location ? location + ' · ' : ''}${zoneName(s)}</h3>
    ${lead.ids.length ? '<p>' + esc(lead.text) + '</p><div class="pick">' + button('lead', '前往当前目标', 'compass', 'gold') + (church ? button('travel:church', '回教堂查看谱架', 'bell') : '') + '</div>' : ''}
    ${destination ? '<p>三路坡 · 正在追踪' + destination.name + '</p>' : ''}
    ${routeLog(s.journey)}
    <div class="entries">${quests(s)
      .map(
        (q, i) =>
          `<article class="${q.done ? 'done' : ''}">${icon(q.done ? 'check' : i === 0 ? 'flag' : 'feather')}<div><b>${esc(q.name)}</b><p>${esc(q.text)}</p></div></article>`
      )
      .join('')}</div>
 `
  )
}
export function pause(data: { username: string; state: GameState }, playing: boolean, markers: boolean) {
  const s = data.state
  const settings = playing
    ? button('sound', muted ? '开启声音' : '关闭声音', muted ? 'mute' : 'sound') +
      (document.fullscreenEnabled ? button('full', '切换全屏', 'full') : '') +
      button('score', scoreOff ? '开启配乐' : '关闭配乐', 'bell') +
      button('effects', effectsOff ? '开启音效' : '关闭音效', 'sound') +
      button('markers', markers ? '隐藏路标' : '显示路标', markers ? 'noeye' : 'eye') +
      button('help', '玩法指南', 'book') +
      button('home', '返回标题', 'home')
    : ''
  return windowBox(
    playing ? '游戏菜单' : '我的冒险',
    'user',
    `<div class="profile">${badge(s.party[0].id)}<div><h3>${s.flags.creating ? esc(data.username) : esc(s.party[0].name) + ' · ' + s.party[0].job}</h3><p>${s.flags.creating ? '' : esc(data.username) + '　·　'}${zoneName(s)}　·　Lv.${s.party[0].level}　·　${s.party.length} 人</p></div></div>
 <div class="menu">${button('back', playing ? '继续游戏' : '返回', 'next', 'gold')}${!s.flags.creating && !s.battle && !s.journey?.ending && (!s.panel || s.completed) ? button('rename', '修改主角名', 'feather') : ''}${adventureButtons(s)}${archive(s)}${settings}${button('logout', '退出账号', 'exit')}</div>`,
    'compact'
  )
}
const glyph = (i: Item) =>
  i.id === 'herb'
    ? 'herb'
    : i.slot === 'armor'
      ? 'guard'
      : i.slot === 'weapon'
        ? portraits[i.role!]
        : i.slot === 'potion'
          ? 'tea'
          : 'star'
export function bag(s: GameState, role: Role) {
  const a = s.party.find((a) => a.id === role) ?? s.party[0]
  const training = s.flags[a.id + '_power']
    ? '武器强化 · 攻击 +3'
    : s.flags[a.id + '_guard']
      ? '护具强化 · 防御 +3'
      : ''
  const talent = {
    hero: '旭日斩对蓄力目标伤害更高',
    ranger: '破甲箭完全穿透护甲',
    mage: '雷鸣对带甲目标造成三倍伤害',
    healer: '祈愿额外恢复 18 点生命'
  }[a.id]
  const items = Object.entries(s.items).filter(([id, n]) => ITEMS[id] && n > 0)
  return windowBox(
    '行囊与装备',
    'bag',
    `<div class="tabs">${s.party.map((m) => button('bag:' + m.id, m.name, portraits[m.id], a.id === m.id ? 'gold' : '')).join('')}</div>
 <div class="gear"><section>
 <div class="profile">${badge(a.id)}${meter(a)}</div>
 <p>${a.job}　经验 ${a.xp} / ${a.nextXp}</p>
 <p>攻击 ${a.atk}　防御 ${a.def}</p>
 ${training ? '<p>' + training + '</p>' : ''}
 <p class="talent">${icon(a.level >= 4 ? 'star' : 'lock', 16)} ${a.level >= 4 ? '' : '4 级解锁 · '}${talent}</p><hr/>
 <p>${icon('sword', 16)} ${a.weapon ? ITEMS[a.weapon].name : '初始武器'}</p>
 <p>${icon('guard', 16)} ${a.armor ? ITEMS[a.armor].name : '旅行衣'}</p>${purse(s)}
 </section><div class="items">${
   items
     .map(([id, n]) => {
       const it = ITEMS[id],
         use = it.slot === 'potion'
       const locked = it.slot === 'quest' || (it.role && it.role !== a.id)
       return `<article>${icon(glyph(it))}<div><b>${it.name} ×${n}</b><p>${it.description}</p></div>
 ${locked ? '' : button((use ? 'use:' : 'equip:') + id, use ? '使用' : '装备', '', 'tiny')}</article>`
     })
     .join('') || '<p>行囊里空空的。</p>'
 }</div></div>`,
    'wide'
  )
}
export function dialogue(s: GameState, last = '') {
  const p = s.panel!
  if (p.kind === 'shop')
    return windowBox(
      p.title,
      'shop',
      `<div class="shopline">${purse(s)}<span>${p.text}</span></div><div class="items">${SHOP.map((id) => {
        const item = ITEMS[id]
        return `<article>${icon(glyph(item))}<div><b>${item.name}</b> · ${s.items[id] || 0}<p>${item.description}</p></div>${button('buy:' + id, '' + item.price, 'coins', 'tiny', s.gold < item.price)}</article>`
      }).join('')}</div>`,
      'shopbox',
      'close'
    )
  const display = instrument(s, last)
  const buttons = p.choices.length
    ? (display.controls ??
      p.choices
        .map((ch) =>
          button(
            'choose:' + ch.id,
            esc(ch.label),
            '',
            /^确认/.test(ch.label) ? 'choice irrevocable' : 'choice'
          )
        )
        .join(''))
    : button(
        'next',
        p.kind === 'victory' ? '继续旅程' : p.kind === 'ending' ? '继续' : '下一步',
        'next',
        'gold'
      )
  const close = p.canClose ? round('close', 'x', '离开') : ''
  if (p.kind === 'victory')
    return windowBox(
      p.point === 'dragon' ? '晨钟平静了' : '战斗胜利',
      p.point === 'dragon' ? 'heart' : 'win',
      `<div class="reward">${crest}<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>${buttons}</div>`,
      'compact',
      ''
    )
  const wide = display.art || display.controls
  const lines = passages(s, display.text)
  const speakers = [...new Set(lines.flatMap((line) => (line.speaker ? [line.speaker] : [])))]
  const lead = s.party[0].id
  const single = lines.length === 1 && lines[0].speaker && !wide && !p.canClose
  const form = single ? 'talking' : speakers.length ? 'exchange' : !wide && !p.canClose ? 'tale' : ''
  const body = lines
    .map(({ text, speaker, name, prefix = '', hidden }) => {
      if (!speaker || !name) {
        const words = text.trim()
        return speakers.length && words
          ? text.replace(words, () => `<span class="aside">${esc(words)}</span>`)
          : esc(text)
      }
      const self = speaker === lead || speaker === 'childhood'
      const right = speakerOnRight(speakers, lead, speaker)
      const who = hidden
        ? 'unknown'
        : self
          ? 'self'
          : Object.hasOwn(ROLES, speaker)
            ? 'ally-' + speaker
            : 'local'
      const face = hidden
        ? icon('help', 32)
        : isGuest(speaker)
          ? icon(guests[speaker].icon)
          : portrait(speaker, lead)
      const label = esc(name)
      const nametag = `<b class="signature" data-name="${label}">${esc(prefix)}</b>`
      return `<span class="turn ${who}${right ? ' right' : ''}" role="group" aria-label="${label}"><span class="likeness" aria-hidden="true">${face}</span><span class="balloon">${nametag}${esc(text.slice(prefix.length))}</span></span>`
    })
    .join('')
  const emblem = p.kind === 'puzzle' ? 'key' : p.kind === 'ending' ? 'sun' : 'feather'
  const header =
    single && p.title === lines[0].name
      ? ''
      : `<header><div>${icon(emblem, 19)} ${esc(p.title)}</div>${close}</header>`
  return `<section class="dialog ${p.kind} ${form}${wide ? ' illustrated' : ''}" role="dialog" aria-label="${esc(p.title)}" data-scene="${esc(p.point)}">${header}<div class="speech" aria-live="polite">${body}</div>${display.art ? '<div class="figure">' + display.art + '</div>' : ''}<div class="choices">${buttons}</div></section>`
}
export function finish(s: GameState) {
  const count = quests(s).filter((q) => q.done).length
  return `<div class="front">${border}<section class="title finale">${crest}<div>第 一 章　·　完</div><h1>晨曦再临</h1><p>两声晨钟，三声回应。<br>村庄与幼龙都等到了黎明。</p><p>旅途手记　${count} / ${quests(s).length}</p>
 <div class="title-actions">${s.party.length === 4 && landReady('ridge') ? button('continue', '继续第二章', 'step', 'gold') : ''}${button('home', '返回标题', 'home', 'dark')}${adventureButtons(s)}</div></section></div>`
}
const castIcons: Record<string, string> = {
  attack: 'sword',
  guard: 'guard',
  slash: 'sun',
  arrow: 'bow',
  cover: 'guard',
  lightning: 'bolt',
  tea: 'tea',
  herb: 'herb',
  prayer: 'heart',
  shoot: 'bow',
  untie: 'hand',
  spark: 'bolt'
}
function aimedAt(s: GameState, e: Enemy) {
  return esc(e.aimName || (e.target === 'all' ? '全队' : roleName(s, e.target)))
}
function orderName(s: GameState, move: Move, full = false) {
  const skill = skillsFor(s, move.actor).find((k) => k.id === move.skill)
  if (!skill) return ''
  const target = skill.targets.find((t) => t.id === move.target)
  const showTarget =
    target && (skill.targets.length > 1 || (target.id !== move.actor && target.id !== move.skill))
  return esc(skill.name + (full && showTarget ? ' → ' + target.name : ''))
}
export function forecast(s: GameState, moves: Move[]) {
  const b = s.battle!
  const f = b.field!
  const summary = battleOrder(s).map((a) => {
    const move = orderFor(s, moves, a.id)
    return `<li><strong>${esc(a.name)}</strong>　${move ? orderName(s, move, true) : a.hp ? '待命' : '倒下'}</li>`
  })
  const skills = battleOrder(s).flatMap((a) => skillsFor(s, a.id))
  const guides = Array.from(new Map(skills.filter((k) => k.objective).map((k) => [k.id, k])).values())
  return windowBox(
    esc(b.name) + ' · 第 ' + b.round + ' 回合',
    'flag',
    `<div class="guide"><h3>${esc(f.threat)}</h3><p>${esc(f.status)}<br>${esc(b.hint)}</p>
    ${f.note ? '<h3>上回合</h3><p>' + esc(f.note) + '</p>' : ''}
    <h3>本轮指令</h3><ul>${summary.join('')}</ul><p>${esc(planHint(s, moves))}</p>
    ${guides.map((k) => '<p><b>' + esc(k.name) + '</b>　' + esc(k.description) + '</p>').join('')}
    ${button('back', '返回指令', 'back', 'gold')}</div>`
  )
}
function fieldBar(s: GameState) {
  const b = s.battle!
  const f = b.field
  if (!f) return ''
  const steps =
    f.goal > 0
      ? Array.from(
          { length: f.goal },
          (_, i) => `<i class="${i < f.progress ? 'past' : i === f.progress ? 'current' : ''}"></i>`
        ).join('')
      : ''
  return `<button class="field" data-do="forecast" title="查看本轮指令与上轮结果">
  <span><strong>${icon('flag', 15)} ${esc(f.threat)}</strong>
  ${steps ? '<span class="spans" aria-label="进度 ' + f.progress + ' / ' + f.goal + '">' + steps + '</span>' : ''}
  ${esc(f.status)} ${icon('info', 15)}</span>
  <small>${esc(b.hint)}</small></button>`
}
export function combat(s: GameState, moves: Move[], skill: Skill | undefined, fast: boolean, actor?: Actor) {
  const b = s.battle!
  const dragon = b.id === 'dragon'
  const village = ['village', 'forest', 'mill', 'church', 'tower', 'ridge'].includes(s.map)
  if (b.defeated)
    return windowBox(
      dragon ? '先避开钟声' : '暂且休息',
      'moon',
      `<div class="reward">${crest}<p>${esc(b.hint)}<br>重新挑战会恢复战前状态。</p>
 ${button('retry', '重新挑战', 'retry', 'gold')}${button('retreat', village ? '回到村庄' : '原地整备', village ? 'home' : 'tent')}</div>`,
      'compact',
      ''
    )
  const bar = b.enemies
    .filter((e) => e.hp > 0)
    .map((e) => {
      const title = dragon ? '营救幼龙' : esc(e.name)
      const status = dragon ? '绳结 ' + b.rope + ' · 卡扣 ' + b.lock : e.hp + ' / ' + e.maxHp
      const meter = dragon
        ? `<progress class="rescue" aria-label="已解开的层数" value="${e.maxHp - b.rope - b.lock}" max="${e.maxHp}"></progress>`
        : `<progress value="${e.hp}" max="${e.maxHp}"></progress>`
      return `<div class="enemybar"><div class="spread"><b>${title}</b><span>${status}</span></div>${meter}<small class="${e.charge ? 'charge' : ''}">${esc(e.intent.split(' · ')[0])} → ${aimedAt(s, e)}</small></div>`
    })
    .join('')
  const order = battleOrder(s)
  const plan = planHint(s, moves)
  const list = order
    .map((a) => {
      const act = orderFor(s, moves, a.id)
      const name = act ? orderName(s, act) : ''
      const operation = skill
        ? skill.targets.some((t) => t.id === a.id)
          ? 'target'
          : ''
        : a.hp && (act || b.field)
          ? 'amend'
          : ''
      const tag = operation ? 'button' : 'div'
      const hint =
        operation === 'target' ? '选择目标' : act ? '撤销 ' + orderName(s, act, true) : '为该队员下令'
      return `<${tag} ${operation ? 'data-do="' + operation + ':' + a.id + '" title="' + hint + '"' : ''} class="friend ${actor?.id === a.id ? 'active' : ''} ${a.hp ? '' : 'down'}">${badge(a.id)}${meter(a)}${name ? '<em>' + name + '</em>' : ''}</${tag}>`
    })
    .join('')
  let commands = ''
  if (!actor) commands = button('turn', '确认行动', dragon ? 'hand' : 'fight', 'gold')
  else if (skill)
    commands = skill.targets.map((t) => button('target:' + t.id, esc(t.name), 'target', 'choice')).join('')
  else
    commands = skillsFor(s, actor.id)
      .map((k, i) => {
        const used = moves.filter((m) => m.skill === k.id).length
        const locked = k.disabled || (ITEMS[k.id]?.slot === 'potion' && s.items[k.id] <= used)
        const description =
          k.disabled ||
          (k.partner ? '与' + roleName(s, k.partner) + '协作，占用两次行动。' : '') + k.description
        const symbol = k.partner ? 'turn' : castIcons[k.id] || (k.objective ? 'hand' : 'magic')
        return `<button class="spell${k.objective ? ' mission' : ''}" data-do="skill:${k.id}" title="${esc(description)}" ${locked ? 'disabled' : ''}>${i < 9 ? '<kbd>' + (i + 1) + '</kbd>' : ''}${icon(symbol, 17)}<b>${esc(k.name)}</b>${k.cost ? '<small>' + k.cost + ' MP</small>' : ''}</button>`
      })
      .join('')
  return `<section class="combat${b.field ? ' strategic' : ''}">${fieldBar(s)}
 <div class="roundn">第 ${b.round} 回合</div>${canArrange(s) && moves.length === 0 && !skill ? button('arrange', '调整队形', 'turn', 'arrange') : ''}<div class="opponents">${bar}</div>
 <div class="tools top"><button data-do="fast" class="round">${fast ? '×2.3' : '×1'}</button>${round('pause', 'menu', '游戏菜单')}</div>
 <div class="battlebar"><div class="lineup">${list}</div>
 <div class="orders">${plan ? '<div class="plan" aria-live="polite">' + esc(plan) + '</div>' : ''}<header><b>${actor ? esc(actor.name) + (skill ? ' · ' + skill.name + '目标' : ' · 选择行动') : '全员就绪'}</b> <span id="skillhint">${esc(skill?.description || (b.field ? '点战况查看战报，点队员改令' : b.hint))}</span>${moves.length || skill ? button('undo', '返回', 'back', 'tiny') : ''}</header>
 <div class="commands">${commands}</div></div></div></section>`
}

const specialties: Record<Role, [string, string]> = {
  hero: ['剑与圆盾 · 旭日斩', '用剑斩开护甲，也能举盾替同伴挡下重击。'],
  ranger: ['白桦弓 · 破甲箭', '抢先射穿敌人的护甲，为同伴打开突破口。'],
  mage: ['雷晶杖 · 雷鸣', '以雷电击穿铜甲，用微弱的电流解开机关。'],
  healer: ['百合权杖 · 圣辉', '用圣光穿透护甲，祈愿能唤醒倒下的伙伴。']
}
export function creation(role: Role, name: string, restart: boolean) {
  return `<div class="shade creating"><section class="window" role="dialog" aria-modal="true" aria-label="创建主角">
  <header>${icon('feather')}<h2>${restart ? '重新启程' : '创建主角'}</h2>${round('back', 'x', '返回')}</header>
  <form class="body" id="creator">
  <label>你的名字<input name="name" autocomplete="off" maxlength="12" placeholder="给冒险者取个名字" value="${esc(name)}" required></label>
  <div class="jobs" role="group" aria-label="职业">${(Object.keys(ROLES) as Role[])
    .map(
      (key) =>
        `<button type="button" data-do="role:${key}" aria-pressed="${key === role}">${badge(key)}${ROLES[key].job}</button>`
    )
    .join('')}</div>
  <div class="specialty"><h3>${specialties[role][0]}</h3><p>${specialties[role][1]}</p></div>
  <div id="nameError" role="alert"></div>
  <button type="submit" class="btn gold">${icon('step')}${restart ? '确认角色' : '踏上旅程'}</button>
  </form></section></div>`
}
export function rename(s: GameState, later: boolean) {
  return windowBox(
    '修改主角名',
    'feather',
    `<form id="rename">
  <div class="profile">${badge(s.party[0].id)}<div><h3>${s.party[0].job}</h3><p>等级与冒险进度将保留。</p></div></div>
  <label>你的名字<input name="name" autocomplete="off" maxlength="12" required value="${esc(s.party[0].name)}"></label>
  <div id="nameError" role="alert"></div>
  <button class="btn gold" type="submit">${icon('check')}保存名字</button>
  ${later ? button('later', '稍后再说') : ''}</form>`,
    'compact',
    later ? 'later' : 'back'
  )
}
export function arrange(s: GameState, selected?: Role) {
  const order = battleOrder(s)
  const cut = frontCount(order.length)
  const rank = (actors: Actor[]) =>
    actors
      .map(
        (a) =>
          `<button data-do="swap:${a.id}" class="friend" aria-pressed="${a.id === selected}">${badge(a.id)}${meter(a)}</button>`
      )
      .join('')
  return windowBox(
    '调整队形',
    'turn',
    `<div class="ranks">
  <div class="threats">${s.battle!.enemies.map((e) => `<span>${icon('target', 16)} ${e.name} → ${aimedAt(s, e)}</span>`).join('')}</div>
  <div class="rank"><b>前排</b>${rank(order.slice(0, cut))}</div>
  <div class="rank"><b>后排</b>${rank(order.slice(cut))}</div>
  <div class="sequence">出手顺序　${order
    .filter((a) => a.hp > 0)
    .map((a) => esc(a.name))
    .join(' → ')}</div>
  <p aria-live="polite">${selected ? '再选一位与' + esc(roleName(s, selected)) + '交换位置。' : '点选两位队员换位。前排先行动，优先承受近战攻击。'}</p>
  ${button('back', '返回指令', 'check', 'gold')}</div>`,
    'arrangement'
  )
}
