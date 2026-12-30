import type { Stage } from '../stage'
import { icon } from '../ui'
import './turntable.css'

export function mountTurntable(host: Element, stage: Stage) {
  const view = document.createElement('div')
  view.className = 'turntable'
  view.innerHTML = `<div class="turntable-grip" title="左右拖动角色" tabindex="-1"></div>
    <div class="turntable-controls" role="group" aria-label="旋转角色">
      <button type="button" data-do="rotate:left" title="向左转（←）" aria-label="向左转">${icon('reset')}</button>
      <button type="button" data-do="rotate:front" title="转回正面（Home）">正面</button>
      <button type="button" data-do="rotate:right" title="向右转（→）" aria-label="向右转">${icon('retry')}</button>
    </div>`
  host.append(view)
  const grip = view.querySelector<HTMLElement>('.turntable-grip')!
  let last = 0
  grip.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    grip.setPointerCapture(e.pointerId)
    last = e.clientX
  }
  grip.onpointermove = (e) => {
    if (!e.isPrimary || !grip.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - last
    if (Math.abs(dx) < 2) return
    const span = Math.min(grip.clientWidth * 0.84, 480)
    stage.rotatePreview((dx * 2 * Math.PI) / span, true)
    last = e.clientX
  }
  return grip
}
