import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Chip, ProgressBar, ScrollShadow, ToggleButton } from '@heroui/react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ArrowRight, CloudDownload, Coffee, Monitor, MousePointerClick, Trophy, Wallet } from 'lucide-react'
import { PageHeader, StatTile, ago, dateShort, timeShort } from '@/components/common'
import { FloorMap } from '@/components/FloorMap'
import { cur, isOutdated, useStore } from '@/store/useStore'

const LEGEND = [['bg-success', 'Available'], ['bg-accent', 'In session'], ['bg-warning', 'Reserved'], ['bg-danger', 'Offline'], ['bg-muted', 'Maintenance']] as const

export default function Overview() {
  const nav = useNavigate()
  const stations = useStore(s => s.stations); const tx = useStore(s => s.transactions); const products = useStore(s => s.products); const games = useStore(s => s.games)
  const events = useStore(s => s.events); const activity = useStore(s => s.activity); const jobs = useStore(s => s.jobs); const c = useStore(s => s.settings.currency)
  const [selecting, setSelecting] = useState(false); const [sel, setSel] = useState<Set<string>>(new Set())

  const k = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const rev = tx.filter(t => t.at >= today.getTime() && t.type !== 'refund').reduce((a, t) => a + (t.type === 'topup' ? 0 : t.amount), 0)
    const online = stations.filter(s => s.status !== 'offline' && s.status !== 'maintenance')
    const busy = stations.filter(s => s.status === 'in-session').length
    const behind = stations.filter(s => games.some(g => isOutdated(s, g)))
    const low = products.filter(p => p.category !== 'Time packs' && p.stock <= p.reorder)
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return d })
    const chart = days.map(d => { const s = d.getTime(), e = s + 864e5; const v = (t: string) => tx.filter(x => x.at >= s && x.at < e && x.type === t).reduce((a, x) => a + x.amount, 0); return { day: d.toLocaleDateString('en-GB', { weekday: 'short' }), Sessions: +v('session').toFixed(0), Café: +v('cafe').toFixed(0), Events: +v('event').toFixed(0) } })
    return { rev, online: online.length, busy, behind, low, chart }
  }, [tx, stations, products, games])

  const open = (id: string) => selecting ? setSel(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n }) : useStore.setState({ drawerId: id })
  const running = jobs.filter(j => j.status === 'running')
  const upcoming = events.filter(e => e.status !== 'completed').sort((a, b) => a.startsAt - b.startsAt).slice(0, 3)

  return (
    <div className="page page-in">
      <PageHeader eyebrow="Live floor" title="Overview" subtitle="Right-click (or long-press) any PC for session, power and game-update actions."
        actions={<><Button variant="tertiary" onPress={() => nav('/cafe')}><Coffee size={15} />New order</Button><Button onPress={() => nav('/games')}><CloudDownload size={15} />Games & updates</Button></>} />

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <StatTile label="Occupancy" icon={<Monitor size={16} />} tone="accent" value={<>{k.busy}<span className="text-muted text-base">/{k.online}</span></>} hint={`${Math.round(k.busy / Math.max(1, k.online) * 100)}% of online PCs`} />
        <StatTile label="Today's revenue" icon={<Wallet size={16} />} tone="success" value={cur(k.rev, c)} hint="Sessions, café and events" />
        <StatTile label="PCs behind" icon={<CloudDownload size={16} />} tone={k.behind.length ? 'warning' : 'success'} value={k.behind.length} hint={running.length ? `${running.length} update job${running.length > 1 ? 's' : ''} running` : 'Games out of date'} />
        <StatTile label="Low stock" icon={<AlertTriangle size={16} />} tone={k.low.length ? 'danger' : 'success'} value={k.low.length} hint={k.low[0] ? `${k.low[0].name}${k.low.length > 1 ? ` +${k.low.length - 1}` : ''}` : 'All items healthy'} />
        <StatTile label="Next event" icon={<Trophy size={16} />} value={<span className="text-lg">{upcoming[0]?.name.split(' ').slice(0, 2).join(' ') ?? '—'}</span>} hint={upcoming[0] ? `${dateShort(upcoming[0].startsAt)} · ${upcoming[0].registered.length}/${upcoming[0].slots} registered` : 'Nothing scheduled'} />
      </div>

      <Card className="gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><Card.Title>Floor map</Card.Title><Card.Description>{stations.length} stations · tap a PC for its panel</Card.Description></div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ul className="hidden lg:flex items-center gap-3 text-xs text-muted">{LEGEND.map(([d, l]) => <li key={l} className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${d}`} />{l}</li>)}</ul>
            <ToggleButton isSelected={selecting} onChange={v => { setSelecting(v); if (!v) setSel(new Set()) }} size="sm" variant="ghost"><MousePointerClick size={14} />Select PCs</ToggleButton>
          </div>
        </div>
        {selecting && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-accent/10 border border-accent/30 px-3 py-2 text-sm" role="status">
            <b className="num">{sel.size}</b> selected
            <span className="mx-1 text-muted hidden sm:inline">·</span>
            <Button size="sm" variant="tertiary" onPress={() => setSel(new Set(k.behind.map(s => s.id)))}>Select all behind ({k.behind.length})</Button>
            <Button size="sm" variant="tertiary" onPress={() => setSel(new Set(stations.filter(s => s.status === 'available').map(s => s.id)))}>Select free PCs</Button>
            <Button size="sm" variant="ghost" isDisabled={!sel.size} onPress={() => setSel(new Set())}>Clear</Button>
            <Button size="sm" className="ms-auto" isDisabled={!sel.size} onPress={() => useStore.setState({ pushDialog: { stationIds: [...sel] } })}><CloudDownload size={14} />Push update to {sel.size || ''} PC{sel.size === 1 ? '' : 's'}</Button>
          </div>
        )}
        <FloorMap onOpen={open} selected={sel} selecting={selecting} />
      </Card>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2 gap-2 p-4">
          <div className="flex items-center justify-between"><div><Card.Title>Revenue, last 7 days</Card.Title><Card.Description>Excludes wallet top-ups</Card.Description></div>
            <ul className="flex gap-3 text-xs text-muted"><li className="flex items-center gap-1.5"><i className="size-2 rounded-sm bg-accent" />Sessions</li><li className="flex items-center gap-1.5"><i className="size-2 rounded-sm bg-success" />Café</li><li className="flex items-center gap-1.5"><i className="size-2 rounded-sm bg-warning" />Events</li></ul></div>
          <div className="h-56 -ml-2" role="img" aria-label="Stacked bar chart of daily revenue by source for the last 7 days">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={k.chart} barCategoryGap={18}>
                <CartesianGrid vertical={false} stroke="var(--separator)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={44} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickFormatter={v => `${c}${v}`} />
                <RTooltip cursor={{ fill: 'var(--default)', opacity: .5 }} contentStyle={{ background: 'var(--overlay)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--foreground)' }} formatter={(v) => `${c}${v}`} />
                <Bar dataKey="Sessions" stackId="a" fill="var(--accent)" />
                <Bar dataKey="Café" stackId="a" fill="var(--success)" />
                <Bar dataKey="Events" stackId="a" fill="var(--warning)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="gap-2 p-4 min-h-0">
          <div className="flex items-center justify-between"><Card.Title>Live activity</Card.Title><Button size="sm" variant="ghost" onPress={() => nav('/monitoring')}>Monitor<ArrowRight size={13} /></Button></div>
          {running.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-separator p-2.5">
              {running.slice(0, 2).map(j => { const g = games.find(x => x.id === j.gameId)!; const done = j.targets.filter(t => t.state === 'done').length; const pct = j.targets.reduce((a, t) => a + (t.state === 'done' ? 100 : t.progress), 0) / j.targets.length
                return <ProgressBar key={j.id} aria-label={`Updating ${g.title}`} value={pct} size="sm"><div className="flex justify-between text-xs"><span className="truncate">{g.title}</span><span className="num text-muted">{done}/{j.targets.length} PCs</span></div><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar> })}
            </div>
          )}
          <ScrollShadow className="max-h-56 -mx-1 px-1">
            <ul className="flex flex-col">{activity.slice(0, 12).map(a => (
              <li key={a.id} className="flex gap-2.5 py-2 border-b border-separator last:border-0">
                <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${a.kind === 'alert' ? 'bg-danger' : a.kind === 'update' ? 'bg-accent' : a.kind === 'sale' ? 'bg-success' : 'bg-muted'}`} />
                <div className="min-w-0 flex-1 text-sm leading-snug">{a.text}</div><span className="text-[11px] text-muted shrink-0">{ago(a.at)}</span>
              </li>))}
            </ul>
          </ScrollShadow>
        </Card>
      </div>

      {upcoming.length > 0 && (
        <Card className="gap-2 p-4">
          <div className="flex items-center justify-between"><Card.Title>Upcoming & live events</Card.Title><Button size="sm" variant="ghost" onPress={() => nav('/events')}>All events<ArrowRight size={13} /></Button></div>
          <div className="grid gap-2 md:grid-cols-3">
            {upcoming.map(e => (
              <div key={e.id} className="rounded-xl border border-separator p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2"><span className="font-medium truncate">{e.name}</span><Chip size="sm" variant="soft" color={e.status === 'live' ? 'danger' : 'accent'}>{e.status === 'live' ? 'Live' : 'Upcoming'}</Chip></div>
                <div className="text-xs text-muted num">{dateShort(e.startsAt)} · {timeShort(e.startsAt)} · {e.registered.length}/{e.slots} players · {cur(e.prize, c)} prize</div>
              </div>))}
          </div>
        </Card>
      )}
    </div>
  )
}
