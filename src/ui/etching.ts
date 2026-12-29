import type { Choice } from '../../shared/game'
import { esc } from '../ui'

// 机关上的金属、玻璃与刻度沿用同一比例。单张插图只画存档中已经看到的细节。
export const gold = '#ffdc93',
  mint = '#9be8d1',
  sky = '#93cee9',
  red = '#ff9f7e',
  dim = '#9db4c6'
export const wood = 'url(#grain)',
  metal = 'url(#brass)',
  glass = 'url(#glass)'

export function ink(title: string, body: string, h = 106) {
  return `<svg class="etching" role="img" aria-label="${esc(title)}" viewBox="0 0 360 ${h}"
    stroke-linecap="round" stroke-linejoin="round" fill="none">
    <defs>
      <linearGradient id="grain" x2="0" y2="1"><stop stop-color="#ae7041"/><stop offset="1" stop-color="#62352a"/></linearGradient>
      <linearGradient id="brass" x2=".28" y2="1"><stop stop-color="#ffedbb"/><stop offset=".55" stop-color="#d9a05a"/><stop offset="1" stop-color="#96552f"/></linearGradient>
      <linearGradient id="glass" x2=".2" y2="1"><stop stop-color="#54cfc1"/><stop offset="1" stop-color="#255474"/></linearGradient>
    </defs>
    ${body}</svg>`
}

export function line(d: string, color = gold, weight = 2, fill = 'none') {
  return `<path d="${d}" stroke="${color}" stroke-width="${weight}" fill="${fill}"/>`
}

export function dot(x: number, y: number, radius: number, fill = metal, stroke = gold) {
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="${stroke}"/>`
}

export function label(x: number, y: number, text: string | number, color = '#ffebc4', size = 15) {
  return `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-size="${size}">${esc(String(text))}</text>`
}

export function place(x: number, y: number, body: string, transform = '') {
  return `<g transform="translate(${x} ${y}) ${transform}">${body}</g>`
}

export function repeat(n: number, draw: (i: number) => string) {
  return Array.from({ length: n }, (_, i) => draw(i)).join('')
}

export function buttons(options: Choice[], mark: (id: string) => string) {
  return options
    .map(
      ({ id, label }) =>
        `<button class="btn choice marked" data-do="choose:${esc(id)}">${mark(id)}<span>${esc(label)}</span></button>`
    )
    .join('')
}

export function badge(paths: string, tint = gold) {
  return `<svg class="insignia" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="${tint}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
}

export function flag(style: string) {
  const cloth =
    style === 'long'
      ? 'M7 3H22L20 36 12 32 7 36Z'
      : style === 'short'
        ? 'M7 4L35 10 7 17Z'
        : 'M7 4H35V27L22 18 7 27Z'
  return badge(
    line('M6 3V37', gold, 3) +
      line(cloth, '#ffe7bf', 1.6, '#c55b46') +
      (style === 'long' ? line('M12 6V29M18 6V29', gold, 1) : '')
  )
}
