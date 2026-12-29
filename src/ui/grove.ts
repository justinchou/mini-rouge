import type { GameState } from '../../shared/game'
import { icon } from '../ui'

// 木砖压低吊筐，测满三块才记录承重。两排绳的位置与战斗的高低索保持一致。
function loadTest(n: number, upper: boolean) {
  const load = n || 0
  const warning = upper && load === 2
  const y = 34 + load * 13
  const bricks = Array.from(
    { length: load },
    (_, i) =>
      `<rect x="63" y="${y - 10 * (i + 1)}" width="62" height="10" rx="2" stroke="#704335" fill="#e5a361"/>`
  ).join('')
  return `<svg class="rope-test" role="img" aria-label="木砖 ${load} 块" viewBox="0 0 300 93">
    <path d="M12 5H193M23 5V85M174 5V85" stroke="#c99a68" stroke-width="6"/>
    <g opacity="${n === undefined ? 0.3 : 1}"><path d="M41 12H147M41 12V${y}H147V12" stroke="#f6d699" fill="none" stroke-width="2"/>
    <path d="M41 ${y}H147L133 ${y + 10}H55Z" fill="#99522e" stroke="#e5b877"/>${bricks}
    <path d="M147 ${y}h58" stroke="#b39e80" stroke-width="3"/><path d="M198 ${y - 5}l10 5l-10 5Z" fill="#ffcf6c"/></g>
    <path d="M211 17V83M211 34h8m-8 13h8m-8 13h8m-8 13h8" fill="none" stroke="#aec3d6"/>
    <path d="M205 ${upper ? 60 : 73}h26" stroke="#faa075" stroke-width="2"/>
    <text x="234" y="${upper ? 65 : 78}" fill="#ffc392" font-size="14">限位</text>
    <text x="233" y="23" fill="${warning ? '#ffc392' : '#bee9dc'}" font-size="15">${n === undefined ? '未挂' : load + ' 块'}</text>
    </svg>`
}

function lines(s: GameState, drill: boolean) {
  const step = s.puzzle.groveDrill || 0
  const side = (high: boolean) => {
    const filled = !drill && (high ? s.flags.groveSisters : s.flags.groveBed)
    const bell = !drill && s.puzzle.groveBell === (high ? 1 : 2)
    const sweeping = drill && step === (high ? 0 : 2)
    return `<div class="cable${sweeping ? ' swept' : ''}">
      <strong>${high ? '高索' : '低索'}</strong>
      <span class="lift">${bell ? icon('bell', 17) : ''}${filled ? (high ? '姐妹 1 + 1' : '炭工连床 3') : '空筐'}</span>
      <small>${drill ? (sweeping ? '摆臂扫过' : '稳住') : high ? '承二 · 攀扣' : '承三 · 可卧'}</small></div>`
  }
  return `<div class="hoist">${side(true)}${side(false)}
    <span class="drum ${drill && step === 1 ? 'locked' : ''}">${drill ? (step === 1 ? '锁轮' : '空转') : '总闸'}</span></div>`
}

function listener(s: GameState, last: string) {
  const aligned = s.flags.groveAligned
  const matched = !s.flags.groveStrip && s.flags.groveCalibrated
  if (!aligned && !matched && !['west', 'south', 'water', 'cart'].includes(last)) return ''
  const skew = matched || aligned ? 0 : last === 'south' ? -1 : 1
  return `<div class="wood-ears">${[1, -1]
    .map(
      (dir) => `<div>
    <span>${dir === 1 ? '左' : '右'}</span><i style="--shift:${skew * dir}"></i></div>`
    )
    .join('')}</div>`
}

export function groveDiagram(s: GameState, last: string): string {
  const point = s.panel!.point
  switch (point) {
    case 'groveHigh':
    case 'groveLow':
      return loadTest(s.puzzle[point], point === 'groveHigh')
    case 'groveRoll':
    case 'groveLoad':
    case 'groveRescue':
      return lines(s, point === 'groveRoll')
    case 'groveListen':
      return listener(s, last)
    case 'groveLine':
      if (!s.flags.groveLight && !s.panel!.choices.some((c) => c.id === 'lower')) return ''
      return `<div class="tethers ${s.flags.grovePact ? 'taut' : ''}"><b>东枝站</b>
        <span>高栏<i></i></span><span>低栏<i></i></span></div>`
    default:
      return ''
  }
}
