import type { Activity, Game, LoungeEvent, Member, Product, RobocopyProfile, Station, Tier, Transaction, Zone } from './types'

// Deterministic PRNG so the demo data is stable between reloads
let s = 20260517
export const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
const int = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1))

const NOW = Date.now()
const H = 3600e3, D = 24 * H

export const GAMES: Game[] = [
  { id: 'cs2', title: 'Counter-Strike 2', genre: 'Tactical FPS', publisher: 'Valve', launcher: 'Steam', sizeGb: 36, version: '1.40.2.1', hue: 28, hue2: 48, updatedAt: NOW - 2 * D, players: 18 },
  { id: 'dota2', title: 'Dota 2', genre: 'MOBA', publisher: 'Valve', launcher: 'Steam', sizeGb: 38, version: '7.37d', hue: 4, hue2: 335, updatedAt: NOW - 5 * D, players: 14 },
  { id: 'valorant', title: 'VALORANT', genre: 'Tactical FPS', publisher: 'Riot Games', launcher: 'Riot Client', sizeGb: 27, version: '10.09.0', hue: 350, hue2: 12, updatedAt: NOW - 1 * D, players: 16 },
  { id: 'lol', title: 'League of Legends', genre: 'MOBA', publisher: 'Riot Games', launcher: 'Riot Client', sizeGb: 22, version: '15.21.1', hue: 215, hue2: 255, updatedAt: NOW - 3 * D, players: 15 },
  { id: 'pubg', title: 'PUBG: Battlegrounds', genre: 'Battle royale', publisher: 'KRAFTON', launcher: 'Steam', sizeGb: 41, version: '36.2', hue: 42, hue2: 25, updatedAt: NOW - 6 * D, players: 9 },
  { id: 'apex', title: 'Apex Legends', genre: 'Battle royale', publisher: 'Electronic Arts', launcher: 'Steam', sizeGb: 76, version: '29.0.1', hue: 8, hue2: 35, updatedAt: NOW - 4 * D, players: 8 },
  { id: 'fortnite', title: 'Fortnite', genre: 'Battle royale', publisher: 'Epic Games', launcher: 'Epic Games', sizeGb: 98, version: '37.10', hue: 268, hue2: 215, updatedAt: NOW - 2 * D, players: 12 },
  { id: 'rl', title: 'Rocket League', genre: 'Sports', publisher: 'Psyonix', launcher: 'Epic Games', sizeGb: 20, version: '2.58', hue: 200, hue2: 20, updatedAt: NOW - 9 * D, players: 6 },
  { id: 'ow2', title: 'Overwatch 2', genre: 'Hero shooter', publisher: 'Blizzard', launcher: 'Battle.net', sizeGb: 56, version: '2.17.1', hue: 32, hue2: 205, updatedAt: NOW - 7 * D, players: 7 },
  { id: 'warzone', title: 'Call of Duty: Warzone', genre: 'Battle royale', publisher: 'Activision', launcher: 'Battle.net', sizeGb: 124, version: '2.4.0', hue: 150, hue2: 120, updatedAt: NOW - 1 * D, players: 5 },
  { id: 'r6', title: 'Rainbow Six Siege X', genre: 'Tactical FPS', publisher: 'Ubisoft', launcher: 'Ubisoft Connect', sizeGb: 63, version: 'Y10S3.2', hue: 190, hue2: 160, updatedAt: NOW - 8 * D, players: 4 },
  { id: 'fc25', title: 'EA SPORTS FC 25', genre: 'Football', publisher: 'Electronic Arts', launcher: 'EA app', sizeGb: 58, version: '1.9.3', hue: 142, hue2: 175, updatedAt: NOW - 11 * D, players: 6 },
  { id: 'gta5', title: 'Grand Theft Auto V', genre: 'Open world', publisher: 'Rockstar', launcher: 'Rockstar', sizeGb: 105, version: '1.0.3411', hue: 160, hue2: 90, updatedAt: NOW - 30 * D, players: 3 },
  { id: 'mc', title: 'Minecraft', genre: 'Sandbox', publisher: 'Mojang', launcher: 'Microsoft', sizeGb: 2, version: '1.21.9', hue: 105, hue2: 140, updatedAt: NOW - 14 * D, players: 2 },
]

const LAYOUT: { zone: Zone; prefix: string; count: number; rate: number; cols: number; x0: number; y0: number; spec: Station['spec'] }[] = [
  { zone: 'Standard', prefix: 'A', count: 10, rate: 3, cols: 5, x0: 3, y0: 6, spec: { cpu: 'Core i5-12400F', gpu: 'RTX 3060 12GB', ram: '16 GB DDR4', monitor: '24" 144 Hz' } },
  { zone: 'Pro', prefix: 'B', count: 8, rate: 4.5, cols: 4, x0: 3, y0: 54, spec: { cpu: 'Ryzen 7 7700X', gpu: 'RTX 4070 Super', ram: '32 GB DDR5', monitor: '27" 240 Hz' } },
  { zone: 'VIP', prefix: 'V', count: 4, rate: 7, cols: 2, x0: 66, y0: 54, spec: { cpu: 'Core i9-14900K', gpu: 'RTX 4080 Super', ram: '64 GB DDR5', monitor: '32" 4K 240 Hz' } },
  { zone: 'Stream', prefix: 'S', count: 2, rate: 9, cols: 2, x0: 74, y0: 6, spec: { cpu: 'Ryzen 9 7950X', gpu: 'RTX 4090', ram: '64 GB DDR5', monitor: '34" UW 165 Hz' } },
]

const MEMBER_NAMES = ['Karim Haddad', 'Lea Fontaine', 'Omar Siddiqui', 'Nadia Petrov', 'Jonas Weber', 'Mira Costa', 'Elias Haidar', 'Sofia Marchetti', 'Rami Khoury', 'Tariq Aziz', 'Camille Roy', 'Yara Nasser', 'Luca Bianchi', 'Hadi Mansour', 'Dina Yousef', 'Felix Berg', 'Zeina Saad', 'Marco Silva', 'Layla Haddad', 'Anton Volkov', 'Nour Chahine', 'Ivan Petrenko', 'Maya Abboud', 'Sami Rizk', 'Chloe Martin', 'Bilal Qasem', 'Elena Rossi', 'Fadi Daher', 'Rita Karam', 'Joud Ibrahim']
const HANDLES = ['k4rim', 'leaF', 'OmarX', 'nadiaP', 'jwebr', 'miraC', 'EliasH', 'sofiaM', 'rami_k', 'tariqz', 'camR', 'yaraN', 'lucaB', 'hadiM', 'dinaY', 'fberg', 'zeinaS', 'marcoS', 'laylaH', 'antonV', 'nourC', 'ivanP', 'mayaA', 'samiR', 'chloeM', 'bilalQ', 'elenaR', 'fadiD', 'ritaK', 'joudI']

export function seedMembers(): Member[] {
  const tiers: Tier[] = ['Bronze', 'Silver', 'Gold', 'Elite']
  return MEMBER_NAMES.map((name, i) => {
    const hours = int(4, 320)
    const tier = hours > 220 ? 'Elite' : hours > 120 ? 'Gold' : hours > 50 ? 'Silver' : 'Bronze'
    void tiers
    return {
      id: `M-${1001 + i}`, name, handle: HANDLES[i], tier, balance: Math.round(rnd() * 8000) / 100, hours,
      joined: NOW - int(20, 700) * D, lastVisit: NOW - int(0, 12) * D - int(0, 20) * H,
      phone: `+961 ${pick(['3', '70', '71', '76', '81'])} ${int(100, 999)} ${int(100, 999)}`,
      favorite: pick(GAMES).id, status: i === 17 ? 'suspended' : 'active',
    }
  })
}

export function seedStations(members: Member[]): Station[] {
  const out: Station[] = []
  let n = 0
  for (const z of LAYOUT) {
    for (let i = 0; i < z.count; i++) {
      const col = i % z.cols, row = Math.floor(i / z.cols)
      const idx = n++
      // statuses: spread sensibly, one offline, one maintenance
      let status: Station['status'] = 'available'
      const r = rnd()
      if (r < 0.46) status = 'in-session'; else if (r < 0.56) status = 'reserved'
      if (idx === 6) status = 'offline'
      if (idx === 15) status = 'maintenance'
      const m = pick(members.filter(x => x.status === 'active'))
      const games: Record<string, string | null> = {}
      for (const g of GAMES) {
        const q = rnd()
        // most PCs current, some behind, some without the title (Stream PCs keep a light library)
        if (z.zone === 'Stream' && !['cs2', 'valorant', 'lol', 'fortnite', 'mc', 'gta5'].includes(g.id)) games[g.id] = null
        else if (q < 0.1) games[g.id] = null
        else if (q < 0.34) games[g.id] = olderVersion(g.version)
        else games[g.id] = g.version
      }
      out.push({
        id: `${z.prefix}${i + 1}`, name: `${z.zone === 'Stream' ? 'STREAM' : z.zone === 'VIP' ? 'VIP' : 'PC'}-${z.prefix}${String(i + 1).padStart(2, '0')}`,
        zone: z.zone, x: z.x0 + col * 11.6, y: z.y0 + row * 21,
        status, ip: `10.20.${z.zone === 'Standard' ? 1 : z.zone === 'Pro' ? 2 : z.zone === 'VIP' ? 3 : 4}.${10 + i}`, rate: z.rate, spec: z.spec,
        member: status === 'in-session' ? m.handle : undefined,
        sessionStartedAt: status === 'in-session' ? NOW - int(8, 190) * 60e3 : undefined,
        reservedFor: status === 'reserved' ? pick(members).name : undefined, reservedAt: status === 'reserved' ? `${int(18, 22)}:${pick(['00', '15', '30', '45'])}` : undefined,
        cpu: status === 'in-session' ? int(28, 82) : status === 'offline' ? 0 : int(2, 9), gpu: status === 'in-session' ? int(45, 97) : 0, temp: status === 'offline' ? 0 : status === 'in-session' ? int(58, 79) : int(33, 42),
        games, lastSeen: status === 'offline' ? NOW - 3 * H : NOW,
      })
    }
  }
  return out
}

function olderVersion(v: string) {
  const m = v.match(/^(.*?)(\d+)([a-z]?)$/i)
  if (!m) return v + '-prev'
  const n = Math.max(0, Number(m[2]) - 1)
  return m[1] + n + m[3]
}
export { olderVersion }

export const PRODUCTS: Product[] = [
  { id: 'p1', name: 'Espresso', category: 'Drinks', price: 2, cost: .45, stock: 80, reorder: 25, unit: 'cup' },
  { id: 'p2', name: 'Iced Latte', category: 'Drinks', price: 3.5, cost: .9, stock: 42, reorder: 20, unit: 'cup' },
  { id: 'p3', name: 'Red Bull 250 ml', category: 'Drinks', price: 3, cost: 1.6, stock: 64, reorder: 24, unit: 'can' },
  { id: 'p4', name: 'Monster Ultra', category: 'Drinks', price: 3, cost: 1.5, stock: 11, reorder: 18, unit: 'can' },
  { id: 'p5', name: 'Mineral Water 0.5 L', category: 'Drinks', price: 1, cost: .2, stock: 120, reorder: 40, unit: 'bottle' },
  { id: 'p6', name: 'Lemon Iced Tea', category: 'Drinks', price: 2.5, cost: .6, stock: 33, reorder: 20, unit: 'bottle' },
  { id: 'p7', name: 'Lays Classic', category: 'Snacks', price: 1.5, cost: .7, stock: 48, reorder: 20, unit: 'bag' },
  { id: 'p8', name: 'Pringles Original', category: 'Snacks', price: 3, cost: 1.4, stock: 9, reorder: 12, unit: 'tube' },
  { id: 'p9', name: 'Chocolate Bar', category: 'Snacks', price: 1.8, cost: .8, stock: 55, reorder: 20, unit: 'bar' },
  { id: 'p10', name: 'Popcorn Bucket', category: 'Snacks', price: 2.5, cost: .5, stock: 27, reorder: 10, unit: 'bucket' },
  { id: 'p11', name: 'Chicken Wrap', category: 'Meals', price: 5.5, cost: 2.3, stock: 18, reorder: 8, unit: 'wrap' },
  { id: 'p12', name: 'Cheese Pizza Slice', category: 'Meals', price: 3, cost: 1.1, stock: 24, reorder: 10, unit: 'slice' },
  { id: 'p13', name: 'Loaded Fries', category: 'Meals', price: 4.5, cost: 1.5, stock: 6, reorder: 10, unit: 'portion' },
  { id: 'p14', name: 'Club Sandwich', category: 'Meals', price: 6, cost: 2.6, stock: 14, reorder: 8, unit: 'sandwich' },
  { id: 'p15', name: '1 Hour pack (Standard)', category: 'Time packs', price: 3, cost: 0, stock: 999, reorder: 0, unit: 'pack' },
  { id: 'p16', name: '5 Hour pack (Standard)', category: 'Time packs', price: 13, cost: 0, stock: 999, reorder: 0, unit: 'pack' },
  { id: 'p17', name: '3 Hour pack (Pro)', category: 'Time packs', price: 12, cost: 0, stock: 999, reorder: 0, unit: 'pack' },
  { id: 'p18', name: 'Night pass 22:00-06:00', category: 'Time packs', price: 18, cost: 0, stock: 999, reorder: 0, unit: 'pass' },
]

export function seedTransactions(members: Member[]): Transaction[] {
  const out: Transaction[] = []
  let id = 5000
  for (let d = 13; d >= 0; d--) {
    const n = d === 0 ? int(10, 16) : int(22, 38)
    for (let i = 0; i < n; i++) {
      const at = NOW - d * D - int(0, 14) * H - int(0, 59) * 60e3
      if (d === 0 && at > NOW) continue
      const t = rnd(); const m = pick(members)
      const method = pick<Transaction['method']>(['cash', 'cash', 'card', 'wallet'])
      if (t < 0.5) { const amount = Math.round((rnd() * 14 + 2) * 2) / 2; out.push({ id: `T-${id++}`, at, type: 'session', amount, method, ref: `Session ${pick(['A', 'B', 'V'])}${int(1, 8)}`, memberId: m.id }) }
      else if (t < 0.82) { const amount = Math.round((rnd() * 11 + 1.5) * 10) / 10; out.push({ id: `T-${id++}`, at, type: 'cafe', amount, method, ref: pick(['Café order', 'Drinks', 'Snacks & drink', 'Meal combo']), memberId: m.id }) }
      else if (t < 0.96) { const amount = pick([10, 20, 20, 30, 50]); out.push({ id: `T-${id++}`, at, type: 'topup', amount, method: method === 'wallet' ? 'cash' : method, ref: 'Wallet top-up', memberId: m.id }) }
      else out.push({ id: `T-${id++}`, at, type: 'event', amount: pick([5, 8, 10]), method, ref: 'Tournament entry', memberId: m.id })
    }
  }
  return out.sort((a, b) => b.at - a.at)
}

export const EVENTS: LoungeEvent[] = [
  { id: 'E1', name: 'Friday Night CS2 5v5', gameId: 'cs2', startsAt: NOW + 2 * D + 3 * H, fee: 10, prize: 250, slots: 10, registered: ['M-1001', 'M-1004', 'M-1006', 'M-1009', 'M-1012'], status: 'upcoming', format: '5v5 · single elimination' },
  { id: 'E2', name: 'Arena Open: VALORANT', gameId: 'valorant', startsAt: NOW + 6 * D, fee: 15, prize: 600, slots: 16, registered: ['M-1002', 'M-1003', 'M-1005', 'M-1007', 'M-1008', 'M-1010', 'M-1011', 'M-1013'], status: 'upcoming', format: '5v5 · double elimination' },
  { id: 'E3', name: 'Rocket League 2v2 Cup', gameId: 'rl', startsAt: NOW - 1 * H, fee: 5, prize: 120, slots: 8, registered: ['M-1014', 'M-1015', 'M-1016', 'M-1019', 'M-1020', 'M-1021', 'M-1022', 'M-1023'], status: 'live', format: '2v2 · Swiss' },
  { id: 'E4', name: 'Dota 2 Draft Night', gameId: 'dota2', startsAt: NOW + 11 * D, fee: 8, prize: 200, slots: 10, registered: ['M-1001', 'M-1024'], status: 'upcoming', format: '5v5 · captains draft' },
  { id: 'E5', name: 'FC 25 Weekend League', gameId: 'fc25', startsAt: NOW - 6 * D, fee: 5, prize: 100, slots: 16, registered: ['M-1003', 'M-1008', 'M-1017', 'M-1025', 'M-1026', 'M-1027', 'M-1028', 'M-1029'], status: 'completed', format: '1v1 · league' },
  { id: 'E6', name: 'Apex Trios Showdown', gameId: 'apex', startsAt: NOW - 13 * D, fee: 12, prize: 300, slots: 12, registered: ['M-1002', 'M-1005', 'M-1011', 'M-1012', 'M-1013', 'M-1018'], status: 'completed', format: 'Trios · 6 rounds' },
]

export const PROFILES: RobocopyProfile[] = [
  {
    id: 'rp-steam', name: 'Steam library mirror', source: '\\\\ARENA-SRV\\GameCache\\Steam', destRoot: 'D:\\Games\\Steam',
    filePattern: '*.*', mir: true, z: true, mt: 16, retries: 3, wait: 5, np: true, nfl: true, ndl: true, xd: '.tmp downloading', xf: '*.log *.tmp',
    log: 'C:\\ArenaAgent\\logs\\robocopy.log', extra: '/COPY:DAT /DCOPY:T', batchFile: 'C:\\ArenaAgent\\scripts\\push-update.bat',
  },
  {
    id: 'rp-riot', name: 'Riot titles (VALORANT / LoL)', source: '\\\\ARENA-SRV\\GameCache\\Riot', destRoot: 'D:\\Games\\Riot Games',
    filePattern: '*.*', mir: true, z: false, mt: 8, retries: 2, wait: 3, np: true, nfl: true, ndl: true, xd: 'Logs', xf: '*.log',
    log: 'C:\\ArenaAgent\\logs\\robocopy-riot.log', extra: '/COPY:DAT', batchFile: 'C:\\ArenaAgent\\scripts\\push-update.bat',
  },
  {
    id: 'rp-epic', name: 'Epic / Battle.net titles', source: '\\\\ARENA-SRV\\GameCache\\Launchers', destRoot: 'D:\\Games',
    filePattern: '*.*', mir: false, z: true, mt: 12, retries: 3, wait: 5, np: true, nfl: false, ndl: true, xd: '', xf: '*.tmp',
    log: 'C:\\ArenaAgent\\logs\\robocopy-launchers.log', extra: '/COPY:DAT /E', batchFile: 'C:\\ArenaAgent\\scripts\\push-update.bat',
  },
]

export const SEED_ACTIVITY: Activity[] = [
  { id: 'a1', at: NOW - 3 * 60e3, kind: 'update', text: 'Update CS2 → 1.40.2.1 finished on 9 stations' },
  { id: 'a2', at: NOW - 11 * 60e3, kind: 'alert', text: 'PC-A07 offline — no heartbeat for 3 h' },
  { id: 'a3', at: NOW - 26 * 60e3, kind: 'sale', text: 'Café sale $9.50 · Station A4' },
  { id: 'a4', at: NOW - 41 * 60e3, kind: 'member', text: 'New member: Joud Ibrahim (Bronze)' },
  { id: 'a5', at: NOW - 62 * 60e3, kind: 'event', text: 'Rocket League 2v2 Cup is now live' },
]

export const emptyJobLog = (): string[] => []
export const rndInt = int
