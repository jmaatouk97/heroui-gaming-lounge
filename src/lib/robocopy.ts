import type { Game, RobocopyProfile } from '@/store/types'

export const gameFolder = (g: Game) => g.title.replace(/[:®™]/g, '').replace(/\s+/g, ' ').trim()

export function robocopyArgs(p: RobocopyProfile, g: Game): string[] {
  const a: string[] = [`"${p.source}\\${gameFolder(g)}"`, `"${p.destRoot}\\${gameFolder(g)}"`, p.filePattern || '*.*']
  a.push(p.mir ? '/MIR' : '/E')
  if (p.z) a.push('/Z')
  a.push(`/MT:${p.mt}`, `/R:${p.retries}`, `/W:${p.wait}`)
  if (p.np) a.push('/NP')
  if (p.nfl) a.push('/NFL')
  if (p.ndl) a.push('/NDL')
  if (p.xd.trim()) a.push('/XD', ...p.xd.trim().split(/\s+/))
  if (p.xf.trim()) a.push('/XF', ...p.xf.trim().split(/\s+/))
  if (p.log.trim()) a.push(`/LOG+:"${p.log}"`)
  if (p.extra.trim()) a.push(p.extra.trim())
  return a
}

export const robocopyCommand = (p: RobocopyProfile, g: Game) => `robocopy ${robocopyArgs(p, g).join(' ')}`

/** The .bat the Arena agent runs on every client PC (shown in the side editor as a preview). */
export function batchPreview(p: RobocopyProfile, g: Game) {
  return [
    '@echo off',
    `REM ${p.batchFile.split('\\').pop()} - executed on each client PC by the Arena agent`,
    `REM Pushed from the dashboard through the Kestrel update server`,
    `title Arena update - ${g.title} ${g.version}`,
    '',
    `${robocopyCommand(p, g)}`,
    'set RC=%ERRORLEVEL%',
    'REM robocopy exit codes 0-7 are success (bit 8 and above mean failures)',
    'if %RC% GEQ 8 (',
    `  echo [arena] ${g.id} update FAILED with code %RC%`,
    '  exit /b %RC%',
    ')',
    `echo [arena] ${g.id} updated to ${g.version}`,
    'exit /b 0',
  ].join('\r\n')
}

export const kestrelPayload = (job: { gameId: string; profileId: string; mode: string; batchSize: number; delaySec: number; stationIds: string[] }) => JSON.stringify({
  gameId: job.gameId, profileId: job.profileId, mode: job.mode, batchSize: job.batchSize, delaySec: job.delaySec, targets: job.stationIds,
}, null, 2)

export const ROBOCOPY_CODES: Record<number, string> = {
  0: 'No files copied, already in sync', 1: 'Files copied successfully', 2: 'Extra files in destination', 3: 'Files copied, extras present',
  5: 'Files copied, some mismatched', 7: 'Files copied, mismatches and extras', 8: 'Some files could not be copied', 16: 'Fatal error: no files copied',
}

import type { RobocopyProfile as RP, Game as G } from '@/store/types'
/** Pick the default robocopy profile for a game from its launcher. */
export function profileFor(g: G, profiles: RP[]): RP {
  const want = g.launcher === 'Steam' ? 'steam' : g.launcher === 'Riot Client' ? 'riot' : 'epic'
  return profiles.find(p => p.id.includes(want) || p.name.toLowerCase().includes(want)) ?? profiles[0]
}
