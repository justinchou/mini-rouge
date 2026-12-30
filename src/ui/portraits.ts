import type { Role } from '../../shared/game'
import type { Persona } from '../models/npc/cast'

export function portrait(id: Persona | Role, lead: Role = 'hero'): string {
  const key = id === 'childhood' ? `childhood-${lead}` : id === lead && id !== 'hero' ? `lead-${id}` : id
  return `<img class="portrait" alt="" src="/portraits/${encodeURIComponent(key)}.webp">`
}
