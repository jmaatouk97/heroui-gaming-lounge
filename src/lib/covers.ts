import type { Game } from '@/store/types'

const cache = new Map<string, string>()

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(' '); const lines: string[] = []; let cur = ''
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur); return lines
}

/** Generated 9:16 key-art for a game (no third-party artwork is bundled). Used by the Halo Ring and the game list. */
export function gameCover(g: Game, w = 432, h = 768): string {
  const key = `${g.id}-${w}`
  const hit = cache.get(key); if (hit) return hit
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d')!
  const grad = x.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, `hsl(${g.hue} 70% 44%)`); grad.addColorStop(1, `hsl(${g.hue2} 75% 20%)`)
  x.fillStyle = grad; x.fillRect(0, 0, w, h)
  // abstract shapes keyed to the game so every cover is distinct
  x.save(); x.globalAlpha = .18; x.fillStyle = '#fff'
  const seed = g.id.split('').reduce((t, ch) => t + ch.charCodeAt(0), 0)
  for (let i = 0; i < 6; i++) {
    const a = ((seed + i * 53) % 100) / 100, b = ((seed * 7 + i * 31) % 100) / 100
    x.beginPath(); x.arc(a * w, b * h, 40 + ((seed + i * 17) % 120), 0, Math.PI * 2); x.globalAlpha = .05 + (i % 3) * .035; x.fill()
  }
  x.restore()
  const glow = x.createRadialGradient(w * .75, h * .22, 10, w * .75, h * .22, w * .8)
  glow.addColorStop(0, 'rgba(255,255,255,.28)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = glow; x.fillRect(0, 0, w, h)
  const fade = x.createLinearGradient(0, h * .45, 0, h); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,.62)'); x.fillStyle = fade; x.fillRect(0, 0, w, h)
  x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '600 22px Inter, system-ui, sans-serif'; x.textBaseline = 'alphabetic'
  x.fillText(g.genre.toUpperCase(), 34, h - 190)
  x.fillStyle = '#fff'; x.font = '700 58px Inter, system-ui, sans-serif'
  const lines = wrap(x, g.title, w - 68).slice(0, 3)
  lines.forEach((l, i) => x.fillText(l, 34, h - 130 + i * 62 - (lines.length - 1) * 30))
  x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '500 22px "JetBrains Mono", ui-monospace, monospace'; x.fillText(`${g.launcher} · v${g.version}`, 34, h - 34)
  const url = c.toDataURL('image/jpeg', .9); cache.set(key, url); return url
}

export function skyImage(dark: boolean): string {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 900
  const x = c.getContext('2d')!
  const g = x.createLinearGradient(0, 0, 0, 900)
  if (dark) { g.addColorStop(0, '#0b1020'); g.addColorStop(.55, '#1b1f3f'); g.addColorStop(1, '#3a2b52') }
  else { g.addColorStop(0, '#cfe3ff'); g.addColorStop(.5, '#f6ddf0'); g.addColorStop(1, '#ffd9b8') }
  x.fillStyle = g; x.fillRect(0, 0, 1600, 900)
  const r = x.createRadialGradient(1100, 700, 20, 1100, 700, 700)
  r.addColorStop(0, dark ? 'rgba(255,140,90,.35)' : 'rgba(255,200,130,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 1600, 900)
  return c.toDataURL('image/jpeg', .85)
}

const iconCache = new Map<string, string>()
/** Square app-style icon: gradient + initials (readable at 24-48px). */
export function gameIcon(g: Game, px = 96): string {
  const hit = iconCache.get(g.id); if (hit) return hit
  const c = document.createElement('canvas'); c.width = c.height = px
  const x = c.getContext('2d')!
  const grad = x.createLinearGradient(0, 0, px, px); grad.addColorStop(0, `hsl(${g.hue} 70% 46%)`); grad.addColorStop(1, `hsl(${g.hue2} 75% 24%)`)
  x.fillStyle = grad; x.fillRect(0, 0, px, px)
  const glow = x.createRadialGradient(px * .75, px * .2, 2, px * .75, px * .2, px * .8); glow.addColorStop(0, 'rgba(255,255,255,.3)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = glow; x.fillRect(0, 0, px, px)
  const words = g.title.replace(/[:.]/g, '').split(' ').filter(w => !['of', 'the', 'SPORTS'].includes(w))
  const ini = (words.length === 1 ? words[0].slice(0, 2) : words.slice(0, 3).map(w => /^\d/.test(w) ? w : w[0]).join('')).toUpperCase().slice(0, 3)
  x.fillStyle = '#fff'; x.font = `700 ${ini.length > 2 ? px * .34 : px * .42}px Inter, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ini, px / 2, px / 2 + px * .03)
  const url = c.toDataURL('image/png'); iconCache.set(g.id, url); return url
}
