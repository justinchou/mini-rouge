import { snowFlags, relaySteps } from '../../shared/combat'
import type { Round, Scene } from './round'

const posts = ['下岗 · 膝', '中岗 · 腰', '末灯 · 肩', '交班窗']

export function forecastStory(r: Scene) {
  const {
    f,
    s,
    phase,
    enemies: [e]
  } = r
  if (f.id === 'relayGroveBattle') {
    f.stage ??= 0
    const swing = phase === '摆钩'
    const threat = swing && !e.hp ? '摆钩已停' : phase
    r.mark(e, threat, swing ? r.pick() : '铃索')
    r.describe(
      `第 ${f.stage + 1}/4 步 · 握索 ${f.progress}/1 · 漏拦 ${f.misses}/${f.limit}`,
      relaySteps[f.stage][1] + '。先防住割缆或摆钩，才能继续交接。',
      threat
    )
    return
  }
  const threat = phase === '结冰' && !e.hp ? '冰壳已除' : phase
  r.mark(e, threat, posts[f.progress])
  const brick = s.flags.outpostBrick && !f.used
  const last = s.party.find((p) => p.id === f.last)?.name ?? '无人'
  r.describe(
    `${posts[f.progress]} · 已接 ${f.progress}/${f.goal} · 上岗 ${last} · 灯损 ${f.misses}/${f.limit}` +
      (brick ? ' · 有暖砖' : ''),
    f.progress === f.goal ? '护好灯，交还交班牌。' : '下岗旗短，中岗有双杆，末灯要越过墙头。接灯的人要换手。',
    threat
  )
}

export function resolveStory(r: Round) {
  const {
    f,
    s,
    phase,
    enemies: [e]
  } = r
  if (f.id === 'relayGroveBattle') {
    if (phase === '割缆' && r.action('pad')) r.blocked('slice')
    if (phase === '摆钩' && e.hp && r.action('deflect')) r.blocked('hook')
    if (phase === '割缆' && !r.action('pad')) r.miss('slice', '没垫木，刀口蹭伤铃索。漏拦')
    else if (phase === '摆钩' && e.hp && !r.action('deflect')) {
      r.strike(e, 'hook')
      r.miss('hook', '软环被钩回。漏拦')
    } else if (r.action(relaySteps[f.stage!][0])) {
      f.stage = f.stage! + 1
      if (f.stage === relaySteps.length) {
        f.progress = 1
        return true
      }
    }
    return false
  }

  const flag = r.action('flag')
  if (phase === '风' && !r.action('block')) r.miss('wind', '风压低了灯焰。灯损')
  else if (phase === '雪' && !r.action('shovel')) r.miss('snow', '积雪压住滑轨。灯损')
  else {
    if (phase === '风') r.blocked('wind')
    if (phase === '雪') r.blocked('snow')
    if (phase === '结冰' && e.hp) {
      if (s.flags.outpostBrick && !f.used) {
        f.used = true
        r.note('ice', '暖砖把冰锁化开了。')
      } else if (!r.action('warm')) {
        r.miss('ice', '交班锁冻住了。灯损')
        return false
      } else r.blocked('ice')
    }
    if (r.action('badge')) return true
    if (!flag) r.miss('flag', f.progress === f.goal ? '没人递牌。灯损' : '没人接灯。灯损')
    else if (f.last === flag.actor) r.miss('flag', '上岗的人得先腾出手。灯损')
    else if (flag.target !== snowFlags[f.progress][0]) r.miss('flag', '旗的高度与岗位不合。灯损')
    else {
      f.last = flag.actor
      f.progress++
    }
  }
  return false
}
