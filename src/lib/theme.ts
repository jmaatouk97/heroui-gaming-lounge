// Appearance engine: the Studio edits real HeroUI v3 CSS variables (see heroui.com/docs/react/getting-started/colors)
export type Mode = 'light' | 'dark' | 'system'
export type Density = 'compact' | 'standard' | 'comfortable'
export type MotionLevel = 'full' | 'subtle' | 'off'

export interface TokenDef { key: string; label: string; group: string; hint?: string }

/** Every HeroUI colour token that the Studio can override. `key` is the CSS variable name without `--`. */
export const TOKENS: TokenDef[] = [
  { key: 'accent', label: 'Accent', group: 'Brand', hint: 'Primary actions, focus, highlights' },
  { key: 'accent-foreground', label: 'Accent foreground', group: 'Brand', hint: 'Text on accent' },
  { key: 'focus', label: 'Focus ring', group: 'Brand' },
  { key: 'link', label: 'Link', group: 'Brand' },
  { key: 'background', label: 'Background', group: 'Surfaces', hint: 'App canvas' },
  { key: 'foreground', label: 'Foreground', group: 'Surfaces', hint: 'Primary text' },
  { key: 'surface', label: 'Surface', group: 'Surfaces', hint: 'Cards, panels' },
  { key: 'surface-foreground', label: 'Surface foreground', group: 'Surfaces' },
  { key: 'overlay', label: 'Overlay', group: 'Surfaces', hint: 'Menus, popovers, modals' },
  { key: 'segment', label: 'Segment', group: 'Surfaces', hint: 'Selected tab / toggle' },
  { key: 'default', label: 'Default', group: 'Neutrals', hint: 'Neutral button & chip fill' },
  { key: 'default-foreground', label: 'Default foreground', group: 'Neutrals' },
  { key: 'muted', label: 'Muted text', group: 'Neutrals' },
  { key: 'border', label: 'Border', group: 'Lines' },
  { key: 'separator', label: 'Separator', group: 'Lines' },
  { key: 'field-background', label: 'Field background', group: 'Forms' },
  { key: 'field-foreground', label: 'Field foreground', group: 'Forms' },
  { key: 'field-placeholder', label: 'Field placeholder', group: 'Forms' },
  { key: 'success', label: 'Success', group: 'Status', hint: 'Online, paid, healthy' },
  { key: 'success-foreground', label: 'Success foreground', group: 'Status' },
  { key: 'warning', label: 'Warning', group: 'Status', hint: 'Reserved, low stock, updating' },
  { key: 'warning-foreground', label: 'Warning foreground', group: 'Status' },
  { key: 'danger', label: 'Danger', group: 'Status', hint: 'Offline, failed, destructive' },
  { key: 'danger-foreground', label: 'Danger foreground', group: 'Status' },
]
export const TOKEN_GROUPS = ['Brand', 'Surfaces', 'Neutrals', 'Lines', 'Forms', 'Status']

export type Overrides = Record<string, string>
export interface Appearance {
  mode: Mode
  preset: string
  light: Overrides
  dark: Overrides
  radius: number // rem
  fieldRadius: number // multiplier
  fontSans: string
  fontMono: string
  fontScale: number
  density: Density
  motion: MotionLevel
  borderWidth: number // px
  shadows: boolean
}

export const FONTS_SANS = ['Inter', 'DM Sans', 'IBM Plex Sans', 'Manrope', 'Space Grotesk']
export const FONTS_MONO = ['JetBrains Mono', 'IBM Plex Mono', 'ui-monospace']

export interface Preset { id: string; name: string; note: string; light: Overrides; dark: Overrides; radius?: number }
export const PRESETS: Preset[] = [
  { id: 'heroui', name: 'HeroUI Default', note: 'Library defaults, blue accent', light: {}, dark: {} },
  {
    id: 'graphite', name: 'Graphite', note: 'Neutral, near-black accent', radius: 0.375,
    light: { accent: '#18181b', 'accent-foreground': '#fafafa', focus: '#3f3f46', background: '#f5f5f4', surface: '#ffffff' },
    dark: { accent: '#e4e4e7', 'accent-foreground': '#18181b', focus: '#a1a1aa', background: '#0c0c0d', surface: '#17171a' },
  },
  {
    id: 'ops-teal', name: 'Ops Teal', note: 'Calm operations console', radius: 0.5,
    light: { accent: '#0f766e', 'accent-foreground': '#ffffff', focus: '#0f766e', background: '#f4f7f7', link: '#0f766e' },
    dark: { accent: '#2dd4bf', 'accent-foreground': '#042f2e', focus: '#2dd4bf', background: '#0b1112', surface: '#121b1c', link: '#5eead4' },
  },
  {
    id: 'indigo', name: 'Indigo Desk', note: 'Cool, product-style', radius: 0.625,
    light: { accent: '#4f46e5', 'accent-foreground': '#ffffff', focus: '#4f46e5', background: '#f6f6fb' },
    dark: { accent: '#818cf8', 'accent-foreground': '#1e1b4b', focus: '#818cf8', background: '#0d0d16', surface: '#16162a' },
  },
  {
    id: 'ember', name: 'Ember', note: 'Warm accent, paper background', radius: 0.375,
    light: { accent: '#c2410c', 'accent-foreground': '#ffffff', focus: '#c2410c', background: '#f7f4ef', surface: '#fffdf9', border: '#e8e1d6', separator: '#e8e1d6' },
    dark: { accent: '#fb923c', 'accent-foreground': '#431407', focus: '#fb923c', background: '#120e0b', surface: '#1c1612', border: '#2e251d', separator: '#2e251d' },
  },
]

export const DEFAULT_APPEARANCE: Appearance = {
  mode: 'light', preset: 'heroui', light: {}, dark: {}, radius: 0.5, fieldRadius: 1.5,
  fontSans: 'Inter', fontMono: 'JetBrains Mono', fontScale: 1, density: 'standard', motion: 'full', borderWidth: 1, shadows: true,
}

export function resolvedDark(mode: Mode) {
  return mode === 'dark' || (mode === 'system' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches)
}

const DENS: Record<Density, number> = { compact: 0.8, standard: 1, comfortable: 1.2 }
const MOT: Record<MotionLevel, number> = { full: 1, subtle: 0.5, off: 0 }

const block = (o: Overrides) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `--${k}:${v};`).join('')

export function applyAppearance(a: Appearance) {
  const root = document.documentElement
  const dark = resolvedDark(a.mode)
  root.classList.toggle('dark', dark)
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  const mono = a.fontMono === 'ui-monospace' ? 'ui-monospace' : `"${a.fontMono}"`
  const css =
    `:root{--radius:${a.radius}rem;--field-radius:calc(var(--radius) * ${a.fieldRadius});--border-width:${a.borderWidth}px;` +
    `--app-font-sans:"${a.fontSans}";--app-font-mono:${mono};--app-font-scale:${a.fontScale};--app-density:${DENS[a.density]};--app-motion:${MOT[a.motion]};` +
    `${a.shadows ? '' : '--surface-shadow:none;--field-shadow:none;--overlay-shadow:0 4px 16px 0 rgba(0,0,0,.12);'}}` +
    `:root:not(.dark):not([data-theme="dark"]){${block(a.light)}}` +
    `.dark,[data-theme="dark"]{${block(a.dark)}}` +
    (a.motion === 'off' ? `*,*::before,*::after{transition-duration:0ms!important;animation-duration:0ms!important}` : '')
  let el = document.getElementById('arena-theme') as HTMLStyleElement | null
  if (!el) { el = document.createElement('style'); el.id = 'arena-theme'; document.head.appendChild(el) }
  el.textContent = css
}

/** Read the live value of a token as #rrggbb for a given mode (handles oklch via canvas). Temporarily switches the root class, synchronously, so nothing paints. */
export function readTokenHex(key: string, mode: 'light' | 'dark'): string {
  const root = document.documentElement
  const prevCls = root.className, prevTheme = root.getAttribute('data-theme')
  try {
    root.classList.toggle('dark', mode === 'dark'); root.setAttribute('data-theme', mode)
    const probe = document.createElement('div')
    probe.style.cssText = `position:fixed;left:-9999px;color:var(--${key})`
    document.body.appendChild(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    const cv = document.createElement('canvas'); cv.width = cv.height = 1
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')
  } catch { return '#000000' }
  finally { root.className = prevCls; if (prevTheme) root.setAttribute('data-theme', prevTheme) }
}

/** WCAG contrast ratio between two hex colours. */
export function contrast(a: string, b: string) {
  const lum = (h: string) => {
    const n = parseInt(h.slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const s = v / 255; return s <= .03928 ? s / 12.92 : Math.pow((s + .055) / 1.055, 2.4) }).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0)
  }
  const [x, y] = [lum(a), lum(b)]
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05)
}
