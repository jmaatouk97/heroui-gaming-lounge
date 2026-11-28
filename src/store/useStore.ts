import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Activity, CartLine, Game, JobMode, JobTarget, LoungeEvent, Member, PayMethod, Product, RobocopyProfile, Station, StationStatus, Tier, Transaction, UpdateJob } from './types'
import { EVENTS, GAMES, PRODUCTS, PROFILES, SEED_ACTIVITY, olderVersion, seedMembers, seedStations, seedTransactions } from './seed'
import { gameFolder } from '@/lib/robocopy'

export interface Settings {
  loungeName: string; currency: string; taxPct: number; autoLockMin: number; lowStockAlerts: boolean; sound: boolean
  kestrelUrl: string; kestrelPort: number; maxConcurrent: number; linkMBps: number; skipBusyDefault: boolean
  rates: Record<string, number>
}
const DEFAULT_SETTINGS: Settings = {
  loungeName: 'Arena Gaming Lounge', currency: '$', taxPct: 11, autoLockMin: 5, lowStockAlerts: true, sound: false,
  kestrelUrl: 'http://ARENA-SRV', kestrelPort: 5080, maxConcurrent: 24, linkMBps: 1000, skipBusyDefault: false,
  rates: { Standard: 3, Pro: 4.5, VIP: 7, Stream: 9 },
}

export interface PushOptions {
  gameIds: string[]; stationIds: string[]; profileId: string; mode: JobMode; batchSize: number; delaySec: number; skipBusy: boolean; origin: string
}

const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`
const fmtT = (t = Date.now()) => new Date(t).toLocaleTimeString('en-GB')

interface State {
  games: Game[]; stations: Station[]; members: Member[]; products: Product[]; transactions: Transaction[]
  events: LoungeEvent[]; profiles: RobocopyProfile[]; jobs: UpdateJob[]; activity: Activity[]; settings: Settings
  // ui (not persisted)
  drawerId: string | null; commandOpen: boolean; pushDialog: { stationIds: string[]; gameId?: string } | null; gamesTab: string
  // actions
  log: (kind: Activity['kind'], text: string) => void
  setStationStatus: (id: string, s: StationStatus) => void
  startSession: (id: string, member?: string) => void
  endSession: (id: string) => number
  reserve: (id: string, who: string, at: string) => void
  cancelReservation: (id: string) => void
  powerAction: (id: string, a: 'wake' | 'restart' | 'shutdown' | 'lock') => void
  checkout: (cart: CartLine[], method: PayMethod, stationId?: string, memberId?: string) => Transaction
  restock: (productId: string, qty: number) => void
  upsertProduct: (p: Product) => void
  removeProduct: (id: string) => void
  addMember: (m: { name: string; handle: string; phone: string }) => Member
  updateMember: (id: string, patch: Partial<Member>) => void
  topUp: (id: string, amount: number, method: PayMethod) => void
  addEvent: (e: Omit<LoungeEvent, 'id' | 'registered' | 'status'>) => void
  registerForEvent: (eventId: string, memberId: string) => void
  setEventStatus: (id: string, status: LoungeEvent['status']) => void
  releaseGameVersion: (gameId: string) => void
  saveProfile: (p: RobocopyProfile) => void
  duplicateProfile: (id: string) => RobocopyProfile
  deleteProfile: (id: string) => void
  pushUpdate: (o: PushOptions) => UpdateJob[]
  cancelJob: (id: string) => void
  retryFailed: (id: string) => void
  clearFinishedJobs: () => void
  updateSettings: (s: Partial<Settings>) => void
  resetData: () => void
  tick: (n: number) => void
}

const initialData = () => {
  const members = seedMembers()
  return { games: GAMES, stations: seedStations(members), members, products: PRODUCTS, transactions: seedTransactions(members), events: EVENTS, profiles: PROFILES, jobs: [] as UpdateJob[], activity: SEED_ACTIVITY, settings: DEFAULT_SETTINGS }
}

const deltaMB = (g: Game) => Math.max(250, g.sizeGb * 1024 * 0.12)

export const useStore = create<State>()(persist((set, get) => ({
  ...initialData(),
  drawerId: null, commandOpen: false, pushDialog: null, gamesTab: 'games',

  log: (kind, text) => set(s => ({ activity: [{ id: uid('a'), at: Date.now(), kind, text }, ...s.activity].slice(0, 60) })),
  setStationStatus: (id, status) => set(s => ({ stations: s.stations.map(x => x.id === id ? { ...x, status, ...(status !== 'in-session' ? { member: undefined, sessionStartedAt: undefined } : {}), ...(status !== 'reserved' ? { reservedFor: undefined, reservedAt: undefined } : {}) } : x) })),
  startSession: (id, member) => {
    set(s => ({ stations: s.stations.map(x => x.id === id ? { ...x, status: 'in-session', member: member || 'Walk-in', sessionStartedAt: Date.now(), reservedFor: undefined, reservedAt: undefined, cpu: 18, gpu: 30, temp: 52 } : x) }))
    get().log('session', `Session started · ${id}${member ? ` · ${member}` : ''}`)
  },
  endSession: (id) => {
    const st = get().stations.find(x => x.id === id)
    if (!st?.sessionStartedAt) return 0
    const hrs = (Date.now() - st.sessionStartedAt) / 3600e3
    const amount = Math.max(st.rate * 0.25, Math.round(st.rate * hrs * 4) / 4 * 1) // quarter-hour min, rounded
    const total = Math.round(amount * 100) / 100
    const mem = get().members.find(m => m.handle === st.member)
    const tx: Transaction = { id: uid('T-'), at: Date.now(), type: 'session', amount: total, method: mem ? 'wallet' : 'cash', ref: `Session ${st.id}`, memberId: mem?.id, stationId: id }
    set(s => ({
      transactions: [tx, ...s.transactions],
      stations: s.stations.map(x => x.id === id ? { ...x, status: 'available', member: undefined, sessionStartedAt: undefined, cpu: 3, gpu: 0, temp: 36 } : x),
      members: s.members.map(m => m.id === mem?.id ? { ...m, balance: Math.max(0, +(m.balance - total).toFixed(2)), hours: +(m.hours + hrs).toFixed(1), lastVisit: Date.now() } : m),
    }))
    get().log('session', `Session ended · ${id} · ${s_cur(get().settings, total)}`)
    return total
  },
  reserve: (id, who, at) => { set(s => ({ stations: s.stations.map(x => x.id === id ? { ...x, status: 'reserved', reservedFor: who, reservedAt: at } : x) })); get().log('session', `Reserved ${id} for ${who} at ${at}`) },
  cancelReservation: (id) => get().setStationStatus(id, 'available'),
  powerAction: (id, a) => {
    const set1 = get().setStationStatus
    if (a === 'shutdown') { set1(id, 'offline'); set({ stations: get().stations.map(x => x.id === id ? { ...x, cpu: 0, gpu: 0, temp: 0 } : x) }) }
    if (a === 'wake') { set1(id, 'available'); set({ stations: get().stations.map(x => x.id === id ? { ...x, cpu: 4, temp: 34, lastSeen: Date.now() } : x) }) }
    get().log('system', `${a === 'wake' ? 'Wake-on-LAN sent to' : a === 'restart' ? 'Restart sent to' : a === 'lock' ? 'Locked' : 'Shutdown sent to'} ${id} (simulated)`)
  },
  checkout: (cart, method, stationId, memberId) => {
    const { products, settings } = get()
    const sub = cart.reduce((t, l) => t + (products.find(p => p.id === l.productId)?.price || 0) * l.qty, 0)
    const total = Math.round(sub * (1 + settings.taxPct / 100) * 100) / 100
    const hasTime = cart.some(l => products.find(p => p.id === l.productId)?.category === 'Time packs')
    const tx: Transaction = { id: uid('T-'), at: Date.now(), type: 'cafe', amount: total, method, ref: stationId ? `Café · ${stationId}` : 'Café · counter', memberId, stationId }
    set(s => ({
      transactions: [tx, ...s.transactions],
      products: s.products.map(p => { const l = cart.find(c => c.productId === p.id); return l && p.category !== 'Time packs' ? { ...p, stock: Math.max(0, p.stock - l.qty) } : p }),
      members: s.members.map(m => m.id === memberId && method === 'wallet' ? { ...m, balance: Math.max(0, +(m.balance - total).toFixed(2)) } : m),
    }))
    get().log('sale', `${hasTime ? 'Time pack' : 'Café'} sale ${settings.currency}${total.toFixed(2)}${stationId ? ` · ${stationId}` : ''}`)
    return tx
  },
  restock: (productId, qty) => { set(s => ({ products: s.products.map(p => p.id === productId ? { ...p, stock: p.stock + qty } : p) })); get().log('system', `Restocked ${get().products.find(p => p.id === productId)?.name} +${qty}`) },
  upsertProduct: (p) => set(s => ({ products: s.products.some(x => x.id === p.id) ? s.products.map(x => x.id === p.id ? p : x) : [...s.products, p] })),
  removeProduct: (id) => set(s => ({ products: s.products.filter(p => p.id !== id) })),
  addMember: (m) => {
    const nm: Member = { id: `M-${1001 + get().members.length}`, ...m, tier: 'Bronze', balance: 0, hours: 0, joined: Date.now(), lastVisit: Date.now(), favorite: 'cs2', status: 'active' }
    set(s => ({ members: [nm, ...s.members] })); get().log('member', `New member: ${nm.name} (Bronze)`); return nm
  },
  updateMember: (id, patch) => set(s => ({ members: s.members.map(m => m.id === id ? { ...m, ...patch } : m) })),
  topUp: (id, amount, method) => {
    const tx: Transaction = { id: uid('T-'), at: Date.now(), type: 'topup', amount, method, ref: 'Wallet top-up', memberId: id }
    set(s => ({ transactions: [tx, ...s.transactions], members: s.members.map(m => m.id === id ? { ...m, balance: +(m.balance + amount).toFixed(2) } : m) }))
    get().log('member', `Top-up ${s_cur(get().settings, amount)} · ${get().members.find(m => m.id === id)?.name}`)
  },
  addEvent: (e) => { set(s => ({ events: [{ ...e, id: uid('E'), registered: [], status: 'upcoming' }, ...s.events] })); get().log('event', `Event created: ${e.name}`) },
  registerForEvent: (eventId, memberId) => {
    const ev = get().events.find(e => e.id === eventId)
    if (!ev || ev.registered.includes(memberId) || ev.registered.length >= ev.slots) return
    const tx: Transaction = { id: uid('T-'), at: Date.now(), type: 'event', amount: ev.fee, method: 'cash', ref: `Entry · ${ev.name}`, memberId }
    set(s => ({ events: s.events.map(e => e.id === eventId ? { ...e, registered: [...e.registered, memberId] } : e), transactions: ev.fee ? [tx, ...s.transactions] : s.transactions }))
  },
  setEventStatus: (id, status) => { set(s => ({ events: s.events.map(e => e.id === id ? { ...e, status } : e) })); get().log('event', `${get().events.find(e => e.id === id)?.name} → ${status}`) },
  releaseGameVersion: (gameId) => {
    const g = get().games.find(x => x.id === gameId); if (!g) return
    const m = g.version.match(/^(.*?)(\d+)([a-z]?)$/i)
    const next = m ? m[1] + (Number(m[2]) + 1) + m[3] : g.version + '.1'
    set(s => ({ games: s.games.map(x => x.id === gameId ? { ...x, version: next, updatedAt: Date.now() } : x) }))
    get().log('update', `New build detected: ${g.title} ${next} (simulated publisher release)`)
  },
  saveProfile: (p) => set(s => ({ profiles: s.profiles.some(x => x.id === p.id) ? s.profiles.map(x => x.id === p.id ? p : x) : [...s.profiles, p] })),
  duplicateProfile: (id) => {
    const src = get().profiles.find(p => p.id === id)!
    const cp = { ...src, id: uid('rp-'), name: `${src.name} (copy)` }
    set(s => ({ profiles: [...s.profiles, cp] })); return cp
  },
  deleteProfile: (id) => set(s => ({ profiles: s.profiles.length > 1 ? s.profiles.filter(p => p.id !== id) : s.profiles })),

  pushUpdate: (o) => {
    const { stations, games, settings } = get()
    const jobs: UpdateJob[] = []
    for (const gameId of o.gameIds) {
      const g = games.find(x => x.id === gameId); if (!g) continue
      const targets: JobTarget[] = o.stationIds.map(sid => {
        const st = stations.find(x => x.id === sid)
        if (!st) return { stationId: sid, state: 'skipped' as const, progress: 0, speed: 0 }
        if (st.status === 'offline') return { stationId: sid, state: 'failed' as const, progress: 0, speed: 0, exitCode: 16, finishedAt: Date.now() }
        if (o.skipBusy && st.status === 'in-session') return { stationId: sid, state: 'skipped' as const, progress: 0, speed: 0 }
        return { stationId: sid, state: 'queued' as const, progress: 0, speed: 0 }
      })
      const job: UpdateJob = {
        id: uid('J'), gameId, profileId: o.profileId, mode: o.mode, batchSize: o.mode === 'single' ? 1 : o.batchSize, delaySec: o.delaySec, createdAt: Date.now(), status: 'running', targets, origin: o.origin,
        log: [`[${fmtT()}] POST ${settings.kestrelUrl}:${settings.kestrelPort}/api/updates/push  (simulated)`, `[${fmtT()}] ${g.title} → ${g.version} · ${targets.length} target(s) · mode=${o.mode}${o.mode === 'batch' ? ` x${o.batchSize}/${o.delaySec}s` : ''}`],
      }
      targets.forEach(t => { if (t.state === 'failed') job.log.push(`[${fmtT()}] ${t.stationId}: unreachable (agent offline) exit 16`) })
      jobs.push(job)
    }
    set(s => ({ jobs: [...jobs, ...s.jobs].slice(0, 25) }))
    jobs.forEach(j => get().log('update', `Push ${get().games.find(g => g.id === j.gameId)?.title} to ${j.targets.length} PC(s) · ${j.origin}`))
    return jobs
  },
  cancelJob: (id) => set(s => ({ jobs: s.jobs.map(j => j.id !== id ? j : { ...j, status: 'cancelled', targets: j.targets.map(t => t.state === 'queued' || t.state === 'copying' ? { ...t, state: 'skipped' as const, speed: 0 } : t), log: [...j.log, `[${fmtT()}] cancelled by operator`] }) })),
  retryFailed: (id) => set(s => ({ jobs: s.jobs.map(j => j.id !== id ? j : { ...j, status: 'running', targets: j.targets.map(t => t.state === 'failed' ? { ...t, state: 'queued' as const, progress: 0, exitCode: undefined, finishedAt: undefined } : t), log: [...j.log, `[${fmtT()}] retrying failed targets`] }) })),
  clearFinishedJobs: () => set(s => ({ jobs: s.jobs.filter(j => j.status === 'running') })),
  updateSettings: (p) => set(s => ({ settings: { ...s.settings, ...p } })),
  resetData: () => set({ ...initialData() }),

  tick: (n) => {
    const { stations, jobs, games, settings } = get()
    let changedStations = stations
    // telemetry drift
    if (n % 3 === 0) changedStations = stations.map(s => s.status === 'in-session' ? { ...s, cpu: clamp(s.cpu + r(-6, 6), 18, 95), gpu: clamp(s.gpu + r(-8, 8), 30, 99), temp: clamp(s.temp + r(-2, 2), 54, 84) } : s.status === 'offline' ? s : { ...s, cpu: clamp(s.cpu + r(-2, 2), 1, 10), temp: clamp(s.temp + r(-1, 1), 31, 42) })
    // update engine
    let jobsChanged = false
    const finishedStations: { sid: string; gameId: string; version: string }[] = []
    const active = jobs.filter(j => j.status === 'running')
    const concurrentNow = active.reduce((t, j) => t + j.targets.filter(x => x.state === 'copying').length, 0)
    const perPc = Math.min(120, settings.linkMBps / Math.max(1, concurrentNow))
    const nextJobs = jobs.map(j => {
      if (j.status !== 'running') return j
      const g = games.find(x => x.id === j.gameId)!
      const d = deltaMB(g)
      let log = j.log
      let targets = j.targets.map(t => {
        if (t.state !== 'copying') return t
        const speed = Math.max(8, perPc * (0.85 + Math.random() * 0.3))
        const progress = Math.min(100, t.progress + (speed / d) * 100)
        if (progress >= 100) {
          const fail = Math.random() < 0.04
          log = [...log, `[${fmtT()}] ${t.stationId}: robocopy exit ${fail ? 8 : 1} — ${fail ? 'some files could not be copied' : 'files copied'}`]
          if (!fail) finishedStations.push({ sid: t.stationId, gameId: j.gameId, version: g.version })
          return { ...t, progress: fail ? 62 : 100, speed: 0, state: fail ? 'failed' as const : 'done' as const, exitCode: fail ? 8 : 1, finishedAt: Date.now() }
        }
        return { ...t, progress, speed }
      })
      // start more targets according to mode
      const copying = targets.filter(t => t.state === 'copying').length
      const queued = targets.filter(t => t.state === 'queued')
      const limit = j.mode === 'all' ? settings.maxConcurrent : j.batchSize
      const lastFinish = Math.max(0, ...targets.map(t => t.finishedAt || 0))
      const gapOk = j.mode === 'all' || copying > 0 || !lastFinish || Date.now() - lastFinish >= j.delaySec * 1000 || !targets.some(t => t.finishedAt)
      if (queued.length && copying < limit && gapOk) {
        const room = limit - copying; let started = 0
        targets = targets.map(t => {
          if (t.state === 'queued' && started < room) { started++; log = [...log, `[${fmtT()}] ${t.stationId}: running push-update.bat (${gameFolder(g)})`]; return { ...t, state: 'copying' as const, progress: 1, speed: 40, startedAt: Date.now() } }
          return t
        })
      }
      const open = targets.some(t => t.state === 'queued' || t.state === 'copying')
      let status: UpdateJob["status"] = j.status
      if (!open) { status = targets.some(t => t.state === 'failed') ? 'partial' : 'done'; log = [...log, `[${fmtT()}] job ${status === 'done' ? 'completed' : 'finished with failures'}`] }
      if (targets !== j.targets || status !== j.status) jobsChanged = true
      return { ...j, targets, status, log: log.slice(-200) }
    })
    if (changedStations !== stations || finishedStations.length || jobsChanged) {
      set(s => ({
        jobs: jobsChanged ? nextJobs : s.jobs,
        stations: (changedStations === stations ? s.stations : changedStations).map(st => {
          const f = finishedStations.filter(x => x.sid === st.id); if (!f.length) return st
          const gm = { ...st.games }; f.forEach(x => { gm[x.gameId] = x.version }); return { ...st, games: gm }
        }),
      }))
      nextJobs.forEach((j, i) => { if (jobs[i].status === 'running' && j.status !== 'running') get().log('update', `${games.find(g => g.id === j.gameId)?.title}: ${j.status === 'done' ? 'update complete' : 'finished with failures'} (${j.targets.filter(t => t.state === 'done').length}/${j.targets.length} PCs)`) })
    }
  },
}), {
  name: 'arena-data-v1', version: 1,
  partialize: (s) => ({ games: s.games, stations: s.stations, members: s.members, products: s.products, transactions: s.transactions, events: s.events, profiles: s.profiles, jobs: s.jobs, activity: s.activity, settings: s.settings }),
}))

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(v)))
const r = (a: number, b: number) => a + Math.random() * (b - a)
const s_cur = (s: Settings, v: number) => `${s.currency}${v.toFixed(2)}`

// ---------- selectors / helpers ----------
export const isOutdated = (st: Station, g: Game) => st.status !== 'offline' && st.games[g.id] !== null && st.games[g.id] !== g.version
export const isMissing = (st: Station, g: Game) => st.games[g.id] === null
export const activeJobFor = (jobs: UpdateJob[], stationId: string) => {
  for (const j of jobs) if (j.status === 'running') { const t = j.targets.find(x => x.stationId === stationId && (x.state === 'copying' || x.state === 'queued')); if (t) return { job: j, target: t } }
  return null
}
export const cur = (n: number, c = '$') => `${c}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const sessionMinutes = (st: Station) => st.sessionStartedAt ? Math.max(0, Math.floor((Date.now() - st.sessionStartedAt) / 60e3)) : 0
export const hm = (min: number) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`
export { olderVersion }
export type { Tier }
