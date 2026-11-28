import { useMemo, useState } from 'react'
import { Avatar, Button, Card, Chip, Drawer, Input, Label, ListBox, Meter, Modal, NumberField, SearchField, Select, Separator, Switch, TextField, ToggleButton, ToggleButtonGroup, toast } from '@heroui/react'
import { Crown, Plus, UserPlus, Users, Wallet, Clock } from 'lucide-react'
import { PageHeader, StatTile, GameThumb, ago, dateShort, timeShort } from '@/components/common'
import { DataTable } from '@/components/DataTable'
import { cur, useStore } from '@/store/useStore'
import type { Member, PayMethod, Tier } from '@/store/types'

const TIERS: Tier[] = ['Bronze', 'Silver', 'Gold', 'Elite']
const TIER_CHIP: Record<Tier, 'default' | 'accent' | 'warning' | 'success'> = { Bronze: 'default', Silver: 'accent', Gold: 'warning', Elite: 'success' }
const NEXT: Record<Tier, [Tier | null, number]> = { Bronze: ['Silver', 50], Silver: ['Gold', 120], Gold: ['Elite', 220], Elite: [null, 220] }
const initials = (n: string) => n.split(' ').map(x => x[0]).slice(0, 2).join('')

function MemberDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const m = useStore(s => s.members.find(x => x.id === id)); const tx = useStore(s => s.transactions); const games = useStore(s => s.games); const c = useStore(s => s.settings.currency)
  const [amt, setAmt] = useState(20); const [method, setMethod] = useState<PayMethod>('cash')
  const mine = useMemo(() => tx.filter(t => t.memberId === id).slice(0, 8), [tx, id])
  const fav = games.find(g => g.id === m?.favorite)
  const [nxt, need] = m ? NEXT[m.tier] : [null, 0]
  return (
    <Drawer.Backdrop isOpen={!!m} onOpenChange={o => !o && onClose()}>
      <Drawer.Content placement="right"><Drawer.Dialog className="w-full sm:w-[420px]">
        {m && (<>
          <Drawer.CloseTrigger />
          <Drawer.Header>
            <div className="flex items-center gap-3 pe-8"><Avatar size="lg"><Avatar.Fallback>{initials(m.name)}</Avatar.Fallback></Avatar>
              <div className="min-w-0"><Drawer.Heading className="truncate">{m.name}</Drawer.Heading><div className="text-xs text-muted num">@{m.handle} · {m.id} · {m.phone}</div><div className="flex gap-1.5 mt-1.5"><Chip size="sm" variant="soft" color={TIER_CHIP[m.tier]}>{m.tier}</Chip>{m.status === 'suspended' && <Chip size="sm" variant="soft" color="danger">Suspended</Chip>}</div></div></div>
          </Drawer.Header>
          <Drawer.Body className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3"><div className="panel p-3"><div className="eyebrow">Wallet</div><div className="num text-xl font-semibold">{cur(m.balance, c)}</div></div><div className="panel p-3"><div className="eyebrow">Hours played</div><div className="num text-xl font-semibold">{m.hours.toFixed(0)}h</div></div></div>
            <Meter aria-label="Progress to next tier" value={Math.min(m.hours, need)} maxValue={need}><div className="flex justify-between text-xs mb-1"><span>{nxt ? `Progress to ${nxt}` : 'Top tier reached'}</span><span className="num text-muted">{Math.min(m.hours, need).toFixed(0)}/{need}h</span></div><Meter.Track><Meter.Fill /></Meter.Track></Meter>
            {fav && <div className="flex items-center gap-3 panel p-3"><GameThumb game={fav} size={36} /><div><div className="eyebrow">Favourite game</div><div className="font-medium">{fav.title}</div></div></div>}
            <section className="flex flex-col gap-2.5"><h3 className="font-medium">Add funds</h3>
              <div className="flex gap-2 flex-wrap">{[10, 20, 50, 100].map(v => <Button key={v} size="sm" variant={amt === v ? 'primary' : 'tertiary'} onPress={() => setAmt(v)}>{cur(v, c).replace('.00', '')}</Button>)}</div>
              <div className="flex gap-2 items-end">
                <NumberField value={amt} onChange={v => setAmt(v || 0)} minValue={1} variant="secondary" className="w-28" aria-label="Top-up amount"><NumberField.Group><NumberField.DecrementButton /><NumberField.Input /><NumberField.IncrementButton /></NumberField.Group></NumberField>
                <ToggleButtonGroup aria-label="Method" selectionMode="single" disallowEmptySelection selectedKeys={new Set([method])} onSelectionChange={k => { const v = [...k][0] as PayMethod; if (v) setMethod(v) }}><ToggleButton id="cash">Cash</ToggleButton><ToggleButton id="card"><ToggleButtonGroup.Separator />Card</ToggleButton></ToggleButtonGroup>
                <Button className="ms-auto" isDisabled={amt <= 0} onPress={() => { useStore.getState().topUp(m.id, amt, method); toast.success(`${cur(amt, c)} added`, { description: `${m.name} · new balance ${cur(m.balance + amt, c)}` }) }}><Wallet size={15} />Add</Button>
              </div>
            </section>
            <section className="flex flex-col gap-1"><h3 className="font-medium mb-1">Recent activity</h3>
              {mine.length === 0 ? <p className="text-sm text-muted">No transactions yet.</p> : mine.map(t => <div key={t.id} className="flex items-center justify-between text-sm py-1.5 border-b border-separator last:border-0"><div className="min-w-0"><div className="truncate">{t.ref}</div><div className="text-[11px] text-muted num">{dateShort(t.at)} {timeShort(t.at)} · {t.method}</div></div><span className="num">{t.type === 'topup' ? '+' : ''}{cur(t.amount, c)}</span></div>)}
            </section>
            <Separator />
            <Switch isSelected={m.status === 'active'} onChange={v => { useStore.getState().updateMember(m.id, { status: v ? 'active' : 'suspended' }); toast(v ? `${m.name} reactivated` : `${m.name} suspended`) }}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Account active</Label></Switch.Content></Switch>
          </Drawer.Body>
        </>)}
      </Drawer.Dialog></Drawer.Content>
    </Drawer.Backdrop>
  )
}

function AddMember({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState(''); const [handle, setHandle] = useState(''); const [phone, setPhone] = useState(''); const members = useStore(s => s.members)
  const taken = members.some(m => m.handle.toLowerCase() === handle.trim().toLowerCase())
  const ok = name.trim().length > 2 && handle.trim().length > 2 && !taken
  const reset = () => { setName(''); setHandle(''); setPhone('') }
  return (
    <Modal.Backdrop isOpen={open} onOpenChange={o => { if (!o) { onClose(); reset() } }}>
      <Modal.Container size="sm"><Modal.Dialog><Modal.CloseTrigger />
        <Modal.Header><Modal.Icon className="bg-accent/15 text-accent"><UserPlus size={20} /></Modal.Icon><Modal.Heading>New member</Modal.Heading></Modal.Header>
        <Modal.Body className="flex flex-col gap-3">
          <TextField value={name} onChange={setName} isRequired><Label>Full name</Label><Input variant="secondary" placeholder="e.g. Rana Khalil" autoFocus /></TextField>
          <TextField value={handle} onChange={setHandle} isRequired isInvalid={taken}><Label>Gamer handle</Label><Input variant="secondary" placeholder="e.g. ranaK" />{taken && <span className="text-xs text-danger">That handle is already taken.</span>}</TextField>
          <TextField value={phone} onChange={setPhone}><Label>Phone</Label><Input variant="secondary" placeholder="+961 …" type="tel" /></TextField>
        </Modal.Body>
        <Modal.Footer><Button slot="close" variant="secondary">Cancel</Button><Button isDisabled={!ok} onPress={() => { const m = useStore.getState().addMember({ name: name.trim(), handle: handle.trim(), phone: phone.trim() || '—' }); toast.success(`${m.name} joined as Bronze`, { description: m.id }); reset(); onClose() }}>Create member</Button></Modal.Footer>
      </Modal.Dialog></Modal.Container>
    </Modal.Backdrop>
  )
}

export default function Members() {
  const members = useStore(s => s.members); const c = useStore(s => s.settings.currency)
  const [q, setQ] = useState(''); const [tier, setTier] = useState('all'); const [open, setOpen] = useState<string | null>(null); const [add, setAdd] = useState(false)
  const rows = useMemo(() => members.filter(m => (tier === 'all' || m.tier === tier) && `${m.name} ${m.handle} ${m.id} ${m.phone}`.toLowerCase().includes(q.toLowerCase())), [members, q, tier])
  const wallet = members.reduce((t, m) => t + m.balance, 0); const week = members.filter(m => Date.now() - m.lastVisit < 7 * 864e5).length
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Community" title="Members" subtitle="Profiles, wallets and loyalty tiers. Tiers upgrade automatically from hours played." actions={<Button onPress={() => setAdd(true)}><Plus size={15} />New member</Button>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatTile label="Members" icon={<Users size={16} />} value={members.length} hint={`${members.filter(m => m.status === 'suspended').length} suspended`} />
        <StatTile label="Active this week" icon={<Clock size={16} />} tone="success" value={week} hint={`${Math.round(week / members.length * 100)}% of members`} />
        <StatTile label="Wallet liability" icon={<Wallet size={16} />} tone="accent" value={cur(wallet, c)} hint="Prepaid balance held" />
        <StatTile label="Elite & Gold" icon={<Crown size={16} />} tone="warning" value={members.filter(m => m.tier === 'Elite' || m.tier === 'Gold').length} hint="Highest-value players" />
      </div>
      <Card className="p-4 gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchField aria-label="Search members" value={q} onChange={setQ} className="w-full sm:w-72"><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Name, handle, phone or ID" /><SearchField.ClearButton /></SearchField.Group></SearchField>
          <ToggleButtonGroup aria-label="Tier" selectionMode="single" disallowEmptySelection selectedKeys={new Set([tier])} onSelectionChange={k => { const v = [...k][0]; if (v) setTier(String(v)) }} className="max-w-full overflow-x-auto no-scrollbar"><ToggleButton id="all">All</ToggleButton>{TIERS.map(t => <ToggleButton key={t} id={t}><ToggleButtonGroup.Separator />{t}</ToggleButton>)}</ToggleButtonGroup>
        </div>
        <DataTable<Member> label="Members" rows={rows} rowId={m => m.id} pageSize={10} minWidth={780} onRowAction={setOpen} initialSort={{ id: 'last', dir: 'descending' }} empty={{ title: 'No members found', text: 'Try a different name, handle or tier.' }}
          columns={[
            { id: 'name', label: 'Member', rowHeader: true, sort: (a, b) => a.name.localeCompare(b.name), cell: m => <div className="flex items-center gap-2.5"><Avatar size="sm"><Avatar.Fallback>{initials(m.name)}</Avatar.Fallback></Avatar><div className="min-w-0"><div className="font-medium truncate">{m.name}</div><div className="text-xs text-muted num">@{m.handle}</div></div></div> },
            { id: 'tier', label: 'Tier', sort: (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier), cell: m => <Chip size="sm" variant="soft" color={TIER_CHIP[m.tier]}>{m.tier}</Chip> },
            { id: 'balance', label: 'Wallet', align: 'end', sort: (a, b) => a.balance - b.balance, cell: m => <span className="num">{cur(m.balance, c)}</span> },
            { id: 'hours', label: 'Hours', align: 'end', sort: (a, b) => a.hours - b.hours, cell: m => <span className="num">{m.hours.toFixed(0)}h</span> },
            { id: 'last', label: 'Last visit', sort: (a, b) => a.lastVisit - b.lastVisit, cell: m => <span className="text-muted">{ago(m.lastVisit)}</span> },
            { id: 'status', label: 'Status', cell: m => m.status === 'active' ? <Chip size="sm" variant="soft" color="success">Active</Chip> : <Chip size="sm" variant="soft" color="danger">Suspended</Chip> },
          ]} />
      </Card>
      <MemberDrawer id={open} onClose={() => setOpen(null)} />
      <AddMember open={add} onClose={() => setAdd(false)} />
    </div>
  )
}
