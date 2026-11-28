import { useMemo, useState } from 'react'
import { Button, Card, Chip, Input, Label, ListBox, Meter, Modal, NumberField, Popover, Select, TextField, ToggleButton, ToggleButtonGroup, toast } from '@heroui/react'
import { CalendarPlus, CalendarDays, Play, Trophy, UserPlus, Users, Flag } from 'lucide-react'
import { PageHeader, StatTile, GameThumb, dateShort, timeShort } from '@/components/common'
import { cur, useStore } from '@/store/useStore'
import type { LoungeEvent } from '@/store/types'

const ST = { upcoming: { l: 'Upcoming', c: 'accent' }, live: { l: 'Live now', c: 'danger' }, completed: { l: 'Completed', c: 'default' } } as const

function Register({ ev }: { ev: LoungeEvent }) {
  const members = useStore(s => s.members); const [who, setWho] = useState<string | null>(null)
  const avail = members.filter(m => m.status === 'active' && !ev.registered.includes(m.id))
  const full = ev.registered.length >= ev.slots
  return (
    <Popover>
      <Button size="sm" variant="secondary" isDisabled={full || ev.status === 'completed'}><UserPlus size={14} />{full ? 'Full' : 'Register'}</Button>
      <Popover.Content placement="bottom end" className="w-72"><Popover.Dialog>
        <Popover.Heading>Register a player</Popover.Heading>
        <div className="mt-2 flex flex-col gap-3">
          <Select value={who} onChange={v => setWho(v as string)} placeholder="Choose member" variant="secondary" fullWidth aria-label="Member"><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{avail.map(m => <ListBox.Item key={m.id} id={m.id} textValue={m.name}>{m.name} <span className="text-muted">@{m.handle}</span><ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
          <Button slot="close" isDisabled={!who} onPress={() => { useStore.getState().registerForEvent(ev.id, who!); const m = members.find(x => x.id === who); toast.success(`${m?.name} registered`, { description: ev.fee ? `Entry fee ${cur(ev.fee)} recorded in the ledger` : ev.name }); setWho(null) }}>Register{ev.fee ? ` · ${cur(ev.fee)}` : ''}</Button>
        </div>
      </Popover.Dialog></Popover.Content>
    </Popover>
  )
}

function CreateEvent({ open, onClose }: { open: boolean; onClose: () => void }) {
  const games = useStore(s => s.games)
  const [name, setName] = useState(''); const [game, setGame] = useState('cs2'); const [date, setDate] = useState(() => new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 16))
  const [fee, setFee] = useState(10); const [prize, setPrize] = useState(200); const [slots, setSlots] = useState(16); const [format, setFormat] = useState('Single elimination')
  const ok = name.trim().length > 2 && !!date
  return (
    <Modal.Backdrop isOpen={open} onOpenChange={o => !o && onClose()}>
      <Modal.Container size="sm" scroll="inside"><Modal.Dialog><Modal.CloseTrigger />
        <Modal.Header><Modal.Icon className="bg-accent/15 text-accent"><CalendarPlus size={20} /></Modal.Icon><Modal.Heading>Create event</Modal.Heading></Modal.Header>
        <Modal.Body className="flex flex-col gap-3">
          <TextField value={name} onChange={setName} isRequired><Label>Event name</Label><Input variant="secondary" placeholder="e.g. Sunday VALORANT Cup" autoFocus /></TextField>
          <Select value={game} onChange={v => setGame(String(v))} variant="secondary" fullWidth aria-label="Game"><Label>Game</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{games.map(g => <ListBox.Item key={g.id} id={g.id} textValue={g.title}>{g.title}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
          <TextField value={date} onChange={setDate} type="datetime-local"><Label>Starts</Label><Input variant="secondary" /></TextField>
          <div className="grid grid-cols-3 gap-3">
            {([['Entry fee', fee, setFee], ['Prize pool', prize, setPrize], ['Slots', slots, setSlots]] as const).map(([l, v, set]) => <NumberField key={l} value={v} onChange={x => set(x || 0)} minValue={0} variant="secondary"><Label>{l}</Label><NumberField.Group><NumberField.Input /></NumberField.Group></NumberField>)}
          </div>
          <TextField value={format} onChange={setFormat}><Label>Format</Label><Input variant="secondary" /></TextField>
        </Modal.Body>
        <Modal.Footer><Button slot="close" variant="secondary">Cancel</Button><Button isDisabled={!ok} onPress={() => { useStore.getState().addEvent({ name: name.trim(), gameId: game, startsAt: new Date(date).getTime(), fee, prize, slots: Math.max(2, slots), format }); toast.success('Event created', { description: name }); setName(''); onClose() }}>Create event</Button></Modal.Footer>
      </Modal.Dialog></Modal.Container>
    </Modal.Backdrop>
  )
}

export default function Events() {
  const events = useStore(s => s.events); const games = useStore(s => s.games); const members = useStore(s => s.members); const c = useStore(s => s.settings.currency)
  const [f, setF] = useState('all'); const [create, setCreate] = useState(false)
  const rows = useMemo(() => events.filter(e => f === 'all' || e.status === f).sort((a, b) => (a.status === 'completed' ? 1 : 0) - (b.status === 'completed' ? 1 : 0) || a.startsAt - b.startsAt), [events, f])
  const live = events.filter(e => e.status === 'live').length; const prize = events.filter(e => e.status !== 'completed').reduce((t, e) => t + e.prize, 0)
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Competitive" title="Events" subtitle="Run tournaments, take registrations and record entry fees automatically." actions={<Button onPress={() => setCreate(true)}><CalendarPlus size={15} />Create event</Button>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatTile label="Events" icon={<CalendarDays size={16} />} value={events.length} hint={`${events.filter(e => e.status === 'upcoming').length} upcoming`} />
        <StatTile label="Live now" icon={<Play size={16} />} tone={live ? 'danger' : undefined} value={live} hint={live ? 'Tournament in progress' : 'Nothing running'} />
        <StatTile label="Prize pools" icon={<Trophy size={16} />} tone="warning" value={cur(prize, c)} hint="Open events" />
        <StatTile label="Registrations" icon={<Users size={16} />} tone="accent" value={events.reduce((t, e) => t + e.registered.length, 0)} hint="Across all events" />
      </div>
      <ToggleButtonGroup aria-label="Event status" selectionMode="single" disallowEmptySelection selectedKeys={new Set([f])} onSelectionChange={k => { const v = [...k][0]; if (v) setF(String(v)) }} className="self-start">
        {[['all', 'All'], ['upcoming', 'Upcoming'], ['live', 'Live'], ['completed', 'Completed']].map(([id, l], i) => <ToggleButton key={id} id={id}>{i > 0 && <ToggleButtonGroup.Separator />}{l}</ToggleButton>)}
      </ToggleButtonGroup>
      {rows.length === 0 ? <Card className="p-10 text-center text-muted">No events in this view.</Card> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map(e => {
            const g = games.find(x => x.id === e.gameId)!; const names = e.registered.map(id => members.find(m => m.id === id)?.handle).filter(Boolean)
            return (
              <Card key={e.id} className="p-4 gap-3">
                <div className="flex items-start gap-3">{g && <GameThumb game={g} size={44} />}<div className="min-w-0 flex-1"><div className="font-semibold leading-snug">{e.name}</div><div className="text-xs text-muted">{g?.title} · {e.format}</div></div><Chip size="sm" variant="soft" color={ST[e.status].c}>{ST[e.status].l}</Chip></div>
                <div className="grid grid-cols-3 gap-2 text-sm"><div><div className="eyebrow">When</div><div className="num">{dateShort(e.startsAt)}</div><div className="num text-xs text-muted">{timeShort(e.startsAt)}</div></div><div><div className="eyebrow">Entry</div><div className="num">{e.fee ? cur(e.fee, c) : 'Free'}</div></div><div><div className="eyebrow">Prize</div><div className="num">{cur(e.prize, c)}</div></div></div>
                <Meter aria-label="Registrations" value={e.registered.length} maxValue={e.slots} color={e.registered.length >= e.slots ? 'success' : 'default'} size="sm"><div className="flex justify-between text-xs mb-1"><span>Registered</span><span className="num text-muted">{e.registered.length}/{e.slots}</span></div><Meter.Track><Meter.Fill /></Meter.Track></Meter>
                {names.length > 0 && <p className="text-xs text-muted truncate">{names.slice(0, 6).map(n => `@${n}`).join(' · ')}{names.length > 6 ? ` +${names.length - 6}` : ''}</p>}
                <div className="flex items-center justify-between gap-2 mt-auto pt-1">
                  <Register ev={e} />
                  {e.status === 'upcoming' && <Button size="sm" onPress={() => { useStore.getState().setEventStatus(e.id, 'live'); toast.success(`${e.name} is live`) }}><Play size={14} />Start</Button>}
                  {e.status === 'live' && <Button size="sm" variant="secondary" onPress={() => { useStore.getState().setEventStatus(e.id, 'completed'); toast.success(`${e.name} completed`) }}><Flag size={14} />Finish</Button>}
                </div>
              </Card>)
          })}
        </div>)}
      <CreateEvent open={create} onClose={() => setCreate(false)} />
    </div>
  )
}
