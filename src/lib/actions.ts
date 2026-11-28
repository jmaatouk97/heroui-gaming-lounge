import { toast } from '@heroui/react'
import { useStore, isOutdated } from '@/store/useStore'
import { profileFor } from './robocopy'
import type { JobMode } from '@/store/types'

/** Push updates for several games, grouping by the right robocopy profile. Returns number of jobs created. */
export function pushQuick(opts: { stationIds: string[]; gameIds: string[]; mode?: JobMode; batchSize?: number; delaySec?: number; skipBusy?: boolean; origin: string; profileId?: string; silent?: boolean }) {
  const s = useStore.getState()
  const groups = new Map<string, string[]>()
  for (const gid of opts.gameIds) {
    const g = s.games.find(x => x.id === gid); if (!g) continue
    const pid = opts.profileId ?? profileFor(g, s.profiles).id
    groups.set(pid, [...(groups.get(pid) ?? []), gid])
  }
  let n = 0
  groups.forEach((gameIds, profileId) => {
    n += useStore.getState().pushUpdate({ gameIds, stationIds: opts.stationIds, profileId, mode: opts.mode ?? (opts.stationIds.length > 1 ? 'batch' : 'single'), batchSize: opts.batchSize ?? 4, delaySec: opts.delaySec ?? 5, skipBusy: opts.skipBusy ?? s.settings.skipBusyDefault, origin: opts.origin }).length
  })
  if (!opts.silent) toast.success(`Update push queued`, { description: `${n} job${n === 1 ? '' : 's'} · ${opts.stationIds.length} PC${opts.stationIds.length === 1 ? '' : 's'} · simulated robocopy via Kestrel` })
  return n
}

export const outdatedGamesFor = (stationId: string) => {
  const { stations, games } = useStore.getState(); const st = stations.find(x => x.id === stationId)
  return st ? games.filter(g => isOutdated(st, g)) : []
}
