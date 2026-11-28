import { useMemo, useState } from 'react'
import { Button, Card, Chip, Label, ListBox, Meter, Modal, SearchField, Select, Separator, ToggleButton, ToggleButtonGroup, toast } from '@heroui/react'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import { Banknote, Download, FileText, Receipt, TrendingUp, Wallet } from 'lucide-react'
import { PageHeader, StatTile, dateShort, timeShort } from '@/components/common'
import { DataTable } from '@/components/DataTable'
import { cur, useStore } from '@/store/useStore'
import type { Transaction, TxType } from '@/store/types'

const TYPE_META: Record<TxType, { label: string; color: string; chip: 'accent' | 'success' | 'warning' | 'default' | 'danger' }> = {
  session: { label: 'Sessions', color: 'var(--accent)', chip: 'accent' }, cafe: { label: 'Café', color: 'var(--success)', chip: 'success' },
  event: { label: 'Events', color: 'var(--warning)', chip: 'warning' }, topup: { label: 'Top-ups', color: 'var(--muted)', chip: 'default' }, refund: { label: 'Refunds', color: 'var(--danger)', chip: 'danger' },
}
const RANGES = [{ id: '1', label: 'Today', d: 1 }, { id: '7', label: '7 days', d: 7 }, { id: '14', label: '14 days', d: 14 }] as const

export default function Finance() {
  const tx = useStore(s => s.transactions); const members = useStore(s => s.members); const c = useStore(s => s.settings.currency)
  const [range, setRange] = useState<string>('7'); const [type, setType] = useState('all'); const [method, setMethod] = useState('all'); const [q, setQ] = useState(''); const [shift, setShift] = useState(false)
  const days = Number(range)
  const since = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (days - 1)); return d.getTime() }, [days])
  const inRange = useMemo(() => tx.filter(t => t.at >= since), [tx, since])
  const earned = inRange.filter(t => t.type !== 'topup')
  const total = earned.reduce((a, t) => a + (t.type === 'refund' ? -t.amount : t.amount), 0)
  const by = (t: TxType) => inRange.filter(x => x.type === t).reduce((a, x) => a + x.amount, 0)
  const topups = by('topup'); const avg = total / Math.max(1, earned.length)
  const series = useMemo(() => Array.from({ length: Math.max(days, 2) }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (Math.max(days, 2) - 1 - i)); const s = d.getTime(), e = s + 864e5; return { day: d.toLocaleDateString('en-GB', days === 1 ? { weekday: 'short' } : { day: '2-digit', month: 'short' }), Revenue: +tx.filter(t => t.at >= s && t.at < e && t.type !== 'topup').reduce((a, t) => a + t.amount, 0).toFixed(2) } }), [tx, days])
  const pie = (['session', 'cafe', 'event'] as TxType[]).map(t => ({ name: TYPE_META[t].label, value: +by(t).toFixed(2), color: TYPE_META[t].color }))
  const methods = (['cash', 'card', 'wallet'] as const).map(m => ({ m, v: earned.filter(t => t.method === m).reduce((a, t) => a + t.amount, 0) }))
  const rows = useMemo(() => inRange.filter(t => (type === 'all' || t.type === type) && (method === 'all' || t.method === method) && (`${t.ref} ${members.find(m => m.id === t.memberId)?.name ?? ''} ${t.id}`).toLowerCase().includes(q.toLowerCase())), [inRange, type, method, q, members])
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
  const today = tx.filter(t => t.at >= todayStart.getTime()); const cashToday = today.filter(t => t.method === 'cash').reduce((a, t) => a + (t.type === 'refund' ? -t.amount : t.amount), 0)

  const exportCsv = () => {
    const head = 'id,time,type,method,amount,reference,member\n'
    const body = rows.map(t => [t.id, new Date(t.at).toISOString(), t.type, t.method, t.amount.toFixed(2), `"${t.ref}"`, members.find(m => m.id === t.memberId)?.name ?? ''].join(',')).join('\n')
    const u = URL.createObjectURL(new Blob([head + body], { type: 'text/csv' })); const a = document.createElement('a'); a.href = u; a.download = `arena-ledger-${range}d.csv`; a.click(); URL.revokeObjectURL(u)
    toast.success(`Exported ${rows.length} transactions`, { description: a.download })
  }
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Money" title="Finance" subtitle="Revenue by source, payment mix and the full transaction ledger."
        actions={<><ToggleButtonGroup aria-label="Date range" selectionMode="single" disallowEmptySelection selectedKeys={new Set([range])} onSelectionChange={k => { const v = [...k][0]; if (v) setRange(String(v)) }}>{RANGES.map((r, i) => <ToggleButton key={r.id} id={r.id}>{i > 0 && <ToggleButtonGroup.Separator />}{r.label}</ToggleButton>)}</ToggleButtonGroup>
          <Button variant="tertiary" onPress={() => setShift(true)}><FileText size={15} />Shift report</Button><Button variant="secondary" onPress={exportCsv}><Download size={15} />Export CSV</Button></>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatTile label="Revenue" icon={<TrendingUp size={16} />} tone="success" value={cur(total, c)} hint={`${earned.length} transactions`} />
        <StatTile label="Avg ticket" icon={<Receipt size={16} />} value={cur(avg, c)} hint="Per paid transaction" />
        <StatTile label="Wallet top-ups" icon={<Wallet size={16} />} tone="accent" value={cur(topups, c)} hint="Prepaid, not counted as revenue" />
        <StatTile label="Cash in drawer today" icon={<Banknote size={16} />} value={cur(cashToday, c)} hint="Cash sales and top-ups" />
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4 gap-2"><Card.Title>Revenue trend</Card.Title>
          <div className="h-60 -ml-2" role="img" aria-label="Area chart of daily revenue">
            <ResponsiveContainer width="100%" height="100%"><AreaChart data={series}>
              <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} /><stop offset="100%" stopColor="var(--accent)" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--separator)" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} minTickGap={16} />
              <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickFormatter={v => `${c}${v}`} />
              <RTooltip contentStyle={{ background: 'var(--overlay)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--foreground)' }} formatter={(v) => cur(Number(v), c)} />
              <Area type="monotone" dataKey="Revenue" stroke="var(--accent)" strokeWidth={2} fill="url(#rev)" />
            </AreaChart></ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4 gap-3"><Card.Title>Mix</Card.Title>
          <div className="h-36" role="img" aria-label="Donut chart of revenue by source"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={42} outerRadius={64} paddingAngle={2} stroke="none">{pie.map(p => <Cell key={p.name} fill={p.color} />)}</Pie><RTooltip contentStyle={{ background: 'var(--overlay)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--foreground)' }} formatter={(v) => cur(Number(v), c)} /></PieChart></ResponsiveContainer></div>
          <ul className="flex flex-col gap-1.5 text-sm">{pie.map(p => <li key={p.name} className="flex items-center justify-between"><span className="flex items-center gap-2"><i className="size-2.5 rounded-sm" style={{ background: p.color }} />{p.name}</span><span className="num">{cur(p.value, c)}</span></li>)}</ul>
          <Separator />
          <div className="flex flex-col gap-2"><span className="eyebrow">Payment methods</span>{methods.map(m => <Meter key={m.m} aria-label={m.m} value={m.v} maxValue={Math.max(1, total)} size="sm"><div className="flex justify-between text-xs mb-1"><span className="capitalize">{m.m}</span><span className="num text-muted">{cur(m.v, c)}</span></div><Meter.Track><Meter.Fill /></Meter.Track></Meter>)}</div>
        </Card>
      </div>
      <Card className="p-4 gap-3">
        <div className="flex flex-wrap items-end gap-3"><Card.Title className="me-auto">Ledger</Card.Title>
          <SearchField aria-label="Search ledger" value={q} onChange={setQ} className="w-full sm:w-60"><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search reference or member" /><SearchField.ClearButton /></SearchField.Group></SearchField>
          <Select value={type} onChange={v => setType(String(v))} aria-label="Type" className="w-36" variant="secondary"><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox><ListBox.Item id="all" textValue="All types">All types<ListBox.ItemIndicator /></ListBox.Item>{(Object.keys(TYPE_META) as TxType[]).map(t => <ListBox.Item key={t} id={t} textValue={TYPE_META[t].label}>{TYPE_META[t].label}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
          <Select value={method} onChange={v => setMethod(String(v))} aria-label="Method" className="w-36" variant="secondary"><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{['all', 'cash', 'card', 'wallet'].map(m => <ListBox.Item key={m} id={m} textValue={m}><span className="capitalize">{m === 'all' ? 'Any method' : m}</span><ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
        </div>
        <DataTable<Transaction> label="Transactions" rows={rows} rowId={t => t.id} pageSize={10} minWidth={760} initialSort={{ id: 'at', dir: 'descending' }} empty={{ title: 'No transactions match', text: 'Widen the date range or clear the filters.' }}
          columns={[
            { id: 'at', label: 'When', sort: (a, b) => a.at - b.at, cell: t => <span className="num text-muted whitespace-nowrap">{dateShort(t.at)} {timeShort(t.at)}</span> },
            { id: 'id', label: 'ID', cell: t => <span className="num text-muted">{t.id}</span> },
            { id: 'ref', label: 'Reference', rowHeader: true, cell: t => t.ref },
            { id: 'type', label: 'Type', sort: (a, b) => a.type.localeCompare(b.type), cell: t => <Chip size="sm" variant="soft" color={TYPE_META[t.type].chip}>{TYPE_META[t.type].label.replace(/s$/, '')}</Chip> },
            { id: 'who', label: 'Member', cell: t => members.find(m => m.id === t.memberId)?.name ?? <span className="text-muted">Walk-in</span> },
            { id: 'method', label: 'Method', cell: t => <span className="capitalize">{t.method}</span> },
            { id: 'amount', label: 'Amount', align: 'end', sort: (a, b) => a.amount - b.amount, cell: t => <span className={`num ${t.type === 'refund' ? 'text-danger' : ''}`}>{t.type === 'refund' ? '−' : ''}{cur(t.amount, c)}</span> },
          ]} />
      </Card>
      <Modal.Backdrop isOpen={shift} onOpenChange={setShift}>
        <Modal.Container size="sm"><Modal.Dialog><Modal.CloseTrigger />
          <Modal.Header><Modal.Icon className="bg-accent/15 text-accent"><FileText size={20} /></Modal.Icon><Modal.Heading>Shift report · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</Modal.Heading></Modal.Header>
          <Modal.Body>
            <dl className="flex flex-col gap-1.5 text-sm">
              {(['session', 'cafe', 'event', 'topup'] as TxType[]).map(t => <div key={t} className="flex justify-between"><dt className="text-muted">{TYPE_META[t].label}</dt><dd className="num">{cur(today.filter(x => x.type === t).reduce((a, x) => a + x.amount, 0), c)}</dd></div>)}
              <Separator className="my-1" />
              {(['cash', 'card', 'wallet'] as const).map(m => <div key={m} className="flex justify-between"><dt className="text-muted capitalize">{m} collected</dt><dd className="num">{cur(today.filter(x => x.method === m).reduce((a, x) => a + x.amount, 0), c)}</dd></div>)}
              <Separator className="my-1" />
              <div className="flex justify-between font-semibold"><dt>Expected cash in drawer</dt><dd className="num">{cur(cashToday, c)}</dd></div>
            </dl>
            <p className="text-xs text-muted mt-2">{today.length} transactions today. Wallet payments move prepaid balance and are not cash.</p>
          </Modal.Body>
          <Modal.Footer><Button slot="close" variant="secondary">Close</Button><Button slot="close" onPress={() => { const L = (['session', 'cafe', 'event', 'topup'] as TxType[]).map(x => `${TYPE_META[x].label}: ${cur(today.filter(y => y.type === x).reduce((a, y) => a + y.amount, 0), c)}`); navigator.clipboard?.writeText(['Shift report ' + new Date().toLocaleDateString('en-GB'), ...L, 'Expected cash in drawer: ' + cur(cashToday, c)].join('\n')); toast.success('Shift report copied') }}>Copy summary</Button></Modal.Footer>
        </Modal.Dialog></Modal.Container>
      </Modal.Backdrop>
    </div>
  )
}
