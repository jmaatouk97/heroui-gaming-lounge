import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Chip, Dropdown, Label, ListBox, Meter, SearchField, Select, Switch, Tabs, toast } from '@heroui/react'
import { CloudDownload, Ellipsis, Gamepad2, Rocket, Send, Sparkles } from 'lucide-react'
import { PageHeader, GameThumb, ago } from '@/components/common'
import { DataTable } from '@/components/DataTable'
import { HaloRingHero } from '@/components/halo-ring-hero'
import { UpdatesTab } from '@/components/UpdatesTab'
import { pushQuick } from '@/lib/actions'
import { gameCover, skyImage } from '@/lib/covers'
import { isMissing, isOutdated, useStore } from '@/store/useStore'
import { useUi } from '@/store/useUi'
import { resolvedDark } from '@/lib/theme'
import type { Game } from '@/store/types'

function GamesList() {
  const games = useStore(s => s.games); const stations = useStore(s => s.stations)
  const mode = useUi(s => s.appearance.mode); const dark = resolvedDark(mode)
  const [q, setQ] = useState(''); const [genre, setGenre] = useState('all'); const [behindOnly, setBehindOnly] = useState(false)
  const covers = useMemo(() => games.map(g => gameCover(g)), [games.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const sky = useMemo(() => skyImage(dark), [dark])
  const online = stations.filter(s => s.status !== 'offline')
  const stats = useMemo(() => {
    const installs = stations.reduce((t, s) => t + games.filter(g => s.games[g.id]).length, 0)
    const behind = stations.reduce((t, s) => t + games.filter(g => isOutdated(s, g)).length, 0)
    return { installs, behind }
  }, [stations, games])
  const info = (g: Game) => { const have = stations.filter(s => s.games[g.id]); const cur = have.filter(s => s.games[g.id] === g.version); return { have: have.length, cur: cur.length, behind: stations.filter(s => isOutdated(s, g)).length, missing: stations.filter(s => s.status !== 'offline' && isMissing(s, g)).length } }
  const genres = [...new Set(games.map(g => g.genre))]
  const rows = games.filter(g => (genre === 'all' || g.genre === genre) && g.title.toLowerCase().includes(q.toLowerCase()) && (!behindOnly || info(g).behind > 0))
  return (
    <div className="flex flex-col gap-4">
      <Card className="p-0 overflow-hidden" aria-label="Game library hero">
        <HaloRingHero key={dark ? 'dark' : 'light'} height="clamp(460px, 64vh, 660px)" name="Arena" nameSuffix=" Library" cards={covers} sky={sky} links={[]} loadingLabel="Loading library"
          headline={[[{ text: 'Every title, ' }, { text: 'one library', underline: true }, { text: ' across ' }, { text: `${stations.length} stations`, underline: true }, { text: '.' }], [{ text: 'Keep them ' }, { text: 'patched', underline: true }, { text: ' before the doors open.' }]]}
          stats={[{ value: games.length, label: 'Games' }, { value: stats.installs, label: 'Installs' }, { value: stats.behind, label: 'Updates due' }]} />
      </Card>
      <Card className="p-4 gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="me-auto"><Card.Title className="flex items-center gap-2"><Gamepad2 size={16} />Games list</Card.Title><Card.Description>{games.length} titles installed across {online.length} online PCs</Card.Description></div>
          <SearchField aria-label="Search games" value={q} onChange={setQ} className="w-full sm:w-56"><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search games" /><SearchField.ClearButton /></SearchField.Group></SearchField>
          <Select value={genre} onChange={v => setGenre(String(v))} aria-label="Genre" className="w-44" variant="secondary"><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox><ListBox.Item id="all" textValue="All genres">All genres<ListBox.ItemIndicator /></ListBox.Item>{genres.map(x => <ListBox.Item key={x} id={x} textValue={x}>{x}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
          <Switch isSelected={behindOnly} onChange={setBehindOnly}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Needs update</Label></Switch.Content></Switch>
        </div>
        <DataTable<Game> label="Games" rows={rows} rowId={g => g.id} pageSize={8} minWidth={880} initialSort={{ id: 'title', dir: 'ascending' }} empty={{ title: 'No games match', text: 'Clear the filters to see the full library.' }}
          columns={[
            { id: 'title', label: 'Game', rowHeader: true, sort: (a, b) => a.title.localeCompare(b.title), cell: g => <div className="flex items-center gap-3"><GameThumb game={g} size={36} /><div className="min-w-0"><div className="font-medium truncate">{g.title}</div><div className="text-xs text-muted truncate">{g.genre} · {g.publisher}</div></div></div> },
            { id: 'launcher', label: 'Launcher', sort: (a, b) => a.launcher.localeCompare(b.launcher), cell: g => <Chip size="sm" variant="soft">{g.launcher}</Chip> },
            { id: 'ver', label: 'Latest build', cell: g => <span className="num text-[13px]">v{g.version}</span> },
            { id: 'size', label: 'Size', align: 'end', sort: (a, b) => a.sizeGb - b.sizeGb, cell: g => <span className="num">{g.sizeGb} GB</span> },
            { id: 'cov', label: 'Up to date', className: 'w-48', sort: (a, b) => info(a).cur / Math.max(1, info(a).have) - info(b).cur / Math.max(1, info(b).have), cell: g => { const i = info(g); return <Meter aria-label={`${g.title} coverage`} value={i.cur} maxValue={Math.max(1, i.have)} color={i.cur === i.have ? 'success' : 'warning'} size="sm"><div className="flex justify-between text-xs mb-1"><span className="num">{i.cur}/{i.have} PCs</span>{i.behind > 0 && <span className="num text-warning">{i.behind} behind</span>}</div><Meter.Track><Meter.Fill /></Meter.Track></Meter> } },
            { id: 'upd', label: 'Released', sort: (a, b) => a.updatedAt - b.updatedAt, cell: g => <span className="text-muted">{ago(g.updatedAt)}</span> },
            { id: 'act', label: <span className="sr-only">Actions</span>, align: 'end', cell: g => {
              const i = info(g); const behind = stations.filter(s => isOutdated(s, g) || (isMissing(s, g) && s.status !== 'offline'))
              return (
                <div className="flex justify-end gap-1.5">
                  <Button size="sm" variant={i.behind ? 'secondary' : 'tertiary'} isDisabled={!behind.length} onPress={() => useStore.setState({ pushDialog: { stationIds: behind.map(s => s.id), gameId: g.id } })}><CloudDownload size={14} />Push</Button>
                  <Dropdown>
                    <Button isIconOnly size="sm" variant="ghost" aria-label={`More actions for ${g.title}`}><Ellipsis size={16} /></Button>
                    <Dropdown.Popover placement="bottom end"><Dropdown.Menu aria-label={`${g.title} actions`} onAction={k => {
                      if (k === 'all') { const n = pushQuick({ stationIds: stations.filter(s => s.status !== 'offline').map(s => s.id), gameIds: [g.id], mode: 'batch', origin: 'Games list' }); if (!n) toast.warning('Nothing to push') }
                      if (k === 'release') { useStore.getState().releaseGameVersion(g.id); toast(`New ${g.title} build detected`, { description: 'Simulated publisher release — PCs are now behind.' }) }
                      if (k === 'updates') useStore.setState({ gamesTab: 'updates' })
                    }}>
                      <Dropdown.Item id="all" textValue="Push to all online PCs"><Send size={14} className="text-muted" /><Label>Push to all online PCs</Label></Dropdown.Item>
                      <Dropdown.Item id="updates" textValue="Open Updates tab"><Rocket size={14} className="text-muted" /><Label>Configure in Updates tab</Label></Dropdown.Item>
                      <Dropdown.Item id="release" textValue="Simulate new release"><Sparkles size={14} className="text-muted" /><Label>Simulate new publisher build</Label></Dropdown.Item>
                    </Dropdown.Menu></Dropdown.Popover>
                  </Dropdown>
                </div>)
            } },
          ]} />
      </Card>
    </div>
  )
}

export default function Games() {
  const tab = useStore(s => s.gamesTab); const stations = useStore(s => s.stations); const games = useStore(s => s.games); const jobs = useStore(s => s.jobs)
  useEffect(() => () => { useStore.setState({ gamesTab: 'games' }) }, [])
  const behind = stations.reduce((t, s) => t + games.filter(g => isOutdated(s, g)).length, 0); const running = jobs.filter(j => j.status === 'running').length
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Library & delivery" title="Games & Updates" subtitle="See what is installed on the client PCs and roll out new builds with robocopy, delivered through your Kestrel server." />
      <Tabs selectedKey={tab} onSelectionChange={k => useStore.setState({ gamesTab: String(k) })}>
        <Tabs.ListContainer className="max-w-md"><Tabs.List aria-label="Games sections">
          <Tabs.Tab id="games">Games list<Tabs.Indicator /></Tabs.Tab>
          <Tabs.Tab id="updates">Updates{(behind > 0 || running > 0) && <Chip size="sm" variant="soft" color={running ? 'accent' : 'warning'} className="ms-2">{running ? `${running} running` : behind}</Chip>}<Tabs.Indicator /></Tabs.Tab>
        </Tabs.List></Tabs.ListContainer>
        <Tabs.Panel id="games" className="pt-4"><GamesList /></Tabs.Panel>
        <Tabs.Panel id="updates" className="pt-4"><UpdatesTab /></Tabs.Panel>
      </Tabs>
    </div>
  )
}
