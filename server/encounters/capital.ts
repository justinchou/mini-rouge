import type { Round, Scene } from './round'

export function forecastCapital(r: Scene) {
  const {
    f,
    s,
    phase,
    enemies: [lower, belt]
  } = r
  if (f.id === 'capitalLock') {
    const threat = !lower.hp && phase !== '回灌' ? '石鳃停转' : phase
    const water = f.goal - f.progress
    r.mark(lower, threat, phase === '兽爪' ? r.pick() : phase === '反压' ? '左闸' : '右管')
    const status = '水位 ' + water + ' · 左闸排水 · 右管进水 · 船舷 ' + (2 - f.misses) + '/2'
    const guide = water
      ? '开左闸排水。反压时同时扳双阀' + (s.flags.capitalPressure ? '或借压' : '') + '。'
      : '浮阶已经露出。请渡工拖艇。'
    r.describe(status, guide + '回灌前塞住右管。', threat)
    return
  }
  f.seen ??= !!s.flags.capitalTested
  const sweep = phase === '上轴扫击' && !f.progress
  const steal = phase === '抢印' && lower.hp && f.progress < 2
  const tighten = phase === '重新张紧' && f.progress < 2
  r.mark(lower, steal ? '抢印' : f.progress >= 2 ? '锁定' : '停歇', '铜片')
  r.mark(
    belt,
    sweep ? '上轴扫击' : tighten ? phase : f.progress ? '已摘带' : '等待',
    sweep ? r.pick() : '共带'
  )
  const status =
    ['未脱带', '共带已摘', '下轴已锁', '空白已发 · 一枚窄坑'][f.progress] +
    ' · 废片 ' +
    f.misses +
    '/' +
    f.limit
  const hint = !f.seen
    ? '先看上下轴的齿模。攻击共带只让上轴暂停本轮。'
    : [
        f.forked ? '撑杆已固定，摘下共带。' : '撑起上传动杆再摘带，留意抢印和重新张紧。',
        '锁住下轴，防止重新挂带。',
        '手摇上轴，发出空白片。',
        '对面似乎还有人在动笔。'
      ][f.progress]
  r.describe(status, hint, sweep || steal || tighten ? phase : '停歇')
}

function lock(r: Round) {
  const {
    f,
    phase,
    enemies: [e]
  } = r
  const pressure =
    phase === '反压' && e.hp && !((r.action('upper') && r.action('lower')) || r.action('borrow'))
  if (phase === '反压' && e.hp && !pressure) r.blocked('pressure')
  if (pressure) r.note('pressure', '反压顶住了左闸，水位不降。')
  else if (r.action('drain')) f.progress++
  if (phase === '兽爪') r.strike(e, 'paw')
  if (phase === '回灌' && !r.action('plug')) {
    f.progress = Math.max(0, f.progress - 1)
    r.miss('flood', '右管回灌，船舷撞上台阶')
  } else if (phase === '回灌') r.blocked('flood')
  return f.progress === f.goal && !!r.action('tow')
}

function echo(r: Round) {
  const {
    f,
    phase,
    enemies: [lower, belt]
  } = r
  if (r.action('inspect')) f.seen = true
  if (r.action('slot')) f.forked = true
  if (r.action('steady') || (r.action('detach') && (f.forked || r.action('prop')))) {
    f.progress = 1
    f.forked = false
  } else if (r.action('detach')) r.note('detach', '传动杆没撑起来，够不着共带。')
  else if (r.action('lockAxis')) f.progress = 2
  else if (r.action('crank')) f.progress = 3
  else if (r.action('wait', 'fake')) {
    if (r.action('wait', 'fake')!.skill === 'wait') {
      f.progress = f.goal
      return true
    }
    f.progress = 2
    r.miss('fake', '自己的印子盖住了松子坑，得重新发片。废片')
  }

  if (phase === '上轴扫击' && !f.progress) {
    if (r.hit(belt)) r.note('sweep', '共带打滑，上轴只停这一轮。', belt)
    else r.strike(belt, 'sweep')
  }
  if (phase === '抢印' && lower.hp && f.progress < 2) {
    if (!r.action('mold')) r.miss('stamp', '下轴抢先补满了手印。废片')
    else r.blocked('stamp')
  }
  if (phase === '重新张紧' && f.progress === 1 && !r.action('relax')) {
    f.progress = 0
    r.note('tighten', '张轮拉紧，共带重新挂回。', belt)
  } else if (phase === '重新张紧' && f.progress === 1) r.blocked('tighten', belt)
  return false
}

export function resolveCapital(r: Round) {
  return r.f.id === 'capitalLock' ? lock(r) : echo(r)
}
