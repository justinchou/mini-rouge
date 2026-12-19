import type { Action, ApiResponse, Command, GameState } from '../shared/game'

export class ResponseError extends Error {
  constructor(
    public code: number,
    message: string
  ) {
    super(message)
  }
}
export async function request<T = ApiResponse>(
  path: string,
  data?: unknown,
  timeout = path === 'login' || path === 'register' ? 15000 : 8500
): Promise<T> {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeout)
  try {
    const r = await fetch('/api/' + path, {
      method: data ? 'POST' : 'GET',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
      signal: controller.signal
    })
    if (r.status >= 500) throw new Error('服务暂时无法连接')
    const body = await r.json()
    if (!r.ok) throw new ResponseError(r.status, body.error || '请重新尝试')
    return body
  } finally {
    clearTimeout(id)
  }
}
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
const wait = (n: number) => new Promise<void>((resolve) => setTimeout(resolve, n))

// 探索与战斗共用一个串行写入口。重试保留原操作编号，旧版本不会替换新存档。
export class Sync {
  private active = false
  private checking = false
  private timer?: ReturnType<typeof setInterval>
  private lifetime = 0
  disconnected = false
  get busy() {
    return this.active || this.disconnected
  }
  constructor(
    private current: () => ApiResponse | undefined,
    private restore: (data: ApiResponse) => void,
    private status: (lost: boolean) => void,
    private expired: (message: string) => void
  ) {}
  start() {
    this.stop()
    this.timer = setInterval(() => {
      if (!document.hidden) void this.poll()
    }, 3500)
  }
  stop() {
    this.lifetime++
    this.lost(false)
    clearInterval(this.timer)
    this.timer = undefined
  }
  offline() {
    if (this.timer || this.active) this.lost(true)
  }
  private lost(value: boolean) {
    if (value === this.disconnected) return
    this.disconnected = value
    this.status(value)
  }
  async poll() {
    const previous = this.current()
    if (!this.timer || this.active || this.checking || !previous) return
    this.checking = true
    const generation = this.lifetime
    try {
      const latest = await request<ApiResponse | { username: string; version: number }>(
        'state?version=' + previous.state.version,
        undefined,
        4000
      )
      if (this.active || generation !== this.lifetime || previous !== this.current()) return
      if (latest.username !== previous.username) {
        this.expired('账号已更换，请重新登录')
        return
      }
      if ('state' in latest && latest.state.version !== previous.state.version) this.restore(latest)
      this.lost(false)
    } catch (e) {
      if (this.active || generation !== this.lifetime || previous !== this.current()) return
      if (e instanceof ResponseError && e.code === 401) this.expired('请重新登录')
      else this.lost(true)
    } finally {
      this.checking = false
    }
  }
  async act(state: GameState, action: Action): Promise<ApiResponse | null> {
    const user = this.current()?.username
    if (this.busy || !user) return null
    const command: Command = {
      username: user,
      action,
      requestId: uid(),
      version: state.version
    }
    const generation = this.lifetime
    this.active = true
    let verify = false
    try {
      while (this.lifetime === generation) {
        try {
          if (verify) {
            const latest = await request('state')
            if (generation !== this.lifetime) return null
            if (user !== latest.username) {
              this.expired('当前账号已切换')
              return null
            }
            if (latest.state.version !== command.version) {
              this.restore(latest)
              this.lost(false)
              return null
            }
          }
          const reply = await request('action', command)
          if (generation !== this.lifetime) return null
          this.lost(false)
          return reply
        } catch (e) {
          if (generation !== this.lifetime) return null
          if (e instanceof ResponseError) {
            if (e.code === 401) {
              this.expired(e.message)
              return null
            }
            if (e.code !== 409) {
              this.lost(false)
              throw e
            }
          }
          this.lost(true)
          verify = true
          await wait(1400)
        }
      }
      return null
    } finally {
      this.active = false
    }
  }
}
