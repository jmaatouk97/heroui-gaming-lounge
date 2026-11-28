import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Appearance, DEFAULT_APPEARANCE, Mode, PRESETS, applyAppearance } from '@/lib/theme'

export interface SavedTheme { id: string; name: string; appearance: Appearance }

interface UiState {
  appearance: Appearance
  saved: SavedTheme[]
  studioOpen: boolean
  setStudioOpen: (v: boolean) => void
  setMode: (m: Mode) => void
  patch: (p: Partial<Appearance>) => void
  setToken: (mode: 'light' | 'dark', key: string, value: string) => void
  resetToken: (mode: 'light' | 'dark', key: string) => void
  resetMode: (mode: 'light' | 'dark') => void
  applyPreset: (id: string) => void
  resetAll: () => void
  saveTheme: (name: string) => void
  loadTheme: (id: string) => void
  renameTheme: (id: string, name: string) => void
  duplicateTheme: (id: string) => void
  deleteTheme: (id: string) => void
  importTheme: (json: string) => { ok: boolean; error?: string }
  exportTheme: () => string
}

const commit = (a: Appearance) => { applyAppearance(a); return a }
const uid = () => Math.random().toString(36).slice(2, 9)

export const useUi = create<UiState>()(persist((set, get) => ({
  appearance: DEFAULT_APPEARANCE, saved: [], studioOpen: false,
  setStudioOpen: (v) => set({ studioOpen: v }),
  setMode: (mode) => set(s => ({ appearance: commit({ ...s.appearance, mode }) })),
  patch: (p) => set(s => ({ appearance: commit({ ...s.appearance, ...p, preset: 'custom' }) })),
  setToken: (mode, key, value) => set(s => ({ appearance: commit({ ...s.appearance, preset: 'custom', [mode]: { ...s.appearance[mode], [key]: value } }) })),
  resetToken: (mode, key) => set(s => { const o = { ...s.appearance[mode] }; delete o[key]; return { appearance: commit({ ...s.appearance, [mode]: o }) } }),
  resetMode: (mode) => set(s => ({ appearance: commit({ ...s.appearance, [mode]: {} }) })),
  applyPreset: (id) => set(s => {
    const p = PRESETS.find(x => x.id === id); if (!p) return s
    return { appearance: commit({ ...s.appearance, preset: id, light: { ...p.light }, dark: { ...p.dark }, radius: p.radius ?? DEFAULT_APPEARANCE.radius }) }
  }),
  resetAll: () => set(s => ({ appearance: commit({ ...DEFAULT_APPEARANCE, mode: s.appearance.mode }) })),
  saveTheme: (name) => set(s => ({ saved: [...s.saved, { id: uid(), name: name.trim() || `Custom ${s.saved.length + 1}`, appearance: { ...s.appearance, light: { ...s.appearance.light }, dark: { ...s.appearance.dark } } }] })),
  loadTheme: (id) => set(s => { const t = s.saved.find(x => x.id === id); return t ? { appearance: commit({ ...t.appearance, mode: s.appearance.mode, preset: 'custom' }) } : s }),
  renameTheme: (id, name) => set(s => ({ saved: s.saved.map(t => t.id === id ? { ...t, name } : t) })),
  duplicateTheme: (id) => set(s => { const t = s.saved.find(x => x.id === id); return t ? { saved: [...s.saved, { ...t, id: uid(), name: `${t.name} (copy)` }] } : s }),
  deleteTheme: (id) => set(s => ({ saved: s.saved.filter(t => t.id !== id) })),
  exportTheme: () => JSON.stringify({ app: 'arena-gaming-lounge', kind: 'appearance', version: 1, appearance: get().appearance }, null, 2),
  importTheme: (json) => {
    try {
      const o = JSON.parse(json); const a = o.appearance ?? o
      if (typeof a !== 'object' || !a || (!('light' in a) && !('dark' in a))) return { ok: false, error: 'No appearance data found in this JSON.' }
      set(s => ({ appearance: commit({ ...DEFAULT_APPEARANCE, ...a, mode: s.appearance.mode, preset: 'custom' }) }))
      return { ok: true }
    } catch { return { ok: false, error: 'That is not valid JSON.' } }
  },
}), { name: 'arena-ui', version: 1, partialize: (s) => ({ appearance: s.appearance, saved: s.saved }), onRehydrateStorage: () => (s) => { if (s) applyAppearance(s.appearance) } }))

// keep "system" mode live
if (typeof matchMedia !== 'undefined') matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { const a = useUi.getState().appearance; if (a.mode === 'system') applyAppearance(a) })
