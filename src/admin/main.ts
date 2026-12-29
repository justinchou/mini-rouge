import '@fontsource/cinzel/latin-700.css'
import {
  CalendarDays,
  Clock3,
  createIcons,
  History,
  LockKeyhole,
  LogOut,
  RefreshCw,
  Sun,
  UsersRound
} from 'lucide'
import { request, ResponseError } from '../client'
import './style.css'

createIcons({ icons: { CalendarDays, Clock3, History, LockKeyhole, LogOut, RefreshCw, Sun, UsersRound } })

type Day = { dayAtMs: number; active: number | null; playMs: number | null }
type Report = {
  accounts: number
  todayActive: number
  weeklyActive: number
  playMs: number
  startedAtMs: number
  asOfMs: number
  expiresAtMs: number
  days: Day[]
}

const form = document.querySelector('form')!
const password = document.querySelector('input')!
const enter = form.querySelector('button')!
const text = (selector: string) => document.querySelector<HTMLElement>(selector)!
const button = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!
const status = text('#status')
const plot = text('#plot')
const table = text('tbody')
const week = text('#weeklyActive').parentElement!
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('mini-rouge-admin') : null
let metric: 'active' | 'playMs' = 'active'
let days: Day[] = []
let timeout = 0
let generation = 0

const formatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23'
})
const timestamp = (ms: number) => formatter.format(ms)
const count = (n: number) => n.toLocaleString('zh-CN')
function duration(ms: number, compact = false) {
  if (ms > 0 && ms < 1000) return '<1 秒'
  const seconds = Math.floor(ms / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  if (compact) {
    if (hours) return count(hours) + ' 小时'
    if (minutes) return minutes + ' 分'
    return seconds + ' 秒'
  }
  return [hours, minutes, seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

function trend() {
  button('#active').setAttribute('aria-pressed', String(metric === 'active'))
  button('#duration').setAttribute('aria-pressed', String(metric === 'playMs'))
  const max = Math.max(1, ...days.map((d) => d[metric] ?? 0))
  plot.replaceChildren()
  for (const d of days) {
    const column = document.createElement('div')
    const fill = document.createElement('div')
    const value = document.createElement('span')
    const date = document.createElement('time')
    date.textContent = timestamp(d.dayAtMs).slice(5, 10)
    const n = d[metric]
    if (n === null) {
      column.className = 'missing'
      column.title = timestamp(d.dayAtMs) + ' · 尚未采集'
      value.textContent = '—'
    } else {
      column.title = timestamp(d.dayAtMs) + ' · ' + (metric === 'active' ? count(n) + ' 人' : duration(n))
      fill.style.height = (n / max) * 82 + '%'
      value.textContent = metric === 'active' ? count(n) : duration(n, true)
    }
    fill.append(value)
    column.append(fill, date)
    plot.append(column)
  }
}

function show(report: Report) {
  const { startedAtMs, asOfMs, expiresAtMs, playMs } = report
  days = report.days
  form.hidden = true
  text('.headline').hidden = text('.actions').hidden = text('#dashboard').hidden = false
  document.body.classList.add('signed-in')
  text('#clock').textContent = timestamp(asOfMs)
  text('#coverage').textContent = timestamp(startedAtMs)
  text('#playMs').textContent = duration(playMs)
  text('#playMs').title = count(playMs) + ' 毫秒'
  const from = timestamp(Math.max(days[0].dayAtMs, startedAtMs))
  week.title = `周活实际采集范围（北京时间）\n${from} 至 ${timestamp(asOfMs)}\n按账号去重`
  for (const key of ['accounts', 'todayActive', 'weeklyActive'] as const) {
    text('#' + key).textContent = count(report[key])
  }
  table.replaceChildren()
  for (const d of days.slice().reverse()) {
    const row = document.createElement('tr')
    const date = row.insertCell()
    date.textContent = timestamp(d.dayAtMs).slice(0, 10)
    date.title = timestamp(d.dayAtMs)
    if (d.active === null || d.playMs === null) {
      row.className = 'unavailable'
      const cell = row.insertCell()
      cell.colSpan = 2
      cell.textContent = '未采集'
    } else {
      row.insertCell().textContent = count(d.active)
      const time = row.insertCell()
      time.textContent = duration(d.playMs)
      time.title = count(d.playMs) + ' 毫秒'
    }
    table.append(row)
  }
  trend()
  clearTimeout(timeout)
  timeout = window.setTimeout(() => lock('会话已过期，请重新登录'), expiresAtMs - asOfMs)
  status.textContent = ''
}

function lock(message = '', disabled = false) {
  generation++
  clearTimeout(timeout)
  days = []
  week.removeAttribute('title')
  plot.replaceChildren()
  table.replaceChildren()
  document.querySelectorAll('dd,header time,footer time').forEach((el) => {
    el.textContent = ''
    el.removeAttribute('title')
  })
  document.body.classList.remove('signed-in')
  text('.headline').hidden = text('.actions').hidden = text('#dashboard').hidden = true
  form.hidden = false
  password.value = ''
  enter.disabled = password.disabled = disabled
  status.textContent = message
}

async function refresh(secret?: string) {
  const current = ++generation
  enter.disabled = button('#refresh').disabled = true
  try {
    if (secret) await request('admin/login', { password: secret })
    const report = await request<Report>('admin/summary')
    if (current === generation) show(report)
  } catch (e) {
    if (current !== generation) return
    if (e instanceof ResponseError) {
      lock(e.code === 401 && !secret && !days.length ? '' : e.message, e.code === 403)
    } else if (days.length) {
      status.textContent = '更新失败，仍显示上次结果，请重试。'
    } else lock('暂时无法连接运营服务，请重试。')
  } finally {
    enter.disabled = password.disabled
    button('#refresh').disabled = false
  }
}

form.onsubmit = (event) => {
  event.preventDefault()
  const secret = password.value
  password.value = ''
  void refresh(secret)
}
button('#active').onclick = () => {
  metric = 'active'
  trend()
}
button('#duration').onclick = () => {
  metric = 'playMs'
  trend()
}
button('#refresh').onclick = () => void refresh()
button('#logout').onclick = async () => {
  lock('正在退出…', true)
  try {
    await request('admin/logout', {})
    channel?.postMessage('logout')
    lock()
  } catch {
    lock('未能确认退出。请恢复网络后刷新并重试。')
  }
}
channel?.addEventListener('message', () => lock())
window.addEventListener('pagehide', () => lock())
window.addEventListener('pageshow', (event) => {
  if (event.persisted) void refresh()
})
void refresh()
