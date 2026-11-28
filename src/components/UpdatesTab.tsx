import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Checkbox, Chip, Description, Input, Label, ListBox, NumberField, ProgressBar, ScrollShadow, Select, Separator, Switch, Tabs, TextArea, TextField, ToggleButton, ToggleButtonGroup, Tooltip, toast } from '@heroui/react'
import type { Selection } from '@heroui/react'
import { ChevronDown, ChevronRight, Copy, CopyPlus, FileCode2, Play, RotateCcw, Save, Server, Square, Trash2, Zap } from 'lucide-react'
import { GameThumb, StatusChip, ago, byName } from './common'
import { DataTable } from './DataTable'
import { pushQuick } from '@/lib/actions'
import { batchPreview, kestrelPayload, profileFor, robocopyCommand, ROBOCOPY_CODES } from '@/lib/robocopy'
import { isMissing, isOutdated, useStore } from '@/store/useStore'
import type { JobMode, JobTarget, RobocopyProfile, Station, TargetState, UpdateJob } from '@/store/types'

const STATE_META: Record<TargetState, { l: string; c: 'default' | 'accent' | 'success' | 'danger' | 'warning' }> = {
  queued: { l: 'Queued', c: 'default' }, copying: { l: 'Copying', c: 'accent' }, done: { l: 'Done', c: 'success' }, failed: { l: 'Failed', c: 'danger' }, skipped: { l: 'Skipped', c: 'warning' },
}
const JOB_META = { running: { l: 'Running', c: 'accent' }, done: { l: 'Complete', c: 'success' }, partial: { l: 'Needs attention', c: 'warning' }, cancelled: { l: 'Cancelled', c: 'default' } } as const

function Num({ label, value, onChange, min = 0, max, hint }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; hint?: string }) {
  return <NumberField value={value} onChange={v => onChange(Number.isFinite(v) ? v : min)} minValue={min} maxValue={max} variant="secondary"><Label>{label}</Label><NumberField.Group><NumberField.DecrementButton /><NumberField.Input className="num" /><NumberField.IncrementButton /></NumberField.Group>{hint && <Description>{hint}</Description>}</NumberField>
}
const Field = ({ label, value, onChange, mono = true, desc, placeholder }: { label: string; value: string; onChange: (v: string) => void; mono?: boolean; desc?: string; placeholder?: string }) => (
  <TextField value={value} onChange={onChange} fullWidth><Label>{label}</Label><Input variant="secondary" className={mono ? 'num text-[13px]' : ''} placeholder={placeholder} spellCheck={false} />{desc && <Description>{desc}</Description>}</TextField>
)
const Flag = ({ label, desc, on, set }: { label: string; desc: string; on: boolean; set: (v: boolean) => void }) => (
  <Switch isSelected={on} onChange={set} size="sm"><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label className="num text-[13px]">{label}</Label><Description>{desc}</Description></Switch.Content></Switch>
)

/* ------------------------- robocopy side editor ------------------------- */
function RobocopyEditor({ editId, setEditId, previewGame, setPreviewGame }: { editId: string; setEditId: (id: string) => void; previewGame: string; setPreviewGame: (id: string) => void }) {
  const profiles = useStore(s => s.profiles); const games = useStore(s => s.games); const saved = profiles.find(p => p.id === editId) ?? profiles[0]
  const [d, setD] = useState<RobocopyProfile>(saved); const [tab, setTab] = useState('cmd')
  useEffect(() => { setD(saved) }, [saved.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(d) !== JSON.stringify(saved)
  const g = games.find(x => x.id === previewGame) ?? games[0]
  const up = <K extends keyof RobocopyProfile>(k: K, v: RobocopyProfile[K]) => setD(p => ({ ...p, [k]: v }))
  const text = tab === 'cmd' ? robocopyCommand(d, g) : tab === 'bat' ? batchPreview(d, g) : kestrelPayload({ gameId: g.id, profileId: d.id, mode: 'batch', batchSize: 4, delaySec: 5, stationIds: ['A1', 'A2', 'B3'] })
  return (
    <Card className="p-4 gap-4 xl:sticky xl:top-4 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto scroll-thin" aria-label="Robocopy profile editor">
      <div className="flex items-start justify-between gap-2">
        <div><Card.Title className="flex items-center gap-2"><FileCode2 size={16} />Robocopy editor</Card.Title><Card.Description>The profile your .bat runs on each client PC.</Card.Description></div>
        {dirty && <Chip size="sm" variant="soft" color="warning">Unsaved</Chip>}
      </div>
      <div className="flex items-end gap-1.5">
        <Select value={editId} onChange={v => { setEditId(String(v)) }} variant="secondary" fullWidth aria-label="Profile"><Label>Profile</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{profiles.map(p => <ListBox.Item key={p.id} id={p.id} textValue={p.name}>{p.name}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
        <Tooltip delay={300}><Button isIconOnly variant="tertiary" aria-label="Duplicate profile" onPress={() => { const cp = useStore.getState().duplicateProfile(saved.id); setEditId(cp.id); toast('Profile duplicated', { description: cp.name }) }}><CopyPlus size={15} /></Button><Tooltip.Content><p>Duplicate</p></Tooltip.Content></Tooltip>
        <Tooltip delay={300}><Button isIconOnly variant="tertiary" aria-label="Delete profile" isDisabled={profiles.length < 2} onPress={() => { useStore.getState().deleteProfile(saved.id); setEditId(profiles.find(p => p.id !== saved.id)!.id); toast(`Deleted “${saved.name}”`) }}><Trash2 size={15} /></Button><Tooltip.Content><p>Delete</p></Tooltip.Content></Tooltip>
      </div>
      <Field label="Profile name" value={d.name} onChange={v => up('name', v)} mono={false} />
      <Field label="Source (file server share)" value={d.source} onChange={v => up('source', v)} desc="The game folder name is appended per title." />
      <Field label="Destination on client PC" value={d.destRoot} onChange={v => up('destRoot', v)} />
      <Field label="Batch file run by the agent" value={d.batchFile} onChange={v => up('batchFile', v)} />
      <Field label="File pattern" value={d.filePattern} onChange={v => up('filePattern', v)} />
      <Separator />
      <div className="eyebrow">Options</div>
      <div className="grid gap-2.5">
        <Flag label="/MIR" desc="Mirror source (also deletes extras at destination)" on={d.mir} set={v => up('mir', v)} />
        <Flag label="/Z" desc="Restartable mode, resumes after a network drop" on={d.z} set={v => up('z', v)} />
        <Flag label="/NP" desc="No per-file percentage in the log" on={d.np} set={v => up('np', v)} />
        <Flag label="/NFL" desc="Don’t log file names" on={d.nfl} set={v => up('nfl', v)} />
        <Flag label="/NDL" desc="Don’t log directory names" on={d.ndl} set={v => up('ndl', v)} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Num label="/MT threads" value={d.mt} onChange={v => up('mt', Math.min(128, Math.max(1, v)))} min={1} max={128} />
        <Num label="/R retries" value={d.retries} onChange={v => up('retries', v)} max={100} />
        <Num label="/W wait (s)" value={d.wait} onChange={v => up('wait', v)} max={600} />
      </div>
      <Field label="/XD exclude directories" value={d.xd} onChange={v => up('xd', v)} desc="Space-separated" placeholder="Logs .tmp" />
      <Field label="/XF exclude files" value={d.xf} onChange={v => up('xf', v)} desc="Space-separated patterns" placeholder="*.log *.tmp" />
      <Field label="/LOG+ file" value={d.log} onChange={v => up('log', v)} />
      <Field label="Extra arguments" value={d.extra} onChange={v => up('extra', v)} desc="Appended as written, e.g. /COPY:DAT /DCOPY:T /IPG:10" />
      <div className="flex gap-2">
        <Button className="flex-1" isDisabled={!dirty || !d.name.trim()} onPress={() => { useStore.getState().saveProfile(d); toast.success('Profile saved', { description: d.name }) }}><Save size={15} />Save profile</Button>
        <Button variant="tertiary" isDisabled={!dirty} onPress={() => setD(saved)}><RotateCcw size={15} />Revert</Button>
      </div>
      <Separator />
      <div className="flex items-end justify-between gap-2">
        <Select value={g.id} onChange={v => setPreviewGame(String(v))} variant="secondary" aria-label="Preview game" className="w-48"><Label>Preview for</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{games.map(x => <ListBox.Item key={x.id} id={x.id} textValue={x.title}>{x.title}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
        <Button size="sm" variant="tertiary" onPress={() => { navigator.clipboard?.writeText(text); toast.success('Copied to clipboard') }}><Copy size={14} />Copy</Button>
      </div>
      <Tabs selectedKey={tab} onSelectionChange={k => setTab(String(k))}>
        <Tabs.ListContainer><Tabs.List aria-label="Preview"><Tabs.Tab id="cmd">Command<Tabs.Indicator /></Tabs.Tab><Tabs.Tab id="bat">.bat file<Tabs.Indicator /></Tabs.Tab><Tabs.Tab id="api">Kestrel API<Tabs.Indicator /></Tabs.Tab></Tabs.List></Tabs.ListContainer>
        {['cmd', 'bat', 'api'].map(id => <Tabs.Panel key={id} id={id} className="pt-3"><TextArea aria-label="Preview" readOnly variant="secondary" value={text} rows={tab === 'cmd' ? 6 : 12} className="num text-xs leading-relaxed w-full" /></Tabs.Panel>)}
      </Tabs>
      <p className="text-xs text-muted">Preview only. In production the agent executes this file on each client; here nothing leaves the browser.</p>
    </Card>
  )
}

/* ------------------------------ job card ------------------------------ */
function JobCard({ job }: { job: UpdateJob }) {
  const games = useStore(s => s.games); const stations = useStore(s => s.stations); const [open, setOpen] = useState(job.status === 'running')
  const g = games.find(x => x.id === job.gameId)!; const t = job.targets
  const cnt = (s: TargetState) => t.filter(x => x.state === s).length
  const pct = t.reduce((a, x) => a + (x.state === 'done' ? 100 : x.state === 'copying' ? x.progress : x.state === 'failed' ? x.progress : x.state === 'skipped' ? 100 : 0), 0) / Math.max(1, t.length)
  const meta = JOB_META[job.status]
  const speed = t.reduce((a, x) => a + (x.state === 'copying' ? x.speed : 0), 0)
  return (
    <Card className="p-3.5 gap-3" variant="secondary">
      <div className="flex items-center gap-3">
        <GameThumb game={g} size={38} />
        <div className="min-w-0 flex-1"><div className="font-medium truncate">{g.title} <span className="num text-xs text-muted">→ v{g.version}</span></div><div className="text-xs text-muted truncate">{job.mode === 'all' ? 'All at once' : job.mode === 'single' ? 'One by one' : `Batches of ${job.batchSize} · ${job.delaySec}s pause`} · {job.origin} · {ago(job.createdAt)}</div></div>
        <Chip size="sm" variant="soft" color={meta.c}>{meta.l}</Chip>
      </div>
      <ProgressBar aria-label={`${g.title} update progress`} value={pct} color={job.status === 'partial' ? 'warning' : job.status === 'done' ? 'success' : 'accent'} size="sm"><div className="flex justify-between text-xs mb-1"><span className="num text-muted">{cnt('done')} done · {cnt('copying')} copying · {cnt('queued')} queued{cnt('failed') ? ` · ${cnt('failed')} failed` : ''}{cnt('skipped') ? ` · ${cnt('skipped')} skipped` : ''}</span><span className="num">{job.status === 'running' && speed ? `${Math.round(speed)} MB/s · ` : ''}{Math.round(pct)}%</span></div><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" aria-expanded={open} onPress={() => setOpen(o => !o)}>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}Details</Button>
        {job.status === 'running' && <Button size="sm" variant="danger-soft" onPress={() => useStore.getState().cancelJob(job.id)}><Square size={13} />Cancel</Button>}
        {cnt('failed') > 0 && job.status !== 'running' && <Button size="sm" variant="secondary" onPress={() => { useStore.getState().retryFailed(job.id); toast(`Retrying ${cnt('failed')} failed PC${cnt('failed') > 1 ? 's' : ''}`) }}><RotateCcw size={13} />Retry failed</Button>}
      </div>
      {open && (
        <div className="grid gap-3 lg:grid-cols-2">
          <DataTable<JobTarget> label={`${g.title} targets`} rows={t} rowId={x => x.stationId} pageSize={6} minWidth={420} variant="secondary" initialSort={{ id: 'pc', dir: 'ascending' }}
            columns={[
              { id: 'pc', label: 'PC', rowHeader: true, sort: (a, b) => a.stationId.localeCompare(b.stationId, undefined, { numeric: true }), cell: x => <span className="num font-medium">{x.stationId}</span> },
              { id: 'state', label: 'State', sort: (a, b) => a.state.localeCompare(b.state), cell: x => <Chip size="sm" variant="soft" color={STATE_META[x.state].c}>{STATE_META[x.state].l}</Chip> },
              { id: 'prog', label: 'Progress', align: 'end', sort: (a, b) => a.progress - b.progress, cell: x => <span className="num">{Math.round(x.progress)}%{x.state === 'copying' ? ` · ${Math.round(x.speed)} MB/s` : ''}</span> },
              { id: 'code', label: 'Exit', align: 'end', cell: x => x.exitCode === undefined ? <span className="text-muted">—</span> : <Tooltip delay={200}><span className={`num ${x.exitCode >= 8 ? 'text-danger' : 'text-success'}`}>{x.exitCode}</span><Tooltip.Content><p>{ROBOCOPY_CODES[x.exitCode] ?? 'See robocopy docs'}</p></Tooltip.Content></Tooltip> },
            ]} />
          <ScrollShadow className="max-h-64 rounded-xl bg-background border border-separator p-2.5" aria-label="Job log"><pre className="num text-[11px] leading-relaxed whitespace-pre-wrap break-words text-muted">{job.log.slice(-60).join('\n')}{stations.length ? '' : ''}</pre></ScrollShadow>
        </div>
      )}
    </Card>
  )
}

/* ------------------------------- the tab ------------------------------- */
export function UpdatesTab() {
  const games = useStore(s => s.games); const stations = useStore(s => s.stations); const profiles = useStore(s => s.profiles); const jobs = useStore(s => s.jobs); const settings = useStore(s => s.settings)
  const [selGames, setSelGames] = useState<Set<string>>(() => new Set(games.filter(g => stations.some(s => isOutdated(s, g))).map(g => g.id)))
  const [target, setTarget] = useState<'behind' | 'online' | 'pick'>('behind'); const [picked, setPicked] = useState<Selection>(new Set())
  const [mode, setMode] = useState<JobMode>('batch'); const [batch, setBatch] = useState(4); const [delay, setDelay] = useState(5); const [skip, setSkip] = useState(settings.skipBusyDefault); const [profile, setProfile] = useState('auto')
  const [editId, setEditId] = useState(profiles[0].id); const [previewGame, setPreviewGame] = useState(games[0].id)
  const chosen = games.filter(g => selGames.has(g.id))
  const needs = (s: Station) => chosen.some(g => isOutdated(s, g) || isMissing(s, g))
  const targets = useMemo(() => {
    if (target === 'online') return stations.filter(s => s.status !== 'offline')
    if (target === 'behind') return stations.filter(s => s.status !== 'offline' && needs(s))
    const ids = picked === 'all' ? stations.map(s => s.id) : [...picked].map(String); return stations.filter(s => ids.includes(s.id))
  }, [target, stations, picked, selGames]) // eslint-disable-line react-hooks/exhaustive-deps
  const conc = mode === 'all' ? Math.min(targets.length, settings.maxConcurrent) : mode === 'single' ? 1 : batch
  const perPc = Math.min(120, settings.linkMBps / Math.max(1, conc))
  const secs = chosen.length && targets.length ? chosen.reduce((t, g) => { const waves = Math.ceil(targets.length / Math.max(1, conc)); return t + waves * ((g.sizeGb * 1024 * 0.12) / perPc) + Math.max(0, waves - 1) * (mode === 'all' ? 0 : delay) }, 0) : 0
  const busy = targets.filter(s => s.status === 'in-session').length
  const toggleGame = (id: string, on: boolean) => setSelGames(p => { const n = new Set(p); on ? n.add(id) : n.delete(id); return n })
  const push = () => {
    const n = pushQuick({ stationIds: targets.map(t => t.id), gameIds: chosen.map(g => g.id), mode, batchSize: batch, delaySec: delay, skipBusy: skip, profileId: profile === 'auto' ? undefined : profile, origin: 'Updates tab' })
    if (!n) toast.warning('Nothing to push')
  }
  const running = jobs.filter(j => j.status === 'running').length
  const pickRows = stations.slice().sort(byName)

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px] items-start">
      <div className="flex flex-col gap-4 min-w-0">
        <Card className="p-4 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3"><span className="size-9 rounded-lg bg-default grid place-items-center"><Server size={17} /></span><div><Card.Title>Kestrel update server</Card.Title><Card.Description className="num">{settings.kestrelUrl}:{settings.kestrelPort} · /api/updates</Card.Description></div></div>
            <div className="flex items-center gap-2"><Chip size="sm" variant="soft" color="success"><span className="size-1.5 rounded-full bg-success" />Running (simulated)</Chip>
              <Button size="sm" variant="tertiary" onPress={() => toast.success('Kestrel responded 200 OK', { description: `${settings.kestrelUrl}:${settings.kestrelPort}/health · 14 ms (simulated)` })}><Zap size={14} />Test connection</Button></div>
          </div>
          <p className="text-xs text-muted">This demo runs entirely in your browser. Pushes are simulated; the same plan would be POSTed to your Kestrel service, which tells each client agent to run the robocopy batch file.</p>
        </Card>

        <Card className="p-4 gap-4">
          <div><Card.Title>New update push</Card.Title><Card.Description>Choose games, choose PCs, choose how fast to roll out.</Card.Description></div>
          <fieldset className="flex flex-col gap-2"><legend className="eyebrow mb-1 flex items-center justify-between w-full"><span>1 · Games</span>
            <span className="flex gap-1"><Button size="sm" variant="ghost" onPress={() => setSelGames(new Set(games.filter(g => stations.some(s => isOutdated(s, g))).map(g => g.id)))}>Outdated</Button><Button size="sm" variant="ghost" onPress={() => setSelGames(new Set(games.map(g => g.id)))}>All</Button><Button size="sm" variant="ghost" onPress={() => setSelGames(new Set())}>None</Button></span></legend>
            <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {games.map(g => { const n = stations.filter(s => isOutdated(s, g) || isMissing(s, g)).length; return (
                <label key={g.id} className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 cursor-pointer transition-colors ${selGames.has(g.id) ? 'border-accent/50 bg-accent/[0.06]' : 'border-separator hover:bg-default/60'}`}>
                  <Checkbox isSelected={selGames.has(g.id)} onChange={v => toggleGame(g.id, v)} aria-label={g.title}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control></Checkbox.Content></Checkbox>
                  <GameThumb game={g} size={26} /><div className="min-w-0 flex-1"><div className="text-sm truncate">{g.title}</div><div className="num text-[11px] text-muted">v{g.version}</div></div>
                  {n > 0 ? <Chip size="sm" variant="soft" color="warning">{n}</Chip> : <Chip size="sm" variant="soft" color="success">✓</Chip>}
                </label>) })}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2"><legend className="eyebrow mb-1">2 · Target PCs</legend>
            <ToggleButtonGroup aria-label="Targets" selectionMode="single" disallowEmptySelection selectedKeys={new Set([target])} onSelectionChange={k => { const v = [...k][0] as typeof target; if (v) setTarget(v) }} className="self-start max-w-full overflow-x-auto">
              <ToggleButton id="behind">Needing the update</ToggleButton><ToggleButton id="online"><ToggleButtonGroup.Separator />All online</ToggleButton><ToggleButton id="pick"><ToggleButtonGroup.Separator />Pick PCs…</ToggleButton>
            </ToggleButtonGroup>
            {target === 'pick' && (
              <DataTable<Station> label="Pick PCs" rows={pickRows} rowId={s => s.id} pageSize={8} minWidth={520} selectable selected={picked} onSelectionChange={setPicked} variant="secondary"
                columns={[
                  { id: 'name', label: 'PC', rowHeader: true, sort: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), cell: s => <span className="num font-medium">{s.name}</span> },
                  { id: 'zone', label: 'Zone', sort: (a, b) => a.zone.localeCompare(b.zone), cell: s => s.zone },
                  { id: 'status', label: 'Status', cell: s => <StatusChip status={s.status} /> },
                  { id: 'need', label: 'Needs update', align: 'end', sort: (a, b) => chosen.filter(g => isOutdated(b, g) || isMissing(b, g)).length - chosen.filter(g => isOutdated(a, g) || isMissing(a, g)).length, cell: s => { const n = chosen.filter(g => isOutdated(s, g) || isMissing(s, g)).length; return n ? <Chip size="sm" variant="soft" color="warning">{n} game{n > 1 ? 's' : ''}</Chip> : <span className="text-muted text-xs">in sync</span> } },
                ]} />)}
          </fieldset>

          <fieldset className="flex flex-col gap-2.5"><legend className="eyebrow mb-1">3 · Rollout</legend>
            <ToggleButtonGroup aria-label="Rollout mode" selectionMode="single" disallowEmptySelection selectedKeys={new Set([mode])} onSelectionChange={k => { const v = [...k][0] as JobMode; if (v) setMode(v) }} className="self-start">
              <ToggleButton id="all">All at once</ToggleButton><ToggleButton id="batch"><ToggleButtonGroup.Separator />In batches</ToggleButton><ToggleButton id="single"><ToggleButtonGroup.Separator />One by one</ToggleButton>
            </ToggleButtonGroup>
            <div className="grid gap-3 sm:grid-cols-3">
              {mode === 'batch' && <><Num label="PCs per batch" value={batch} onChange={v => setBatch(Math.max(1, v))} min={1} max={24} /><Num label="Pause between batches (s)" value={delay} onChange={setDelay} max={600} /></>}
              <Select value={profile} onChange={v => setProfile(String(v))} variant="secondary" fullWidth aria-label="Profile" className={mode === 'batch' ? '' : 'sm:col-span-2'}><Label>Robocopy profile</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox><ListBox.Item id="auto" textValue="Auto">Auto — by launcher<ListBox.ItemIndicator /></ListBox.Item>{profiles.map(p => <ListBox.Item key={p.id} id={p.id} textValue={p.name}>{p.name}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
            </div>
            <Switch isSelected={skip} onChange={setSkip}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Skip PCs that are in a session</Label><Description>{busy ? `${busy} of ${targets.length} target PCs are in a session right now.` : 'No target PC is in a session right now.'}</Description></Switch.Content></Switch>
          </fieldset>

          {chosen.length > 0 && profile === 'auto' && <p className="text-xs text-muted">Profiles used: {[...new Set(chosen.map(g => profileFor(g, profiles).name))].join(', ')}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-default/60 px-3.5 py-3">
            <div className="text-sm"><b className="num">{chosen.length}</b> game{chosen.length === 1 ? '' : 's'} → <b className="num">{targets.length}</b> PC{targets.length === 1 ? '' : 's'}{secs > 0 && <span className="text-muted"> · est. <span className="num">{secs < 90 ? `${Math.round(secs)} s` : `${Math.round(secs / 60)} min`}</span> at ~<span className="num">{Math.round(perPc)} MB/s</span> per PC</span>}</div>
            <Button size="lg" isDisabled={!chosen.length || !targets.length} onPress={push}><Play size={16} />Push {chosen.length > 1 ? `${chosen.length} updates` : 'update'}</Button>
          </div>
          {target === 'behind' && chosen.length > 0 && targets.length === 0 && <Alert status="success"><Alert.Indicator /><Alert.Content><Alert.Title>Every online PC is already up to date for these games.</Alert.Title></Alert.Content></Alert>}
        </Card>

        <Card className="p-4 gap-3">
          <div className="flex items-center justify-between gap-2"><div><Card.Title>Push history</Card.Title><Card.Description>{running ? `${running} job${running > 1 ? 's' : ''} running` : jobs.length ? 'No jobs running' : 'Nothing pushed yet'}</Card.Description></div>
            {jobs.some(j => j.status !== 'running') && <Button size="sm" variant="tertiary" onPress={() => useStore.getState().clearFinishedJobs()}><Trash2 size={14} />Clear finished</Button>}</div>
          {jobs.length === 0 ? <div className="text-sm text-muted text-center py-8">Pushes you start here, from the floor map or from a PC’s right-click menu appear in this list with live progress.</div> : <div className="flex flex-col gap-2.5">{jobs.map(j => <JobCard key={j.id} job={j} />)}</div>}
        </Card>
      </div>
      <RobocopyEditor editId={editId} setEditId={setEditId} previewGame={previewGame} setPreviewGame={setPreviewGame} />
    </div>
  )
}
