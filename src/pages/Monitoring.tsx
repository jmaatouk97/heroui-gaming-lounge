import { useMemo, useState } from 'react'
import { Alert, Button, Card, Chip, Meter, ProgressBar, SearchField, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { CloudDownload, Cpu, Flame, Thermometer, WifiOff, Zap } from 'lucide-react'
import { PageHeader, StatTile, StatusChip, ago, byName } from '@/components/common'
import { menuHandlers } from '@/components/StationOverlays'
import { activeJobFor, isOutdated, useStore } from '@/store/useStore'
import type { Station } from '@/store/types'

const tone = (v: number, warn: number, bad: number) => (v >= bad ? 'danger' : v >= warn ? 'warning' : 'success') as 'danger' | 'warning' | 'success'

function PcCard({ st }: { st: Station }) {
  const games = useStore(s => s.games); const jobs = useStore(s => s.jobs)
  const running = st.status === 'in-session' ? games.filter(g => st.games[g.id])[(st.id.charCodeAt(0) + Number(st.id.slice(1))) % games.filter(g => st.games[g.id]).length] : null
  const behind = games.filter(g => isOutdated(st, g)).length; const job = activeJobFor(jobs, st.id)
  const off = st.status === 'offline'
  return (
    <div {...menuHandlers(st.id)}>
      <Card className={`p-3.5 gap-2.5 ${off ? 'opacity-75' : ''}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0"><div className="num font-semibold leading-tight">{st.name}</div><div className="text-xs text-muted truncate">{st.zone} · {st.ip}</div></div>
          <StatusChip status={st.status} />
        </div>
        <div className="text-xs text-muted truncate min-h-4">{off ? `Last seen ${ago(st.lastSeen)}` : running ? `Playing ${running.title}` : st.status === 'maintenance' ? 'Out of service' : 'Idle'}</div>
        <div className="grid grid-cols-3 gap-2.5">
          {[['CPU', st.cpu, 70, 90, '%'], ['GPU', st.gpu, 85, 95, '%'], ['Temp', st.temp, 70, 80, '°']].map(([l, v, w, b, u]) => (
            <Meter key={l as string} aria-label={l as string} value={off ? 0 : (v as number)} color={tone(v as number, w as number, b as number)} size="sm"><div className="flex justify-between text-[11px] mb-1"><span className="text-muted">{l}</span><span className="num">{off ? '—' : `${v}${u}`}</span></div><Meter.Track><Meter.Fill /></Meter.Track></Meter>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 min-h-7">
          {job ? <ProgressBar aria-label="Update progress" value={job.target.progress} size="sm" className="flex-1"><div className="flex justify-between text-[11px] mb-1"><span>Updating game</span><span className="num">{Math.round(job.target.progress)}%</span></div><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
            : behind > 0 && !off ? <><Chip size="sm" variant="soft" color="warning"><CloudDownload size={11} />{behind} behind</Chip><Button size="sm" variant="secondary" onPress={() => useStore.setState({ pushDialog: { stationIds: [st.id] } })}>Update</Button></>
              : <span className="text-xs text-muted">{off ? 'Agent unreachable' : 'Games up to date'}</span>}
          <Button size="sm" variant="ghost" onPress={() => useStore.setState({ drawerId: st.id })}>Open</Button>
        </div>
      </Card>
    </div>
  )
}

export default function Monitoring() {
  const stations = useStore(s => s.stations); const [q, setQ] = useState(''); const [f, setF] = useState('all')
  const live = stations.filter(s => s.status !== 'offline')
  const hot = useMemo(() => [...live].sort((a, b) => b.temp - a.temp)[0], [live])
  const rows = useMemo(() => stations.filter(s => (f === 'all' || (f === 'attention' ? s.status === 'offline' || s.status === 'maintenance' || s.temp >= 75 || s.cpu >= 90 : f === 'behind' ? useStore.getState().games.some(g => isOutdated(s, g)) : s.zone === f)) && `${s.name} ${s.ip} ${s.member ?? ''}`.toLowerCase().includes(q.toLowerCase())).sort(byName), [stations, q, f])
  const alerts = stations.filter(s => s.status === 'offline' || s.temp >= 78)
  const avg = (k: 'cpu' | 'gpu' | 'temp') => Math.round(live.reduce((t, s) => t + s[k], 0) / Math.max(1, live.length))
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Fleet health" title="Monitoring" subtitle="Live telemetry from every client agent. Readings are simulated in this demo and refresh every few seconds." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatTile label="Online" icon={<Zap size={16} />} tone="success" value={<>{live.length}<span className="text-muted text-base">/{stations.length}</span></>} hint={`${stations.length - live.length} offline`} />
        <StatTile label="Avg CPU" icon={<Cpu size={16} />} value={`${avg('cpu')}%`} hint="Across online PCs" />
        <StatTile label="Avg GPU" icon={<Flame size={16} />} value={`${avg('gpu')}%`} hint="Across online PCs" />
        <StatTile label="Hottest" icon={<Thermometer size={16} />} tone={hot && hot.temp >= 75 ? 'danger' : 'warning'} value={hot ? `${hot.temp}°C` : '—'} hint={hot?.name} />
      </div>
      {alerts.length > 0 && <div className="grid gap-2 md:grid-cols-2">{alerts.slice(0, 2).map(s => (
        <Alert key={s.id} status={s.status === 'offline' ? 'danger' : 'warning'}><Alert.Indicator>{s.status === 'offline' ? <WifiOff size={16} /> : undefined}</Alert.Indicator><Alert.Content><Alert.Title>{s.name} {s.status === 'offline' ? 'is offline' : `is running hot (${s.temp}°C)`}</Alert.Title><Alert.Description>{s.status === 'offline' ? `No heartbeat since ${ago(s.lastSeen)}.` : 'Check airflow or move the player to another station.'}</Alert.Description></Alert.Content><Button size="sm" variant="tertiary" onPress={() => useStore.setState({ drawerId: s.id })}>Open</Button></Alert>))}</div>}
      <div className="flex flex-wrap items-center gap-3">
        <SearchField aria-label="Search PCs" value={q} onChange={setQ} className="w-full sm:w-64"><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search PC, IP or player" /><SearchField.ClearButton /></SearchField.Group></SearchField>
        <ToggleButtonGroup aria-label="Filter" selectionMode="single" disallowEmptySelection selectedKeys={new Set([f])} onSelectionChange={k => { const v = [...k][0]; if (v) setF(String(v)) }} className="max-w-full overflow-x-auto no-scrollbar">
          {[['all', 'All'], ['attention', 'Needs attention'], ['behind', 'Games behind'], ['Standard', 'Standard'], ['Pro', 'Pro'], ['VIP', 'VIP'], ['Stream', 'Stream']].map(([id, l], i) => <ToggleButton key={id} id={id}>{i > 0 && <ToggleButtonGroup.Separator />}{l}</ToggleButton>)}
        </ToggleButtonGroup>
        <span className="text-xs text-muted ms-auto">{rows.length} of {stations.length} PCs · right-click a card for actions</span>
      </div>
      {rows.length ? <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">{rows.map(s => <PcCard key={s.id} st={s} />)}</div> : <Card className="p-10 text-center text-muted">No PCs match this filter.</Card>}
    </div>
  )
}
