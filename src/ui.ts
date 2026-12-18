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
  type IconNode
} from 'lucide'
import { muted } from './music'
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
  return `<div class="front">
  ${border}${titleTools()}
  <section class="title">
   <div class="logo" aria-label="Mini Rouge">
    <div class="rays"><span>✦</span><strong>Mini</strong><span>✦</span></div>
    <h1>Rouge</h1>
    <div class="subtitle"><i></i>消失的晨钟<i></i></div>
   </div>
   <div class="title-actions">
    ${button('start', data ? '继续冒险' : '开始冒险', 'sword', 'gold')}
    ${data ? button('account', esc(data.username) + ' · ' + MAPS[data.state.map], 'user', 'dark') : button('login', '读取存档', 'book', 'dark')}
    <button data-do="help" class="plain">${icon('help', 16)} 玩法指南</button>
   </div>
  </section>
  <div class="footer"><span>CHAPTER &nbsp; I</span><i></i>第一章</div>
 </div>`
}
export function windowBox(title: string, pic: string, inside: string, cls = '', back = 'back') {
  return `<div class="shade"><section class="window ${cls}" role="dialog" aria-label="${title}" aria-modal="true">
 <header>${icon(pic, 25)}<h2>${title}</h2>${back ? round(back, 'x', '关闭') : ''}</header><div class="body">${inside}</div></section></div>`
}
export function auth(register: boolean) {
  const text = register ? '创建冒险者' : '读取存档'
  return windowBox(
    text,
    register ? 'feather' : 'book',
    `<form id="auth" data-register="${register}">
 <label>用户名<input name="username" required minlength="2" maxlength="24" autocomplete="username" placeholder="2～24 位汉字、字母或数字" autocapitalize="off"></label>
 <label>密码<div class="secret"><input name="password" required type="password" minlength="8" maxlength="72" autocomplete="${register ? 'new' : 'current'}-password" placeholder="游戏专用密码，至少 8 位"><button type="button" aria-label="显示密码" data-do="peek">${icon('eye', 19)}</button></div></label>
 <div id="loginError" role="alert"></div>
 <button class="btn gold" type="submit">${icon(register ? 'sword' : 'login')}${register ? '注册并出发' : '登录并继续'}</button>
 <button class="plain" type="button" data-do="${register ? 'login' : 'register'}">${register ? '已有账号，登录续玩' : '第一次来？创建冒险者'}</button>
 </form>`,
    'compact'
  )
}
export function manual() {
  return windowBox(
    '玩法指南',
    'book',
    `<div class="guide">
 <h3>${icon('compass')} 寻找晨钟</h3><p>晨曦村已三天没有日出。先去村口广场找村长，追寻同伴与铜钟的下落。金色叹号标记当前目标，岔路两侧都能探索。</p>
 <h3>${icon('step')} 走近并交谈</h3><p>按 WASD 或方向键移动，按 E 或空格交互。手机可用左下摇杆移动。点地面行走，点路标或任务可自动走近。按 Esc 返回。</p>
 <h3>${icon('fight')} 并肩作战</h3><p>先看敌人下回合的动作，依次为伙伴选择招式与目标。普通攻击恢复魔力，防御化解重击。全员就绪后确认行动。战败可重新挑战。</p>
 <h3>${icon('save')} 再会</h3><p>每回合自动存档。换设备时连接同一游戏服务，使用原账号登录即可续玩。离线时冒险暂停，重连后自动恢复。</p></div>`
  )
}
const portraits = { hero: 'sword', ranger: 'bow', mage: 'magic', healer: 'sun' }
function meter(a: Actor) {
  return `<div class="stats"><div><b>${a.name}</b><span>Lv.${a.level}</span></div>
 <div><progress class="life" value="${a.hp}" max="${a.maxHp}"></progress><small>${a.hp}/${a.maxHp}</small></div>
 <div><progress value="${a.mp}" max="${a.maxMp}"></progress><small>${a.mp}/${a.maxMp}</small></div></div>`
}
const badge = (role: Role) => `<span class="badge ${role}">${icon(portraits[role], 21)}</span>`
const purse = (s: GameState) => `<b class="coins">${icon('coins', 18)} ${s.gold}</b>`
export const actionIcon = (id: string) =>
  ({
    enemy: 'fight',
    exit: 'step',
    shop: 'shop',
    rest: 'heart',
    npc: 'chat',
    puzzle: 'key',
    object: 'hand',
    chest: 'bag'
  })[POINTS[id].kind]
export function nearby(id: string) {
  return id ? button('poi:' + id, POINTS[id].name + ' <kbd>E</kbd>', actionIcon(id), 'gold') : ''
}
export function hud(s: GameState, near: string) {
  const q = objective(s)
  return `<div class="hud">
 <div class="leftTop"><div class="zone">${icon('compass', 23)}<b>${MAPS[s.map]}</b><i></i>${purse(s)}</div>
 <button class="goal" data-do="lead">${icon('flag', 16)}<span>${q.text}</span>${icon('next', 15)}</button></div>
 <div class="tools top">${round('journal', 'scroll', '任务手册 J')}${round('atlas', 'map', '区域地图 M')}${round('bag', 'bag', '背包 B')}${round('pause', 'menu', '游戏菜单')}</div>
 <div class="party">${s.party.map((a) => `<button data-do="bag:${a.id}" class="friend ${!a.hp ? 'down' : ''}">${badge(a.id)}${meter(a)}</button>`).join('')}</div>
 <div class="keys">移动 <kbd>W A S D</kbd> 　交互 <kbd>E</kbd></div>
 <div class="stick" id="stick"><i></i></div>
 <div id="near">${nearby(near)}</div>
 <div class="synced">${icon('save', 15)} 已保存</div>
 </div>`
}
export function journal(s: GameState) {
  return windowBox(
    '旅途手记',
    'scroll',
    `<div class="entries">${quests(s)
      .map(
        (q, i) =>
          `<article class="${q.done ? 'done' : ''}">${icon(q.done ? 'check' : i === 0 ? 'flag' : 'feather')}<div><b>${q.name}</b><p>${q.text}</p></div></article>`
      )
      .join('')}</div>
 ${!s.completed ? button('lead', '前往当前目标', 'compass', 'gold') : ''}`
  )
}
export function pause(data: { username: string; state: GameState }, playing: boolean) {
  const s = data.state
  const settings = playing
    ? button('sound', muted ? '开启声音' : '关闭声音', muted ? 'mute' : 'sound') +
      (document.fullscreenEnabled ? button('full', '切换全屏', 'full') : '') +
      button('help', '玩法指南', 'book') +
      button('home', '返回标题', 'home')
    : ''
  return windowBox(
    playing ? '游戏菜单' : '我的冒险',
    'user',
    `<div class="profile">${badge('hero')}<div><h3>${esc(data.username)}</h3><p>${MAPS[s.map]}　·　Lv.${s.party[0].level}　·　${s.party.length} 人</p></div></div>
 <div class="menu">${button('back', playing ? '继续游戏' : '返回', 'next', 'gold')}${settings}${button('restart', '重新开始', 'reset')}${button('logout', '退出账号', 'exit')}</div>`,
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
export function dialogue(s: GameState) {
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
  const buttons = p.choices.length
    ? p.choices.map((ch) => button('choose:' + ch.id, ch.label, '', 'choice')).join('')
    : button(
        'next',
        p.kind === 'victory' ? '收下奖励' : p.kind === 'ending' ? '继续' : '下一步',
        'next',
        'gold'
      )
  const close = p.canClose ? round('close', 'x', '离开') : ''
  if (p.kind === 'victory')
    return windowBox(
      '战斗胜利',
      'win',
      `<div class="reward">${crest}<h3>${p.title}</h3><p>${p.text}</p>${buttons}</div>`,
      'compact',
      ''
    )
  return `<section class="dialog ${p.kind}"><header><div>${icon(p.kind === 'puzzle' ? 'key' : p.kind === 'ending' ? 'sun' : 'feather', 19)} ${p.speaker || p.title}</div>${close}</header><div class="speech">${p.speaker && p.title !== p.speaker ? '<small>' + p.title + '</small>' : ''}${p.text}</div><div class="choices">${buttons}</div></section>`
}
export function finish(s: GameState) {
  const count = quests(s).filter((q) => q.done).length
  return `<div class="front">${border}<section class="title finale">${crest}<div>第 一 章　·　完</div><h1>晨曦再临</h1><p>两声晨钟，三声回应。<br>村庄与幼龙都等到了黎明。</p><p>旅途手记　${count} / ${quests(s).length}</p>
 <div class="title-actions">${button('home', '返回标题', 'home', 'gold')}${button('restart', '再次启程', 'reset', 'dark')}</div></section></div>`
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
export function combat(s: GameState, moves: Move[], skill: Skill | undefined, fast: boolean) {
  const b = s.battle!
  if (b.defeated)
    return windowBox(
      '暂且休息',
      'moon',
      `<div class="reward">${crest}<p>旅程还在继续。可以从战斗开始前重新挑战，或先回村整备。</p>
 ${button('retry', '重新挑战', 'retry', 'gold')}${button('retreat', '回到村庄', 'home')}</div>`,
      'compact',
      ''
    )
  const dragon = b.id === 'dragon'
  const bar = b.enemies
    .filter((e) => e.hp > 0)
    .map(
      (e) =>
        `<div class="enemybar"><div class="spread"><b>${e.name}</b><span>${dragon ? '绳结 ' + b.rope + ' · 卡扣 ' + b.lock : e.hp + ' / ' + e.maxHp}</span></div><progress value="${e.hp}" max="${e.maxHp}"></progress><small class="${e.charge ? 'charge' : ''}">${e.intent.split(' · ')[0]} → ${e.target === 'all' ? '全队' : ROLES[e.target].name}</small></div>`
    )
    .join('')
  const actor = s.party.filter((a) => a.hp > 0)[moves.length]
  const list = s.party
    .map((a) => {
      const act = moves.find((o) => o.actor === a.id)
      const name = act ? skillsFor(s, a.id).find((sk) => sk.id === act.skill)?.name : ''
      const selectable = skill?.targets.some((t) => t.id === a.id)
      const tag = selectable ? 'button' : 'div'
      return `<${tag} ${selectable ? 'data-do="target:' + a.id + '"' : ''} class="friend ${actor?.id === a.id ? 'active' : ''} ${a.hp ? '' : 'down'}">${badge(a.id)}${meter(a)}${name ? '<em>' + name + '</em>' : ''}</${tag}>`
    })
    .join('')
  let commands = ''
  if (!actor) commands = button('turn', '确认行动', 'fight', 'gold')
  else if (skill)
    commands = skill.targets.map((t) => button('target:' + t.id, t.name, 'target', 'choice')).join('')
  else
    commands = skillsFor(s, actor.id)
      .map((k, i) => {
        const used = moves.filter((m) => m.skill === k.id).length
        const locked = k.disabled || (ITEMS[k.id]?.slot === 'potion' && s.items[k.id] <= used)
        return `<button class="spell" data-do="skill:${k.id}" title="${k.description}" ${locked ? 'disabled' : ''}><kbd>${i + 1}</kbd>${icon(castIcons[k.id] || 'magic', 17)}<b>${k.name}</b>${k.cost ? '<small>' + k.cost + ' MP</small>' : ''}</button>`
      })
      .join('')
  return `<section class="combat">
 <div class="roundn">第 ${b.round} 回合</div><div class="opponents">${bar}</div>
 <div class="tools top"><button data-do="fast" class="round">${fast ? '×2' : '×1'}</button>${round('pause', 'menu', '游戏菜单')}</div>
 <div class="battlebar"><div class="lineup">${list}</div>
 <div class="orders"><header><b>${actor ? actor.name + (skill ? ' · ' + skill.name + '目标' : ' · 选择行动') : '全员就绪'}</b> <span id="skillhint">${skill?.description || b.hint}</span>${moves.length || skill ? button('undo', '返回', 'back', 'tiny') : ''}</header>
 <div class="commands">${commands}</div></div></div></section>`
}
