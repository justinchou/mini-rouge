import { after, test } from 'node:test'
import { play } from './scenery-play'

Object.assign(globalThis, {
  document: {
    createElement: () => ({
      getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} })
    })
  }
})
after(() => {
  Reflect.deleteProperty(globalThis, 'document')
})

for (const story of ['watch', 'road', 'tide'] as const) {
  test(story + ' 地标实走、主支线选择、物证、重载与回程', () => {
    play(story)
  })
}
