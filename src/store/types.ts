export type StationStatus = 'available' | 'in-session' | 'reserved' | 'offline' | 'maintenance'
export type Zone = 'Standard' | 'Pro' | 'VIP' | 'Stream'

export interface Game {
  id: string; title: string; genre: string; publisher: string; launcher: string
  sizeGb: number; version: string; hue: number; hue2: number; updatedAt: number; players: number
}

export interface Station {
  id: string; name: string; zone: Zone; x: number; y: number; status: StationStatus
  ip: string; rate: number
  spec: { cpu: string; gpu: string; ram: string; monitor: string }
  member?: string; sessionStartedAt?: number; reservedFor?: string; reservedAt?: string
  cpu: number; gpu: number; temp: number
  /** installed version per game id, null = not installed */
  games: Record<string, string | null>
  lastSeen: number
}

export interface Product { id: string; name: string; category: 'Drinks' | 'Snacks' | 'Meals' | 'Time packs'; price: number; cost: number; stock: number; reorder: number; unit: string }
export interface CartLine { productId: string; qty: number }

export type TxType = 'session' | 'cafe' | 'topup' | 'event' | 'refund'
export type PayMethod = 'cash' | 'card' | 'wallet'
export interface Transaction { id: string; at: number; type: TxType; amount: number; method: PayMethod; ref: string; memberId?: string; stationId?: string }

export type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Elite'
export interface Member { id: string; name: string; handle: string; tier: Tier; balance: number; hours: number; joined: number; lastVisit: number; phone: string; favorite: string; status: 'active' | 'suspended' }

export interface LoungeEvent { id: string; name: string; gameId: string; startsAt: number; fee: number; prize: number; slots: number; registered: string[]; status: 'upcoming' | 'live' | 'completed'; format: string }

export interface Activity { id: string; at: number; kind: 'session' | 'sale' | 'update' | 'alert' | 'member' | 'event' | 'system'; text: string }

/* ---- update delivery (robocopy + Kestrel) ---- */
export interface RobocopyProfile {
  id: string; name: string
  source: string          // UNC share on the file server
  destRoot: string        // local path on each client PC
  filePattern: string
  mir: boolean; z: boolean; mt: number; retries: number; wait: number
  np: boolean; nfl: boolean; ndl: boolean; xd: string; xf: string
  log: string; extra: string
  batchFile: string       // .bat executed on each client by the agent
}
export type JobMode = 'all' | 'batch' | 'single'
export type TargetState = 'queued' | 'copying' | 'done' | 'failed' | 'skipped'
export interface JobTarget { stationId: string; state: TargetState; progress: number; speed: number; exitCode?: number; startedAt?: number; finishedAt?: number }
export interface UpdateJob {
  id: string; gameId: string; profileId: string; mode: JobMode; batchSize: number; delaySec: number
  createdAt: number; status: 'running' | 'done' | 'partial' | 'cancelled'; targets: JobTarget[]; origin: string; log: string[]
}
