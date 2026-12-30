import { atlas } from './atlas'
import '@fontsource/cinzel-decorative/latin-900.css'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/noto-serif-sc/600.css'
import './style.css'
import './ui/interface.css'
import './ui/journey.css'
import './ui/instruments.css'
import { mountTurntable } from './ui/turntable'
import { replaySetup, stories, switchWorld, volume } from './ui/journey'
import { destinations, type Ending, type Replay, type Story, type Keepsake } from '../shared/journey'
import { landReady } from '../shared/lands'
import { Stage } from './stage'
import { Sync, request, ResponseError } from './client'
import * as ui from './ui'
import {
  resume,
  sound,
  toggleAudio,
  toggleMix,
  resetEffects,
  signalEnemies,
  playInteraction,
  stopAmbience
} from './music'
import { setActivity } from './activity'
import { battleOrder, canArrange } from '../shared/formation'
import { assignMove, orderFor } from '../shared/combat'
import { nameError } from '../shared/roles'
import {
  objective,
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
let focusActor: Role | undefined
let chosen: Role = 'hero'
let draft = ''
let replay: Replay
let book: Ending
let readingPage = 0
let endingPage = 0
let swap: Role | undefined
let timer = 0
const keys = new Set<string>()
function notify(message: string, ms = 2400, compact = false) {
  const obj = el('notice')
  clearTimeout(timer)
  obj.textContent = message
  obj.classList.toggle('compact', compact)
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
  if (near) near.innerHTML = ui.nearby(id, file?.state)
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
    resetEffects()
    resetOrders()
    endingPage = 0
    file = data
    popup = ''
    if (playing) {
      stage.show(data.state, true)
      resumeProfile(data.state)
    }
    render()
    notify('已接续最新存档', 1100, true)
  },
  (offline) => {
    el('connection').innerHTML = offline
      ? `<div class="offline">${ui.icon('retry')}<strong>连接中断 · 冒险暂停</strong><p>正在重新连接游戏服务…</p></div>`
      : ''
    stage.pause(offline)
    if (offline) resetEffects()
    control()
  },
  (message) => {
    file = undefined
    goHome()
    notify(message)
  }
)

function control() {
  const paused =
    !playing ||
    !file ||
    file.state.flags.creating ||
    document.hidden ||
    sync.disconnected ||
    [
      'pause',
      'account',
      'login',
      'register',
      'create',
      'restart',
      'overwrite',
      'help',
      'rename',
      'legacy',
      'replay',
      'depart',
      'explore',
      'resume',
      'read'
    ].includes(popup)
  setActivity(paused ? null : (file?.username ?? null))
  if (paused && !stage.menu) stopAmbience()
  stage.menu = !!paused
  stage.canMove = !!(
    playing &&
    !busy &&
    !document.hidden &&
    !sync.disconnected &&
    !popup &&
    file &&
    !file.state.flags.creating &&
    !file.state.panel &&
    !file.state.battle &&
    !file.state.completed &&
    !file.state.journey?.ending
  )
  if (!stage.canMove) stop()
}
function stop() {
  keys.clear()
  stick = undefined
  // 暂停期间不接受持续按键，保留已选中的自动寻路目标。
  if (stage.paused) {
    stage.input = { x: 0, z: 0 }
    stage.running = false
  } else stage.cancel()
  const knob = document.querySelector<HTMLElement>('.stick i')
  if (knob) knob.style.transform = ''
}
function renderLayer() {
  const previous = layer.querySelector('.turntable-grip')
  if (previous) measureField.unobserve(previous)
  layer.innerHTML = ''
  if (!popup) return
  const s = file?.state
  if (popup === 'register' || popup === 'login') layer.innerHTML = ui.auth(popup === 'register')
  else if (popup === 'help') layer.innerHTML = ui.manual()
  else if (file && s) {
    switch (popup) {
      case 'pause':
      case 'account':
        layer.innerHTML = ui.pause(file, playing, stage.markers)
        break
      case 'bag':
        layer.innerHTML = ui.bag(s, role)
        break
      case 'journal':
        layer.innerHTML = ui.journal(s)
        break
      case 'atlas':
        layer.innerHTML = atlas(s, stage.points, stage.position)
        break
      case 'create':
      case 'restart':
        layer.innerHTML = ui.creation(chosen, draft, popup === 'restart')
        measureField.observe(mountTurntable(layer.querySelector('.creating')!, stage))
        stage.measure()
        break
      case 'rename':
      case 'legacy':
        layer.innerHTML = ui.rename(s, popup === 'legacy')
        break
      case 'read':
        layer.innerHTML = volume(s, book, readingPage, true)
        break
      case 'replay':
      case 'depart':
        layer.innerHTML = replaySetup(s, replay, popup === 'depart')
        break
      case 'explore':
      case 'resume':
        layer.innerHTML = switchWorld(s, popup === 'resume')
        break
      case 'forecast':
        layer.innerHTML = ui.forecast(s, moves)
        break
      case 'arrange':
        layer.innerHTML = ui.arrange(s, swap)
        break
      case 'overwrite':
        layer.innerHTML = ui.windowBox(
          '重新启程',
          'reset',
          `<p>以「${ui.esc(draft)}」的名字踏上新旅程？确认后将覆盖本账号当前的冒险进度。</p><div class="menu">${ui.button('back', '返回修改', 'back', 'gold')}${ui.button('confirmRestart', '确认覆盖并启程', 'reset')}</div>`,
          'compact'
        )
        break
    }
  }
  base.inert = !!popup
}
function open(id = '') {
  layerPrevious = ['help', 'rename', 'read', 'replay', 'resume', 'explore'].includes(id) ? popup : ''
  if (id === 'arrange') swap = undefined
  popup = id
  renderLayer()
  base.inert = !!popup
  control()
}
// 字体载入和屏幕转向都可能改变文字与可视区域的宽度。
const saveLabelSize = new ResizeObserver(() => {
  const label = base.querySelector<HTMLElement>('.save-label')
  if (!label) return
  label.getAnimations().forEach((a) => a.cancel())
  const distance = label.getBoundingClientRect().width - label.parentElement!.getBoundingClientRect().width
  if (distance <= 0) return
  const duration = 1400 + Math.max(1200, distance * 32)
  const hold = 700 / duration
  const start = 'translateX(0)'
  const end = `translateX(-${distance}px)`
  label.animate(
    [
      { transform: start },
      { transform: start, offset: hold },
      { transform: end, offset: 1 - hold },
      { transform: end }
    ],
    { duration, iterations: Infinity, direction: 'alternate', delay: 700 }
  )
})
const measureField = new ResizeObserver(() => {
  const field = base.querySelector('.field')
  if (field) base.style.setProperty('--opponent-top', field.getBoundingClientRect().bottom + 4 + 'px')
  stage.measure()
})
function render(last = '') {
  measureField.disconnect()
  const s = file?.state
  base.inert = !!popup
  saveLabelSize.disconnect()
  if (['create', 'restart', 'overwrite'].includes(popup)) base.innerHTML = ''
  else if (!playing || !s) {
    base.innerHTML = ui.title(file)
    const label = base.querySelector<HTMLElement>('.save-label')
    if (label) {
      saveLabelSize.observe(label)
      saveLabelSize.observe(label.parentElement!)
    }
  } else if (s.battle) {
    stage.select(active(s)?.id || '')
    base.innerHTML = ui.combat(s, moves, targetSkill, fast, active(s))
    const field = base.querySelector('.field')
    if (field) measureField.observe(field)
  } else if (s.journey?.ending) base.innerHTML = volume(s, s.journey.ending, endingPage)
  else if (s.panel?.point === 'mirror') {
    base.innerHTML = `<div class="fitting-room">${ui.dialogue(s, last)}</div>`
    measureField.observe(mountTurntable(base.firstElementChild!, stage))
  } else if (s.panel) base.innerHTML = ui.dialogue(s, last)
  else if (s.completed) base.innerHTML = ui.finish(s)
  else base.innerHTML = ui.hud(s, stage.nearest, stage.markers)
  for (const el of base.querySelectorAll('.dialog,.battlebar,.opponents,.leftTop,.tools.top,.party,#near'))
    measureField.observe(el)
  stage.measure()
  renderLayer()
  control()
}
function goHome() {
  resetEffects()
  playing = false
  sync.stop()
  stage.skip()
  void stage.title()
  popup = ''
  resetOrders()
  render()
}
function resumeProfile(s: GameState) {
  if (s.flags.creating) {
    chosen = 'hero'
    draft = ''
    popup = 'create'
    stage.preview(chosen)
  } else if (!s.flags.named && !s.journey?.ending && !s.panel && !s.battle && !s.completed) popup = 'legacy'
}
function enter(data: ApiResponse) {
  file = data
  playing = true
  endingPage = 0
  popup = ''
  resetOrders()
  if (!data.state.flags.creating) stage.show(data.state, true)
  resumeProfile(data.state)
  sync.start()
  render()
  sound('open')
  if (
    !popup &&
    !data.state.journey?.ending &&
    !data.state.completed &&
    !data.state.panel &&
    !data.state.battle
  )
    notify(ui.zoneName(data.state) + ' · ' + (data.state.version ? '欢迎回来' : '第一章　消失的晨钟'))
}
async function send(action: Action) {
  if (busy || !file || sync.busy) return
  const before = file.state
  let outdoorHud: HTMLElement | null = null
  if (
    playing &&
    !before.flags.creating &&
    !before.journey?.ending &&
    !['restart', 'explore', 'resume', 'replay'].includes(action.type) &&
    !before.battle &&
    !before.panel &&
    !before.completed
  )
    action.position = stage.position
  busy = true
  control()
  const scroll = layer.querySelector('.items')?.scrollTop ?? base.querySelector('.body')?.scrollTop
  try {
    const reply = await sync.act(before, action)
    if (!reply) return
    const s = reply.state
    file = reply
    const reload = ['create', 'restart', 'explore', 'replay', 'resume', 'continue', 'travel'].includes(
      action.type
    )
    const profile = reload || ['rename', 'renameLater'].includes(action.type)
    if (reload || s.journey?.ending) endingPage = 0
    if (profile) {
      popup = ''
      draft = ''
    }
    if (!playing && action.type === 'rename') {
      render()
      notify('主角名字已保存')
      return
    }
    if (!playing) {
      enter(reply)
      return
    }
    resetOrders()
    let skipped = false
    if (reply.events.length) {
      base.innerHTML = `<div class="tools top">${ui.round('skip', 'skip', '跳过演出')}</div>`
      skipped = !!(await stage.perform(reply.events, fast ? 2.3 : 1))
      if (file !== reply) return
    }
    playInteraction(before, s, action)
    if (!before.room && s.room && action.type === 'interact') {
      // 过门期间暂停输入，旧地图和工具栏也随室外场景收起。
      outdoorHud = base.querySelector<HTMLElement>('.hud')
      if (outdoorHud) outdoorHud.hidden = true
      stage.enterDoor(action.id)
      await new Promise((resolve) => window.setTimeout(resolve, 430))
      if (file !== reply) return
    }
    stage.show(s, reload, action)
    if (!popup && !s.flags.named) resumeProfile(s)
    if (!skipped && s.battle && !s.battle.defeated && action.type !== 'formation')
      signalEnemies(s, !before.battle || action.type === 'retry')
    if (action.type === 'rename') notify('主角名字已保存')
    if (s.panel?.kind === 'victory' && s.panel.point !== 'dragon' && before.battle) sound('win')
    if (
      !reload &&
      s.panel?.cue &&
      (action.type === 'choose' ||
        before.panel?.point !== s.panel.point ||
        before.panel.step !== s.panel.step)
    ) {
      sound(s.panel.cue === 'call' ? 'bell' : 'reply', s.panel.point === 'sampleBell')
    }
    if (s.journey?.ending && !reload) sound('win')
    else if (action.type === 'resume') notify('已返回当前冒险 · ' + ui.zoneName(s))
    else if (action.type === 'explore') notify('继续探索 · ' + ui.zoneName(s))
    else if (action.type === 'continue') notify('第二章　北岭驿站')
    else if (ui.zoneName(s) !== ui.zoneName(before)) notify(ui.zoneName(s))
    else if (!reload && s.party.length > before.party.length) {
      notify(s.party.at(-1)!.name + ' 加入队伍')
      sound('win')
    }
    if (action.type === 'buy' || action.type === 'equip' || action.type === 'use') {
      notify({ buy: '已放入行囊', equip: '已装备', use: '已使用' }[action.type], 1050)
      sound('open')
    }
    render(action.type === 'choose' ? action.id : '')
    if (scroll && !profile) {
      const list = layer.querySelector('.items') || base.querySelector('.body')
      if (list) list.scrollTop = scroll
    }
  } catch (e) {
    notify(e instanceof Error ? e.message : '暂时无法完成操作')
  } finally {
    if (outdoorHud?.isConnected) outdoorHud.hidden = false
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
function resetOrders() {
  moves = []
  targetSkill = undefined
  focusActor = undefined
}
function active(s: GameState) {
  const ready = battleOrder(s).filter((a) => a.hp > 0 && !orderFor(s, moves, a.id))
  return ready.find((a) => a.id === focusActor) || ready[0]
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
  const actor = active(s)?.id
  if (!actor || !targetSkill.targets.some((t) => t.id === id)) return
  moves = assignMove(s, moves, actor, { actor, skill: targetSkill.id, target: id })
  targetSkill = undefined
  focusActor = undefined
  render()
}
function back() {
  if (popup === 'legacy') {
    void send({ type: 'renameLater' })
    return
  }
  if (popup === 'create') {
    goHome()
    return
  }
  if (popup === 'depart') {
    popup = 'replay'
    renderLayer()
    return
  }
  if (popup === 'overwrite') {
    open('restart')
    return
  }
  if (popup === 'restart' && file) {
    popup = ''
    if (playing) stage.show(file.state, true)
    else void stage.title()
    render()
    return
  }
  if (popup) {
    open(layerPrevious)
    return
  }
  if (!playing || !file) return
  const s = file.state
  if (s.battle && (moves.length || targetSkill)) {
    if (targetSkill) targetSkill = undefined
    else focusActor = moves.pop()?.actor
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
  if (what !== 'jump') sound('click')
  switch (what) {
    case 'jump':
      stage.jump()
      return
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
    case 'markers':
      stage.markers = !stage.markers
      localStorage.setItem('markers', stage.markers ? '1' : '0')
      render()
      layer.querySelector<HTMLButtonElement>('[data-do=markers]')?.focus()
      return
    case 'score':
    case 'effects':
      toggleMix(what)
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
        await request('logout', { username: account })
        file = undefined
        goHome()
      } catch (e) {
        if (e instanceof ResponseError && e.code === 401) {
          file = await request('state').catch(() => undefined)
          goHome()
          if (file) notify('账号已更换，请确认后退出')
        } else notify('退出失败，请重新连接后再试')
      } finally {
        busy = false
        control()
      }
      return
    case 'home':
      if (
        file &&
        !file.state.battle &&
        !file.state.panel &&
        !file.state.completed &&
        !file.state.journey?.ending
      )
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
    case 'rename':
    case 'arrange':
    case 'forecast':
      open(what)
      return
    case 'bag':
      role = (id ?? file?.state.party[0].id ?? 'hero') as Role
      open('bag')
      return
    case 'restart':
      chosen = 'hero'
      draft = ''
      popup = 'restart'
      stage.preview(chosen)
      render()
      return
    case 'role':
      chosen = id as Role
      draft = document.querySelector<HTMLInputElement>('#creator [name=name]')!.value
      stage.preview(chosen)
      renderLayer()
      return
    case 'rotate':
      stage.rotatePreview(id === 'front' ? undefined : (id === 'left' ? -1 : 1) * (Math.PI / 4))
      return
    case 'confirmRestart':
      if (popup === 'overwrite') await send({ type: 'restart', role: chosen, name: draft })
      return
    case 'later':
      await send({ type: 'renameLater' })
      return
    case 'swap': {
      if (!file || !canArrange(file.state)) return
      if (swap && swap !== id) {
        const order = battleOrder(file.state).map((a) => a.id)
        const i = order.indexOf(swap),
          j = order.indexOf(id as Role)
        ;[order[i], order[j]] = [order[j], order[i]]
        swap = undefined
        await send({ type: 'formation', order })
      } else {
        swap = swap === id ? undefined : (id as Role)
        renderLayer()
      }
      return
    }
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
    case 'read':
      book = id as Ending
      readingPage = 0
      open('read')
      break
    case 'page':
      if (popup === 'read') {
        readingPage = Number(id)
        renderLayer()
      } else {
        endingPage = Number(id)
        render()
      }
      break
    case 'replay':
      replay = {
        type: 'replay',
        story: stories(s)[0],
        node: 'start',
        role: s.party[0].id,
        name: s.party[0].name
      }
      open('replay')
      break
    case 'node':
    case 'job':
    case 'story':
    case 'gift': {
      if (popup !== 'replay') return
      const scroll = layer.querySelector('.body')!.scrollTop
      const name = layer.querySelector<HTMLInputElement>('#replay [name=name]')?.value
      if (name !== undefined) replay.name = name
      if (what === 'node') {
        replay = { type: 'replay', node: id as Replay['node'], story: replay.story }
        if (id === 'start') Object.assign(replay, { role: s.party[0].id, name: s.party[0].name })
      } else if (what === 'job') {
        if (id === 'restore') {
          delete replay.role
          delete replay.name
        } else {
          replay.role = id as Role
          replay.name ??= s.party[0].name
        }
      } else if (what === 'gift') {
        if (id === 'none') delete replay.keepsake
        else replay.keepsake = id as Keepsake
      } else replay.story = id as Story
      renderLayer()
      layer.querySelector('.body')!.scrollTop = scroll
      layer.querySelector<HTMLElement>(`[data-do="${command}"]`)?.focus({ preventScroll: true })
      break
    }
    case 'depart':
      if (popup === 'depart') await send(replay)
      break
    case 'explore':
    case 'resume':
      open(what)
      break
    case 'switch':
      if (popup === 'explore' || popup === 'resume') await send({ type: popup })
      break
    case 'continue':
      await send({ type: 'continue' })
      break
    case 'travel': {
      const map = destinations(s).find((m) => m === id && landReady(m))
      if (map) await send({ type: 'travel', map })
      break
    }
    case 'lead': {
      const ids = objective(s).ids
      if (ids[0]) {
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
    case 'amend': {
      const actor = s.party.find((a) => a.id === id && a.hp)
      if (!actor || !s.battle || targetSkill) return
      focusActor = actor.id
      moves = assignMove(s, moves, actor.id)
      render()
      break
    }
    case 'skill': {
      const actor = active(s)
      if (!actor) return
      const k = skillsFor(s, actor.id).find((k) => k.id === id)
      if (k) selectSkill(s, k)
      break
    }
    case 'target':
      selectTarget(s, id)
      break
    case 'turn':
      if (active(s)) return
      await send({ type: 'turn', moves })
      break
  }
}
layer.addEventListener(
  'toggle',
  (e) => {
    const details = e.target
    if (!(details instanceof HTMLDetailsElement) || !details.open) return
    const region = details.closest<HTMLElement>('.body > .world-preview, .body')
    if (region)
      region.scrollTop += details.getBoundingClientRect().top - region.getBoundingClientRect().top - 8
  },
  true
)
document.addEventListener('submit', (e) => {
  e.preventDefault()
  const form = e.target as HTMLFormElement
  if (form.id === 'auth') return void submit(form)
  if (!file || busy || sync.busy) return
  const name = String(new FormData(form).get('name')).trim()
  if (form.id === 'replay') {
    if (replay.role) {
      const error = nameError(name, replay.role)
      el('nameError').textContent = error
      if (error) return
      replay.name = name
    }
    popup = 'depart'
    renderLayer()
    return
  }
  const rename = form.id === 'rename'
  const error = nameError(name, rename ? file.state.party[0].id : chosen)
  el('nameError').textContent = error
  if (error) return
  if (rename) void send({ type: 'rename', name })
  else if (popup === 'restart') {
    draft = name
    open('overwrite')
  } else if (popup === 'create') void send({ type: 'create', role: chosen, name })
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
  const radius = Math.hypot(x, z)
  const scale = Math.max(radius, b.width * 0.42)
  const knob = pad.firstElementChild as HTMLElement
  knob.style.transform = `translate(${(x * b.width * 0.3) / scale}px,${(z * b.width * 0.3) / scale}px)`
  stage.running = radius > b.width * 0.32
  stage.input = radius < b.width * 0.055 ? { x: 0, z: 0 } : { x: x / scale, z: z / scale }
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
  stage.running = !!held('ShiftLeft', 'ShiftRight')
  stage.input.x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  stage.input.z = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
}
document.addEventListener('keydown', (e) => {
  resume()
  if (e.altKey || e.metaKey || e.ctrlKey || sync.disconnected) return
  if (
    busy &&
    (e.key === 'Escape' || e.code === 'Space' || e.code === 'Enter') &&
    base.querySelector('[data-do=skip]')
  ) {
    e.preventDefault()
    if (!e.repeat) stage.skip()
    return
  }
  if (e.key === 'Escape') {
    e.preventDefault()
    void act('back')
    return
  }
  if (e.target instanceof HTMLInputElement || (e.target as Element)?.matches('summary')) return
  const root = popup ? layer : base
  if (!stage.canMove && root.querySelector('.turntable')) {
    const rotationKeys: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', Home: 'front' }
    const direction = rotationKeys[e.code]
    if (direction) {
      e.preventDefault()
      if (!e.repeat) void act('rotate:' + direction)
      return
    }
    if ((e.target as Element).closest('.turntable') && ['Space', 'Enter', 'KeyE'].includes(e.code)) {
      e.preventDefault()
      if (!e.repeat && e.target instanceof HTMLButtonElement) e.target.click()
      return
    }
  }
  if (stage.canMove && e.code === 'KeyK') {
    e.preventDefault()
    if (!e.repeat) stage.jump()
    return
  }
  if (stage.canMove && /^(Key[ASDW]|Arrow|Shift)/.test(e.code)) {
    e.preventDefault()
    keys.add(e.code)
    updateKeys()
    return
  }
  if (e.repeat || busy) {
    if (['Enter', 'Space'].includes(e.code)) e.preventDefault()
    return
  }
  const enterKey = ['Enter', 'Space', 'KeyE'].includes(e.code)
  const selector =
    !popup && base.querySelector('.dialog .choice') ? '.dialog .choice' : 'button:not(:disabled)'
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>(selector)).filter(
    (b) => b.offsetWidth > 0
  )
  if (e.key.startsWith('Arrow')) {
    e.preventDefault()
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const add = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1
    buttons[i < 0 ? (add > 0 ? 0 : buttons.length - 1) : (i + add + buttons.length) % buttons.length]?.focus()
    return
  }
  if (enterKey) {
    e.preventDefault()
    if (
      e.code !== 'KeyE' &&
      document.activeElement?.matches('button:focus-visible') &&
      root.contains(document.activeElement)
    ) {
      ;(document.activeElement as HTMLButtonElement).click()
      return
    }
    if (stage.canMove && stage.nearest) {
      void send({ type: 'interact', id: stage.nearest })
      return
    }
    if (stage.canMove) return
    if (['switch', 'depart', 'explore', 'resume'].includes(popup)) return
    if (root.querySelector('.dialog .choice + .choice, .test-bench, .beat-key, .irrevocable')) {
      root.querySelector<HTMLButtonElement>('.choice')?.focus()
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
  control()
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
