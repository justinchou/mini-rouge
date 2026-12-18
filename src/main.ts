import '@fontsource/cinzel-decorative/latin-900.css'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/noto-serif-sc/600.css'
import './style.css'
import { Stage } from './stage'
import { Sync, request, ResponseError } from './client'
import * as ui from './ui'
import { resume, sound, toggleAudio } from './music'
import {
  POINTS,
  MAPS,
  objective,
  visible,
  skillsFor,
  type GameState,
  type ApiResponse,
  type Action,
  type Move,
  type Role,
  type Skill
} from '../shared/game'

const el = (id: string) => document.getElementById(id)!
const base = el('ui'),
  layer = el('layer')
let popup = '',
  role: Role = 'hero',
  layerPrevious = ''
let file: ApiResponse | undefined,
  playing = false,
  busy = false,
  fast = localStorage.getItem('fast') === '1'
let moves: Move[] = [],
  targetSkill: Skill | undefined
let timer = 0
const keys = new Set<string>()
function notify(message: string, ms = 2400) {
  const obj = el('notice')
  clearTimeout(timer)
  obj.textContent = message
  obj.classList.add('show')
  timer = window.setTimeout(() => obj.classList.remove('show'), ms)
}
function initialize() {
  try {
    return new Stage()
  } catch (err) {
    base.innerHTML = ui.windowBox(
      '绘图功能无法启动',
      'sun',
      '<p>请使用支持 WebGL 2 的浏览器并打开图形加速，然后刷新页面。</p>',
      '',
      ''
    )
    throw err
  }
}
const stage = initialize()
stage.error = notify
stage.onNear = (id) => {
  const near = el('near')
  if (near) near.innerHTML = ui.nearby(id)
}
stage.onArrival = (id) => {
  void send({ type: 'interact', id })
}
stage.onTravel = (stopped) => {
  const status = base.querySelector('.synced')
  if (status) status.textContent = stopped ? '保存中…' : '行进中'
  if (stopped && stage.canMove) void send({ type: 'save' })
}
const sync = new Sync(
  () => file,
  (data) => {
    moves = []
    targetSkill = undefined
    file = data
    popup = ''
    if (playing) stage.show(data.state, true)
    render()
    notify('已接续最新存档')
  },
  (offline) => {
    el('connection').innerHTML = offline
      ? `<div class="offline">${ui.icon('retry')}<strong>连接中断 · 冒险暂停</strong><p>正在重新连接游戏服务…</p></div>`
      : ''
    stage.paused = offline
    if (offline) stop()
    control()
  },
  (message) => {
    file = undefined
    goHome()
    notify(message)
  }
)

function control() {
  stage.canMove = !!(
    playing &&
    !busy &&
    !sync.disconnected &&
    !popup &&
    file &&
    !file.state.panel &&
    !file.state.battle &&
    !file.state.completed
  )
  if (!stage.canMove) stop()
}
function stop() {
  keys.clear()
  stage.cancel()
  const stick = document.querySelector<HTMLElement>('.stick i')
  if (stick) stick.style.transform = ''
}
function atlas(s: GameState) {
  const q = objective(s)
  const pos = stage.position
  const points = stage.points.filter(
    (p) => visible(s, p.id) && !(POINTS[p.id].kind === 'chest' && !s.flags[p.id])
  )
  const coord = (x: number, z: number) => `left:${50 + x * 3.6}%;top:${50 + z * 2.77}%`
  const plain = `<div class="atlas-map"><div class="rose">N<br>↑</div>${points.map((p) => `<button style="${coord(p.x, p.z)}" class="pin ${q.ids.includes(p.id) ? 'goldpin' : ''}" data-do="poi:${p.id}">${ui.icon(ui.actionIcon(p.id) ?? 'star', 14)} ${POINTS[p.id].name}</button>`).join('')}<div class="player-dot" style="${coord(pos.x, pos.z)}"></div></div>`
  return ui.windowBox(
    MAPS[s.map] + ' · 区域地图',
    'map',
    plain + `<p class="atlas-key">◆ 所在位置　·　点选地标前往</p>`,
    'wide atlas'
  )
}
function renderLayer() {
  layer.innerHTML = ''
  if (!popup) return
  const s = file?.state
  if (popup === 'register' || popup === 'login') layer.innerHTML = ui.auth(popup === 'register')
  else if (popup === 'help') layer.innerHTML = ui.manual()
  else if (file && s) {
    switch (popup) {
      case 'pause':
      case 'account':
        layer.innerHTML = ui.pause(file, playing)
        break
      case 'bag':
        layer.innerHTML = ui.bag(s, role)
        break
      case 'journal':
        layer.innerHTML = ui.journal(s)
        break
      case 'atlas':
        layer.innerHTML = atlas(s)
        break
      case 'restart':
        layer.innerHTML = ui.windowBox(
          '重新启程',
          'reset',
          `<p>重新开始会覆盖当前账号的冒险进度。确定要回到第一天吗？</p><div class="menu">${ui.button('back', '保留进度', 'back', 'gold')}${ui.button('confirmRestart', '确认重新开始', 'reset')}</div>`,
          'compact'
        )
        break
      case 'fork':
        layer.innerHTML = ui.windowBox(
          '森林岔路',
          'turn',
          `<p>先去哪里寻找晨钟的线索？</p><div class="menu">${ui.button('poi:toMill', '废弃磨坊 · 莉娅', 'bolt', 'gold')}${ui.button('poi:toChurch', '古老教堂 · 米娅', 'sun')}</div>`,
          'compact'
        )
        break
    }
  }
  base.inert = !!popup
}
function open(id = '') {
  layerPrevious = id === 'help' || id === 'restart' ? popup : ''
  popup = id
  renderLayer()
  base.inert = !!popup
  control()
}
function render() {
  const s = file?.state
  base.inert = !!popup
  if (!playing || !s) base.innerHTML = ui.title(file)
  else if (s.battle) {
    stage.select(s.party.filter((p) => p.hp > 0)[moves.length]?.id || '')
    base.innerHTML = ui.combat(s, moves, targetSkill, fast)
  } else if (s.panel) base.innerHTML = ui.dialogue(s)
  else if (s.completed) base.innerHTML = ui.finish(s)
  else base.innerHTML = ui.hud(s, stage.nearest)
  renderLayer()
  control()
}
function goHome() {
  playing = false
  sync.stop()
  stage.skip()
  void stage.title()
  popup = ''
  moves = []
  targetSkill = undefined
  render()
}
function enter(data: ApiResponse) {
  file = data
  playing = true
  popup = ''
  moves = []
  targetSkill = undefined
  stage.show(data.state, true)
  sync.start()
  render()
  sound('open')
  if (!data.state.completed && !data.state.panel && !data.state.battle)
    notify(MAPS[data.state.map] + ' · ' + (data.state.version ? '欢迎回来' : '第一章　消失的晨钟'))
}
async function send(action: Action) {
  if (busy || !file || sync.busy) return
  const before = file.state
  if (!before.battle && !before.panel && !before.completed) action.position = stage.position
  busy = true
  control()
  const scroll = layer.querySelector('.items')?.scrollTop ?? base.querySelector('.body')?.scrollTop
  try {
    const reply = await sync.act(before, action)
    if (!reply) return
    const s = reply.state
    file = reply
    if (!playing) {
      enter(reply)
      return
    }
    moves = []
    targetSkill = undefined
    if (reply.events.length) {
      base.innerHTML = `<div class="tools top">${ui.round('skip', 'skip', '跳过演出')}</div>`
      await stage.perform(reply.events, fast ? 2.3 : 1)
      if (file !== reply) return
    }
    stage.show(s, action.type === 'restart')
    if (s.panel?.kind === 'victory') sound('win')
    if (s.panel?.kind === 'ending') {
      if (s.panel.speaker === '晨钟') sound('bell')
      else if (s.panel.speaker === '远山') sound('reply')
    }
    if (s.map !== before.map) notify(MAPS[s.map])
    else if (s.party.length > before.party.length) {
      notify(s.party.at(-1)!.name + ' 加入队伍')
      sound('win')
    }
    if (action.type === 'buy' || action.type === 'equip' || action.type === 'use') {
      notify({ buy: '已放入行囊', equip: '已装备', use: '已使用' }[action.type], 1050)
      sound('open')
    }
    render()
    if (scroll) {
      const list = layer.querySelector('.items') || base.querySelector('.body')
      if (list) list.scrollTop = scroll
    }
  } catch (e) {
    notify(e instanceof Error ? e.message : '暂时无法完成操作')
  } finally {
    busy = false
    control()
  }
}
async function submit(form: HTMLFormElement) {
  if (busy) return
  const error = el('loginError')
  const button = form.querySelector('button[type=submit]')!
  const values = new FormData(form)
  busy = true
  button.setAttribute('disabled', '')
  error.textContent = '正在翻开冒险记录…'
  try {
    const data = await request(form.dataset.register === 'true' ? 'register' : 'login', {
      username: String(values.get('username')).trim(),
      password: values.get('password')
    })
    enter(data)
  } catch (e) {
    error.textContent = e instanceof ResponseError ? e.message : '无法连接游戏服务，请稍后重试'
  } finally {
    busy = false
    button.removeAttribute('disabled')
    control()
  }
}
function active(s: GameState) {
  return s.party.filter((a) => a.hp > 0)[moves.length]
}
function selectSkill(s: GameState, k: Skill) {
  if (k.disabled) {
    notify(k.disabled)
    return
  }
  targetSkill = k
  if (k.targets.length === 1) selectTarget(s, k.targets[0].id)
  else render()
}
function selectTarget(s: GameState, id: string) {
  if (!targetSkill) return
  moves.push({ actor: active(s).id, skill: targetSkill.id, target: id })
  targetSkill = undefined
  render()
}
function back() {
  if (popup) {
    open(layerPrevious)
    return
  }
  if (!playing || !file) return
  const s = file.state
  if (s.battle && (moves.length || targetSkill)) {
    if (targetSkill) targetSkill = undefined
    else moves.pop()
    render()
    return
  }
  if (s.panel?.canClose) void send({ type: 'close' })
  else if (!s.panel) open('pause')
}
async function act(command: string) {
  if (command === 'skip') {
    stage.skip()
    return
  }
  if (busy || sync.disconnected) return
  const [what, id] = command.split(':')
  sound('click')
  switch (what) {
    case 'back':
    case 'undo':
      back()
      return
    case 'full':
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        notify('浏览器未允许全屏')
      }
      render()
      return
    case 'sound':
      toggleAudio()
      render()
      return
    case 'start': {
      if (!file) {
        open('register')
        return
      }
      try {
        busy = true
        const latest = await request('state')
        if (latest.username !== file.username) {
          file = latest
          render()
          notify('账号已更换，请确认后继续')
        } else enter(latest)
      } catch (e) {
        if (e instanceof ResponseError) open('login')
        else notify('暂时无法连接游戏服务')
      } finally {
        busy = false
        control()
      }
      return
    }
    case 'logout':
      try {
        busy = true
        const account = file?.username
        const latest = await request('state')
        if (latest.username !== account) {
          file = latest
          goHome()
          notify('账号已更换，请确认后退出')
          return
        }
        await request('logout', { username: account })
        file = undefined
        goHome()
      } catch (e) {
        if (e instanceof ResponseError && e.code === 401) {
          file = undefined
          goHome()
        } else notify('退出失败，请重新连接后再试')
      } finally {
        busy = false
        control()
      }
      return
    case 'home':
      if (file && !file.state.battle && !file.state.panel && !file.state.completed)
        await send({ type: 'save' })
      goHome()
      return
    case 'peek': {
      const f = document.querySelector<HTMLInputElement>('[name=password]')!
      f.type = f.type === 'password' ? 'text' : 'password'
      document.querySelector('[data-do=peek]')!.innerHTML = ui.icon(
        f.type === 'password' ? 'eye' : 'noeye',
        19
      )
      return
    }
    case 'register':
    case 'login':
    case 'journal':
    case 'help':
    case 'pause':
    case 'account':
    case 'atlas':
    case 'restart':
      open(what)
      return
    case 'bag':
      role = (id ?? 'hero') as Role
      open('bag')
      return
    case 'confirmRestart':
      open()
      await send({ type: 'restart' })
      return
    case 'poi':
      open()
      stage.navigate(id)
      return
    case 'fast':
      fast = !fast
      localStorage.setItem('fast', fast ? '1' : '0')
      render()
      return
  }
  if (!file) return
  const s = file.state
  switch (what) {
    case 'lead': {
      const ids = objective(s).ids
      if (ids.length > 1) open('fork')
      else if (ids[0]) {
        open()
        stage.navigate(ids[0])
      }
      break
    }
    case 'choose':
    case 'buy':
      await send({ type: what, id })
      break
    case 'equip':
    case 'use':
      await send({ type: what, id, target: role })
      break
    case 'next':
    case 'close':
    case 'retry':
    case 'retreat':
      await send({ type: what })
      break
    case 'skill': {
      const k = skillsFor(s, active(s).id).find((k) => k.id === id)
      if (k) selectSkill(s, k)
      break
    }
    case 'target':
      selectTarget(s, id)
      break
    case 'turn':
      await send({ type: 'turn', moves })
      break
  }
}
document.addEventListener('submit', (e) => {
  e.preventDefault()
  void submit(e.target as HTMLFormElement)
})
document.addEventListener('click', (e) => {
  const node = e.target as HTMLElement
  const button = node.closest<HTMLElement>('[data-do]')
  if (button) {
    void act(button.dataset.do!)
    return
  }
  const point = node.closest<HTMLElement>('[data-point]')
  if (point) {
    stage.navigate(point.dataset.point!)
    return
  }
  if (node.tagName === 'CANVAS') stage.clickAt(e.clientX, e.clientY)
  if (node.classList.contains('speech'))
    node.closest('.dialog')?.querySelector<HTMLButtonElement>('button[data-do=next]')?.click()
})
function hint(e: Event) {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('.spell')
  if (btn && el('skillhint')) el('skillhint').textContent = btn.title
}
document.addEventListener('mouseover', hint)
document.addEventListener('focusin', hint)
let stick: number | undefined
function drag(e: PointerEvent) {
  const pad = el('stick')
  if (!pad || stick !== e.pointerId) return
  const b = pad.getBoundingClientRect()
  const x = e.clientX - b.x - b.width / 2,
    z = e.clientY - b.y - b.height / 2
  const scale = Math.max(Math.hypot(x, z), b.width * 0.3)
  const knob = pad.firstElementChild as HTMLElement
  knob.style.transform = `translate(${(x * b.width * 0.3) / scale}px,${(z * b.width * 0.3) / scale}px)`
  stage.input = { x: x / scale, z: z / scale }
}
document.addEventListener('pointerdown', (e) => {
  resume()
  const pad = (e.target as HTMLElement).closest('#stick')
  if (!pad || !stage.canMove) return
  stick = e.pointerId
  pad.setPointerCapture(stick)
  drag(e)
})
document.addEventListener('pointermove', drag)
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  document.addEventListener(ev, (e) => {
    if ((e as PointerEvent).pointerId !== stick) return
    stick = undefined
    stop()
  })
function updateKeys() {
  const held = (...codes: string[]) => +codes.some((code) => keys.has(code))
  stage.input.x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  stage.input.z = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
}
document.addEventListener('keydown', (e) => {
  resume()
  if (e.altKey || e.metaKey || e.ctrlKey || sync.disconnected) return
  if (e.key === 'Escape') {
    e.preventDefault()
    void act('back')
    return
  }
  if (e.target instanceof HTMLInputElement) return
  if (stage.canMove && /^(Key[ASDW]|Arrow)/.test(e.code)) {
    e.preventDefault()
    keys.add(e.code)
    updateKeys()
    return
  }
  if (e.repeat || busy) return
  const enterKey = ['Enter', 'Space', 'KeyE'].includes(e.code)
  const root = popup ? layer : base
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).filter(
    (b) => b.offsetWidth > 0
  )
  if (e.key.startsWith('Arrow')) {
    e.preventDefault()
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const add = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1
    buttons[(i + add + buttons.length) % buttons.length]?.focus()
    return
  }
  if (enterKey) {
    e.preventDefault()
    if (stage.canMove && stage.nearest) {
      void send({ type: 'interact', id: stage.nearest })
      return
    }
    if (stage.canMove) return
    if (
      e.code !== 'KeyE' &&
      document.activeElement?.matches('button:focus-visible') &&
      buttons.includes(document.activeElement as HTMLButtonElement)
    ) {
      ;(document.activeElement as HTMLButtonElement).click()
      return
    }
    root
      .querySelector<HTMLButtonElement>(
        '[data-do="next"],[data-do="turn"],.spell:not(:disabled),.choice,[data-do=start],[data-do=retry],button.gold'
      )
      ?.click()
    return
  }
  if (stage.canMove) {
    const cmd = ({ KeyM: 'atlas', KeyB: 'bag', KeyJ: 'journal' } as Record<string, string>)[e.code]
    if (cmd) void act(cmd)
  } else if (/^[1-9]$/.test(e.key)) {
    root.querySelectorAll<HTMLButtonElement>('.commands button,.choices button')[Number(e.key) - 1]?.click()
  }
})
document.addEventListener('keyup', (e) => {
  if (keys.delete(e.code)) updateKeys()
})
window.addEventListener('blur', stop)
document.addEventListener('visibilitychange', () => {
  stop()
  if (!document.hidden) void sync.poll()
})
window.addEventListener('online', () => void sync.poll())
window.addEventListener('offline', () => sync.offline())
async function boot() {
  const session = request('state', undefined, 3600).catch(() => undefined)
  await stage.title()
  render()
  const data = await session
  if (!playing && data && !popup) {
    file = data
    render()
  }
}
void boot().catch(() => {
  base.innerHTML = ui.windowBox('未能载入晨曦村', 'sun', '<p>请检查网络和游戏资源后刷新页面。</p>', '', '')
})
