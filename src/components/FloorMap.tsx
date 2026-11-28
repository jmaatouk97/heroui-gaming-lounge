import { Button, Chip, ProgressBar, Tooltip } from '@heroui/react'
import { CloudDownload, Wrench, Check } from 'lucide-react'
import { activeJobFor, hm, isOutdated, sessionMinutes, useStore } from '@/store/useStore'
import type { Station } from '@/store/types'
import { menuHandlers } from './StationOverlays'

const ZONES = [
  { zone: 'Standard', label: 'Standard · 144 Hz', x: 1.4, y: 2, w: 60, h: 47 },
  { zone: 'Stream', label: 'Stream suite', x: 73.4, y: 2, w: 25, h: 26 },
  { zone: 'Pro', label: 'Pro · 240 Hz', x: 1.4, y: 51, w: 49, h: 47 },
  { zone: 'VIP', label: 'VIP booths', x: 63.4, y: 51, w: 35, h: 47 },
]
const TONE: Record<string, string> = {
  available: 'border-success/40 bg-success/[0.07]', 'in-session': 'border-accent/45 bg-accent/[0.09]', reserved: 'border-warning/50 bg-warning/[0.09]',
  offline: 'border-danger/40 bg-danger/[0.06] opacity-80', maintenance: 'border-default-foreground/20 bg-default',
}
const DOT: Record<string, string> = { available: 'bg-success', 'in-session': 'bg-accent', reserved: 'bg-warning', offline: 'bg-danger', maintenance: 'bg-muted' }

export function StationTile({ st, selected, selecting, onOpen }: { st: Station; selected?: boolean; selecting?: boolean; onOpen: (id: string) => void }) {
  const games = useStore(s => s.games); const jobs = useStore(s => s.jobs)
  const behind = games.filter(g => isOutdated(st, g)).length
  const job = activeJobFor(jobs, st.id)
  const label = `${st.name}, ${st.status}${st.member ? `, ${st.member}` : ''}${behind ? `, ${behind} games behind` : ''}. Right-click for actions.`
  return (
    <div {...menuHandlers(st.id)} className="h-full w-full">
      <Button variant="ghost" aria-label={label} aria-pressed={selecting ? !!selected : undefined} onPress={() => onOpen(st.id)}
        className={`relative h-full w-full flex-col items-stretch justify-between gap-0.5 rounded-xl border p-2 text-start font-normal transition-colors ${TONE[st.status]} ${selected ? 'ring-2 ring-accent ring-offset-1 ring-offset-background' : ''}`}>
        <div className="flex items-center justify-between gap-1">
          <span className="num text-[13px] font-semibold leading-none">{st.id}</span>
          <span className="flex items-center gap-1">
            {selecting && selected && <Check size={13} className="text-accent" />}
            {st.status === 'maintenance' && <Wrench size={12} className="text-muted" />}
            <span className={`size-2 rounded-full ${DOT[st.status]}`} />
          </span>
        </div>
        <div className="min-w-0">
          <div className="truncate text-[11px] leading-tight text-muted">{st.status === 'in-session' ? `@${st.member}` : st.status === 'reserved' ? `${st.reservedFor?.split(' ')[0]} · ${st.reservedAt}` : st.status === 'offline' ? 'Offline' : st.status === 'maintenance' ? 'Maintenance' : 'Free'}</div>
          {st.status === 'in-session' && <div className="num text-[11px] leading-tight">{hm(sessionMinutes(st))}</div>}
        </div>
        {job ? (
          <ProgressBar aria-label={`Updating ${st.id}`} value={job.target.state === 'copying' ? job.target.progress : 0} size="sm" color="accent" className="gap-0"><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
        ) : behind > 0 && st.status !== 'offline' ? (
          <Tooltip delay={300}><Chip size="sm" color="warning" variant="soft" className="self-start h-4 text-[10px] px-1.5"><CloudDownload size={9} />{behind}</Chip><Tooltip.Content><p>{behind} game{behind > 1 ? 's' : ''} behind — right-click to push</p></Tooltip.Content></Tooltip>
        ) : <span className="h-4" />}
      </Button>
    </div>
  )
}

export function FloorMap({ onOpen, selected, selecting }: { onOpen: (id: string) => void; selected?: Set<string>; selecting?: boolean }) {
  const stations = useStore(s => s.stations)
  return (
    <div className="overflow-x-auto scroll-thin -mx-1 px-1">
      <div className="relative min-w-[820px] w-full rounded-2xl border border-separator bg-background" style={{ aspectRatio: '16 / 8.6' }} role="group" aria-label="Floor map">
        {ZONES.map(z => (
          <div key={z.zone} className="absolute rounded-xl border border-dashed border-separator" style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%` }}>
            <span className="eyebrow absolute -top-2 left-3 bg-background px-1.5">{z.label}</span>
          </div>
        ))}
        <div className="absolute left-[63%] top-[3%] h-[20%] w-[8%] rounded-lg border border-separator bg-surface grid place-items-center text-[10px] text-muted text-center leading-tight px-1">Counter<br />& café</div>
        {stations.map(st => (
          <div key={st.id} className="absolute" style={{ left: `${st.x + 1.4}%`, top: `${st.y + 3.2}%`, width: '10.6%', height: '18%' }}>
            <StationTile st={st} onOpen={onOpen} selected={selected?.has(st.id)} selecting={selecting} />
          </div>
        ))}
      </div>
    </div>
  )
}
