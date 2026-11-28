import { useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from 'react'
import { create } from 'zustand'
import { Button, Checkbox, Chip, Description, Drawer, Dropdown, Label, ListBox, Meter, Modal, NumberField, Select, Separator, Switch, ToggleButton, ToggleButtonGroup, toast } from '@heroui/react'
import { CloudDownload, Cpu, Eye, Lock, Play, Power, RotateCw, Square, Thermometer, Zap, CalendarClock, Download } from 'lucide-react'
import { activeJobFor, hm, isMissing, isOutdated, sessionMinutes, cur, useStore } from '@/store/useStore'
import { pushQuick } from '@/lib/actions'
import { profileFor } from '@/lib/robocopy'
import { StatusChip, GameThumb } from './common'
import type { JobMode } from '@/store/types'

/* ------------------------------------------------------------------ */
/* Right-click / long-press context menu                               */
/* ------------------------------------------------------------------ */
export const useMenu = create<{ m: { id: string; x: number; y: number } | null; open: (id: string, x: number, y: number) => void; close: () => void }>(set => ({
  m: null, open: (id, x, y) => set({ m: { id, x, y } }), close: () => set({ m: null }),
}))

export function menuHandlers(id: string) {
  let t: ReturnType<typeof setTimeout> | undefined
  return {
    onContextMenu: (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); useMenu.getState().open(id, e.clientX, e.clientY) },
    onTouchStart: (e: TouchEvent) => { const p = e.touches[0]; t = setTimeout(() => useMenu.getState().open(id, p.clientX, p.clientY), 520) },
    onTouchEnd: () => clearTimeout(t), onTouchMove: () => clearTimeout(t),
  }
}

export function StationMenuHost() {
  const m = useMenu(s => s.m); const close = useMenu(s => s.close)
  const st = useStore(s => s.stations.find(x => x.id === m?.id))
  const games = useStore(s => s.games); const jobs = useStore(s => s.jobs)
  const outdated = st ? games.filter(g => isOutdated(st, g)) : []
  const missing = st ? games.filter(g => isMissing(st, g)) : []
  const busy = st ? activeJobFor(jobs, st.id) : null
  const S = useStore.getState

  const act = (key: import("react").Key) => {
    if (!st) return
    const k = String(key)
    if (k === 'open') useStore.setState({ drawerId: st.id })
    else if (k === 'start') S().startSession(st.id, 'Walk-in') , toast.success(`Session started on ${st.name}`)
    else if (k === 'end') { const t = S().endSession(st.id); toast.success(`Session ended on ${st.name}`, { description: `Charged ${cur(t, S().settings.currency)}` }) }
    else if (k === 'cancel-res') S().cancelReservation(st.id)
    else if (['wake', 'restart', 'shutdown', 'lock'].includes(k)) { S().powerAction(st.id, k as 'wake'); toast(`${k === 'wake' ? 'Wake-on-LAN' : k[0].toUpperCase() + k.slice(1)} sent to ${st.name}`, { description: 'Simulated — no real PC was contacted' }) }
    else if (k === 'push-all') pushQuick({ stationIds: [st.id], gameIds: outdated.map(g => g.id), origin: `${st.name} context menu`, mode: 'single' })
    else if (k === 'push-dialog') useStore.setState({ pushDialog: { stationIds: [st.id] } })
    else if (k.startsWith('push:')) pushQuick({ stationIds: [st.id], gameIds: [k.slice(5)], origin: `${st.name} context menu`, mode: 'single' })
  }

  return (
    <Dropdown isOpen={!!m} onOpenChange={o => { if (!o) close() }}>
      <Button aria-label="Station actions" className="fixed size-px min-w-0 p-0 opacity-0 pointer-events-none" style={{ left: m?.x ?? -9, top: m?.y ?? -9 }} />
      <Dropdown.Popover placement="bottom start" className="min-w-[240px]">
        {st && (
          <Dropdown.Menu aria-label={`${st.name} actions`} onAction={act}>
            <Dropdown.Section>
              <Dropdown.Item id="open" textValue="Open station panel"><Eye size={15} className="text-muted" /><Label>Open {st.name}</Label></Dropdown.Item>
              {st.status === 'in-session' ? <Dropdown.Item id="end" textValue="End session"><Square size={15} className="text-muted" /><Label>End session</Label></Dropdown.Item>
                : st.status === 'reserved' ? <Dropdown.Item id="cancel-res" textValue="Cancel reservation"><CalendarClock size={15} className="text-muted" /><Label>Cancel reservation</Label></Dropdown.Item>
                  : st.status === 'available' ? <Dropdown.Item id="start" textValue="Start session"><Play size={15} className="text-muted" /><Label>Start walk-in session</Label></Dropdown.Item> : null}
            </Dropdown.Section>
            <Separator />
            <Dropdown.Section>
              <Dropdown.SubmenuTrigger>
                <Dropdown.Item id="push" textValue="Push game update" isDisabled={st.status === 'offline'}>
                  <CloudDownload size={15} className="text-accent" /><Label>Push game update</Label>
                  {outdated.length > 0 && <Chip size="sm" color="warning" variant="soft" className="ms-auto">{outdated.length}</Chip>}
                  <Dropdown.SubmenuIndicator />
                </Dropdown.Item>
                <Dropdown.Popover className="min-w-[260px]">
                  <Dropdown.Menu aria-label="Games" onAction={act}>
                    {outdated.length > 0 ? <Dropdown.Item id="push-all" textValue="Update all outdated"><Download size={15} className="text-accent" /><Label>Update all outdated ({outdated.length})</Label></Dropdown.Item> : null}
                    {[...outdated, ...missing].map(g => (
                      <Dropdown.Item key={g.id} id={`push:${g.id}`} textValue={g.title}>
                        <Label>{g.title}</Label>
                        <Description>{st.games[g.id] ? `${st.games[g.id]} → ${g.version}` : `Not installed → ${g.version}`}</Description>
                      </Dropdown.Item>
                    ))}
                    <Dropdown.Item id="push-dialog" textValue="Choose games…"><Label>Choose games & options…</Label></Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown.Popover>
              </Dropdown.SubmenuTrigger>
              {busy && <Dropdown.Item id="busy" isDisabled textValue="Update running"><Label>Update running · {Math.round(busy.target.progress)}%</Label></Dropdown.Item>}
            </Dropdown.Section>
            <Separator />
            <Dropdown.Section>
              {st.status === 'offline' ? <Dropdown.Item id="wake" textValue="Wake"><Zap size={15} className="text-muted" /><Label>Wake-on-LAN</Label></Dropdown.Item> : (
                <>
                  <Dropdown.Item id="lock" textValue="Lock screen"><Lock size={15} className="text-muted" /><Label>Lock screen</Label></Dropdown.Item>
                  <Dropdown.Item id="restart" textValue="Restart"><RotateCw size={15} className="text-muted" /><Label>Restart</Label></Dropdown.Item>
                  <Dropdown.Item id="shutdown" textValue="Shut down" variant="danger"><Power size={15} /><Label>Shut down</Label></Dropdown.Item>
                </>
              )}
            </Dropdown.Section>
          </Dropdown.Menu>
        )}
      </Dropdown.Popover>
    </Dropdown>
  )
}

/* ------------------------------------------------------------------ */
/* Station drawer                                                      */
/* ------------------------------------------------------------------ */
export function StationDrawer() {
  const id = useStore(s => s.drawerId); const st = useStore(s => s.stations.find(x => x.id === id))
  const games = useStore(s => s.games); const members = useStore(s => s.members); const jobs = useStore(s => s.jobs); const currency = useStore(s => s.settings.currency)
  const [who, setWho] = useState<string | null>(null)
  const close = (o: boolean) => { if (!o) useStore.setState({ drawerId: null }) }
  const S = useStore.getState
  const outdated = st ? games.filter(g => isOutdated(st, g)) : []
  const mins = st ? sessionMinutes(st) : 0
  return (
    <Drawer.Backdrop isOpen={!!st} onOpenChange={close}>
      <Drawer.Content placement="right">
        <Drawer.Dialog className="w-full sm:w-[440px]">
          {st && (<>
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <div className="flex items-center gap-2 flex-wrap"><Drawer.Heading>{st.name}</Drawer.Heading><StatusChip status={st.status} /></div>
              <p className="text-xs text-muted num mt-0.5">{st.zone} · {st.ip} · {currency}{st.rate.toFixed(2)}/h</p>
            </Drawer.Header>
            <Drawer.Body className="flex flex-col gap-5">
              <section aria-label="Session" className="panel p-3.5 flex flex-col gap-3">
                {st.status === 'in-session' ? (<>
                  <div className="flex items-center justify-between"><div><div className="eyebrow">Player</div><div className="font-medium">{st.member}</div></div><div className="text-end"><div className="eyebrow">Elapsed</div><div className="num font-medium">{hm(mins)}</div></div></div>
                  <div className="flex items-center justify-between text-sm"><span className="text-muted">Running charge</span><span className="num">{cur(st.rate * mins / 60, currency)}</span></div>
                  <Button variant="danger-soft" onPress={() => { const t = S().endSession(st.id); toast.success(`Session ended on ${st.name}`, { description: `Charged ${cur(t, currency)}` }) }}><Square size={15} />End session</Button>
                </>) : st.status === 'available' || st.status === 'reserved' ? (<>
                  {st.status === 'reserved' && <div className="text-sm"><span className="text-muted">Reserved for</span> <b>{st.reservedFor}</b> <span className="num text-muted">at {st.reservedAt}</span></div>}
                  <Select aria-label="Member" placeholder="Walk-in guest" value={who} onChange={v => setWho(v as string | null)} variant="secondary">
                    <Label>Start session for</Label>
                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                    <Select.Popover><ListBox>
                      <ListBox.Item id="walkin" textValue="Walk-in guest">Walk-in guest<ListBox.ItemIndicator /></ListBox.Item>
                      {members.filter(m => m.status === 'active').slice(0, 30).map(m => <ListBox.Item key={m.id} id={m.handle} textValue={m.name}>{m.name} <span className="text-muted">@{m.handle}</span><ListBox.ItemIndicator /></ListBox.Item>)}
                    </ListBox></Select.Popover>
                  </Select>
                  <div className="flex gap-2">
                    <Button className="flex-1" onPress={() => { S().startSession(st.id, !who || who === 'walkin' ? 'Walk-in' : who); toast.success(`Session started on ${st.name}`) }}><Play size={15} />Start session</Button>
                    {st.status === 'reserved' && <Button variant="tertiary" onPress={() => S().cancelReservation(st.id)}>Cancel booking</Button>}
                  </div>
                </>) : <p className="text-sm text-muted">{st.status === 'offline' ? 'This PC is offline. Wake it to start a session.' : 'Under maintenance — sessions are disabled.'}</p>}
              </section>

              <section aria-label="Telemetry" className="grid grid-cols-3 gap-3">
                {[{ l: 'CPU', v: st.cpu, I: Cpu, u: '%' }, { l: 'GPU', v: st.gpu, I: Zap, u: '%' }, { l: 'Temp', v: st.temp, I: Thermometer, u: '°C' }].map(m => (
                  <Meter key={m.l} aria-label={m.l} value={m.v} maxValue={m.l === 'Temp' ? 100 : 100} color={m.v > (m.l === 'Temp' ? 75 : 85) ? 'danger' : m.v > (m.l === 'Temp' ? 65 : 65) ? 'warning' : 'success'} className="gap-1.5">
                    <div className="flex items-center justify-between text-xs text-muted"><span className="flex items-center gap-1"><m.I size={12} />{m.l}</span><span className="num text-foreground">{st.status === 'offline' ? '—' : `${m.v}${m.u}`}</span></div>
                    <Meter.Track><Meter.Fill /></Meter.Track>
                  </Meter>
                ))}
              </section>

              <section aria-label="Hardware" className="text-sm grid grid-cols-2 gap-x-4 gap-y-1.5">
                {Object.entries(st.spec).map(([k, v]) => <div key={k} className="flex flex-col"><span className="eyebrow">{k}</span><span>{v}</span></div>)}
              </section>

              <section aria-label="Installed games" className="flex flex-col gap-2">
                <div className="flex items-center justify-between"><h3 className="font-medium">Game library</h3>{outdated.length > 0 && <Button size="sm" onPress={() => pushQuick({ stationIds: [st.id], gameIds: outdated.map(g => g.id), origin: `${st.name} panel`, mode: 'single' })}><CloudDownload size={14} />Update {outdated.length} outdated</Button>}</div>
                <ul className="flex flex-col divide-y divide-separator rounded-xl border border-separator overflow-hidden">
                  {games.map(g => {
                    const v = st.games[g.id]; const job = activeJobFor(jobs, st.id); const t = job && job.job.gameId === g.id ? job.target : null
                    return (
                      <li key={g.id} className="flex items-center gap-3 px-3 py-2">
                        <GameThumb game={g} size={30} />
                        <div className="min-w-0 flex-1"><div className="text-sm font-medium truncate">{g.title}</div><div className="num text-[11px] text-muted truncate">{v ? `v${v}` : 'not installed'}{v && v !== g.version ? ` → v${g.version}` : ''}</div></div>
                        {t ? <Chip size="sm" color="accent" variant="soft"><span className="num">{Math.round(t.progress)}%</span></Chip>
                          : !v ? <Button size="sm" variant="tertiary" isDisabled={st.status === 'offline'} onPress={() => pushQuick({ stationIds: [st.id], gameIds: [g.id], origin: `${st.name} panel`, mode: 'single' })}>Install</Button>
                            : v !== g.version ? <Button size="sm" variant="secondary" isDisabled={st.status === 'offline'} onPress={() => pushQuick({ stationIds: [st.id], gameIds: [g.id], origin: `${st.name} panel`, mode: 'single' })}>Update</Button>
                              : <Chip size="sm" color="success" variant="soft">Current</Chip>}
                      </li>
                    )
                  })}
                </ul>
              </section>
            </Drawer.Body>
            <Drawer.Footer className="flex-wrap">
              {st.status === 'offline' ? <Button variant="secondary" onPress={() => { S().powerAction(st.id, 'wake'); toast('Wake-on-LAN sent (simulated)') }}><Zap size={15} />Wake</Button> : (<>
                <Button variant="tertiary" onPress={() => { S().powerAction(st.id, 'lock'); toast('Screen locked (simulated)') }}><Lock size={15} />Lock</Button>
                <Button variant="tertiary" onPress={() => { S().powerAction(st.id, 'restart'); toast('Restart sent (simulated)') }}><RotateCw size={15} />Restart</Button>
                <Button variant="danger-soft" onPress={() => { S().powerAction(st.id, 'shutdown'); toast('Shutdown sent (simulated)') }}><Power size={15} />Shut down</Button>
              </>)}
            </Drawer.Footer>
          </>)}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}

/* ------------------------------------------------------------------ */
/* Push dialog (from the context menu "Choose games…" and Games page)  */
/* ------------------------------------------------------------------ */
export function PushDialog() {
  const d = useStore(s => s.pushDialog); const games = useStore(s => s.games); const stations = useStore(s => s.stations); const profiles = useStore(s => s.profiles); const settings = useStore(s => s.settings)
  const [sel, setSel] = useState<Set<string>>(new Set()); const [profile, setProfile] = useState<string>('auto')
  const [mode, setMode] = useState<JobMode>('batch'); const [batch, setBatch] = useState(4); const [delay, setDelay] = useState(5); const [skip, setSkip] = useState(false)
  const targets = useMemo(() => stations.filter(s => d?.stationIds.includes(s.id)), [d, stations])
  const seeded = useRef<string>('')
  useEffect(() => {
    if (!d) { seeded.current = ''; return }
    const key = d.stationIds.join(',') + (d.gameId ?? '')
    if (seeded.current === key) return; seeded.current = key
    setSel(new Set(d.gameId ? [d.gameId] : games.filter(g => targets.some(t => isOutdated(t, g) || isMissing(t, g))).map(g => g.id)))
    setMode(d.stationIds.length > 1 ? 'batch' : 'single'); setSkip(settings.skipBusyDefault); setProfile('auto')
  }, [d, games, targets, settings.skipBusyDefault])
  const close = (o: boolean) => { if (!o) useStore.setState({ pushDialog: null }) }
  const toggle = (id: string, on: boolean) => setSel(p => { const n = new Set(p); on ? n.add(id) : n.delete(id); return n })
  const needs = (gid: string) => targets.filter(t => { const g = games.find(x => x.id === gid)!; return isOutdated(t, g) || isMissing(t, g) }).length
  const go = () => {
    const n = pushQuick({ stationIds: targets.map(t => t.id), gameIds: [...sel], mode, batchSize: batch, delaySec: delay, skipBusy: skip, profileId: profile === 'auto' ? undefined : profile, origin: targets.length === 1 ? `${targets[0].name} dialog` : `${targets.length} PCs dialog` })
    useStore.setState({ pushDialog: null }); return n
  }
  return (
    <Modal.Backdrop isOpen={!!d} onOpenChange={close}>
      <Modal.Container size="md" scroll="inside">
        <Modal.Dialog>
          <Modal.CloseTrigger />
          <Modal.Header><Modal.Heading>Push game update</Modal.Heading><p className="text-sm text-muted">{targets.length} PC{targets.length === 1 ? '' : 's'}: <span className="num">{targets.slice(0, 5).map(t => t.id).join(', ')}{targets.length > 5 ? `, +${targets.length - 5}` : ''}</span></p></Modal.Header>
          <Modal.Body className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-1.5"><legend className="eyebrow mb-1">Games</legend>
              <div className="max-h-52 overflow-auto scroll-thin flex flex-col rounded-xl border border-separator divide-y divide-separator">
                {games.map(g => (
                  <div key={g.id} className="flex items-center gap-3 px-3 py-2">
                    <Checkbox isSelected={sel.has(g.id)} onChange={v => toggle(g.id, v)} aria-label={g.title}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control></Checkbox.Content></Checkbox>
                    <GameThumb game={g} size={26} /><div className="flex-1 min-w-0 text-sm truncate">{g.title} <span className="num text-xs text-muted">v{g.version}</span></div>
                    {needs(g.id) > 0 ? <Chip size="sm" color="warning" variant="soft">{needs(g.id)} behind</Chip> : <Chip size="sm" color="success" variant="soft">in sync</Chip>}
                  </div>
                ))}
              </div>
            </fieldset>
            <Select value={profile} onChange={v => setProfile(String(v))} variant="secondary" fullWidth aria-label="Robocopy profile">
              <Label>Robocopy profile</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover><ListBox>
                <ListBox.Item id="auto" textValue="Auto by launcher">Auto — match each game’s launcher<ListBox.ItemIndicator /></ListBox.Item>
                {profiles.map(p => <ListBox.Item key={p.id} id={p.id} textValue={p.name}>{p.name}<ListBox.ItemIndicator /></ListBox.Item>)}
              </ListBox></Select.Popover>
            </Select>
            <div className="flex flex-col gap-2"><span className="eyebrow">Delivery</span>
              <ToggleButtonGroup aria-label="Delivery mode" selectionMode="single" disallowEmptySelection selectedKeys={new Set([mode])} onSelectionChange={k => { const v = [...k][0] as JobMode; if (v) setMode(v) }} fullWidth>
                <ToggleButton id="all">All at once</ToggleButton>
                <ToggleButton id="batch"><ToggleButtonGroup.Separator />Batches</ToggleButton>
                <ToggleButton id="single"><ToggleButtonGroup.Separator />One by one</ToggleButton>
              </ToggleButtonGroup>
              {mode === 'batch' && (
                <div className="grid grid-cols-2 gap-3">
                  <NumberField value={batch} onChange={v => setBatch(Math.max(1, v || 1))} minValue={1} maxValue={24} variant="secondary"><Label>PCs per batch</Label><NumberField.Group><NumberField.DecrementButton /><NumberField.Input /><NumberField.IncrementButton /></NumberField.Group></NumberField>
                  <NumberField value={delay} onChange={v => setDelay(Math.max(0, v || 0))} minValue={0} maxValue={600} variant="secondary"><Label>Pause between (s)</Label><NumberField.Group><NumberField.DecrementButton /><NumberField.Input /><NumberField.IncrementButton /></NumberField.Group></NumberField>
                </div>
              )}
            </div>
            <Switch isSelected={skip} onChange={setSkip}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Skip PCs in a session</Label><Description>Players keep playing; those PCs stay on their current version.</Description></Switch.Content></Switch>
            <p className="text-xs text-muted">Simulated: no files are copied. In production the dashboard POSTs this plan to the Kestrel update server, which runs your robocopy .bat on each client.</p>
          </Modal.Body>
          <Modal.Footer><Button slot="close" variant="secondary">Cancel</Button><Button isDisabled={!sel.size || !targets.length} onPress={go}><CloudDownload size={15} />Push {sel.size} update{sel.size === 1 ? '' : 's'}</Button></Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
export { profileFor }
