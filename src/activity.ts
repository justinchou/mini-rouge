// 心跳只读当前账号，和动作重试、轮询及存档版本互相独立。
const idleMs = 60_000
const periodMs = 8_000
let player: string | null = null
let inputAt = -Infinity
let active: { username: string; started: number; key: Promise<string>; timer: number } | undefined

async function post(data: object, end = false) {
  const response = await fetch('/api/activity', {
    method: 'POST',
    keepalive: end,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(6_000)
  })
  if (!response.ok) throw new Error('计时中断')
  return response.json()
}

function finish() {
  if (active) void pulse(true)
}

async function pulse(end: boolean) {
  const session = active
  if (!session) return
  const now = Math.min(performance.now(), inputAt + idleMs)
  const elapsedMs = Math.max(0, Math.floor(now - session.started))
  if (end) {
    window.clearInterval(session.timer)
    active = undefined
  }
  try {
    const stream = await session.key
    if (end || session === active) await post({ username: session.username, stream, elapsedMs, end }, end)
  } catch {
    // 统计中断不影响游玩，下一次输入重新建段，不回填空白。
    if (session === active) {
      window.clearInterval(session.timer)
      active = undefined
    }
  }
}

const foreground = () => !document.hidden && document.hasFocus() && navigator.onLine
const idle = () => performance.now() - inputAt >= idleMs

function begin() {
  if (active || !player || !foreground() || idle()) return
  const started = performance.now()
  const key = post({ username: player }).then((response) => response.stream as string)
  const timer = window.setInterval(() => void pulse(!foreground() || idle()), periodMs)
  active = { username: player, key, timer, started }
  void key.catch(() => {
    if (active?.key === key) {
      window.clearInterval(timer)
      active = undefined
    }
  })
}

export function setActivity(username: string | null) {
  if (username === player) return
  finish()
  player = username
  begin()
}

function interact(event: Event) {
  if (!event.isTrusted || !foreground()) return
  if (event.type === 'pointermove' && !(event as PointerEvent).buttons) return
  if (idle()) finish()
  inputAt = performance.now()
  begin()
}

for (const type of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'click']) {
  window.addEventListener(type, interact, { capture: true, passive: true })
}
for (const type of ['blur', 'pagehide', 'offline']) window.addEventListener(type, finish)
window.addEventListener('focus', begin)
document.addEventListener('visibilitychange', () => (document.hidden ? finish() : begin()))
