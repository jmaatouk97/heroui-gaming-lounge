import { useMemo, useState } from 'react'
import { Alert, Button, Card, Chip, Description, Drawer, Label, ListBox, Modal, ScrollShadow, SearchField, Select, Separator, ToggleButton, ToggleButtonGroup, toast } from '@heroui/react'
import { Banknote, Clock, CreditCard, GlassWater, Minus, Plus, Receipt, ShoppingCart, Sandwich, Cookie, Trash2, Wallet } from 'lucide-react'
import { PageHeader, EmptyState, timeShort } from '@/components/common'
import { DataTable } from '@/components/DataTable'
import { cur, useStore } from '@/store/useStore'
import type { CartLine, PayMethod, Product, Transaction } from '@/store/types'

const CATS = ['All', 'Drinks', 'Snacks', 'Meals', 'Time packs'] as const
const CAT_ICON = { Drinks: GlassWater, Snacks: Cookie, Meals: Sandwich, 'Time packs': Clock } as const

function CartPanel({ cart, setCart, onDone }: { cart: CartLine[]; setCart: (c: CartLine[]) => void; onDone?: () => void }) {
  const products = useStore(s => s.products); const members = useStore(s => s.members); const stations = useStore(s => s.stations); const { taxPct, currency: c } = useStore(s => s.settings)
  const [who, setWho] = useState<string>('walkin'); const [where, setWhere] = useState<string>('counter'); const [method, setMethod] = useState<PayMethod>('cash')
  const [receipt, setReceipt] = useState<Transaction | null>(null); const [receiptLines, setReceiptLines] = useState<{ name: string; qty: number; total: number }[]>([])
  const lines = cart.map(l => ({ ...l, p: products.find(p => p.id === l.productId)! })).filter(l => l.p)
  const sub = lines.reduce((t, l) => t + l.p.price * l.qty, 0); const tax = sub * taxPct / 100; const total = sub + tax
  const member = members.find(m => m.id === who)
  const walletShort = method === 'wallet' && (!member || member.balance < total)
  const set = (id: string, d: number) => setCart(cart.map(l => l.productId === id ? { ...l, qty: l.qty + d } : l).filter(l => l.qty > 0))
  const charge = () => {
    const names = lines.map(l => ({ name: l.p.name, qty: l.qty, total: l.p.price * l.qty }))
    const tx = useStore.getState().checkout(cart, method, where === 'counter' ? undefined : where, member?.id)
    setReceiptLines(names); setReceipt(tx); setCart([]); toast.success(`Charged ${cur(tx.amount, c)}`, { description: `${method[0].toUpperCase() + method.slice(1)} · ${tx.ref}` })
  }
  return (
    <div className="flex flex-col gap-3 h-full min-h-0">
      <div className="flex items-center justify-between"><h2 className="font-semibold flex items-center gap-2"><ShoppingCart size={16} />Current order</h2>{cart.length > 0 && <Button size="sm" variant="ghost" onPress={() => setCart([])}><Trash2 size={13} />Clear</Button>}</div>
      <ScrollShadow className="flex-1 min-h-[120px] -mx-1 px-1">
        {lines.length === 0 ? <EmptyState title="Order is empty" text="Tap items to add them. Time packs credit playtime to a member." /> : (
          <ul className="flex flex-col divide-y divide-separator">
            {lines.map(l => (
              <li key={l.productId} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1"><div className="text-sm font-medium truncate">{l.p.name}</div><div className="num text-xs text-muted">{cur(l.p.price, c)} each</div></div>
                <div className="flex items-center gap-1"><Button isIconOnly size="sm" variant="tertiary" aria-label={`Remove one ${l.p.name}`} onPress={() => set(l.productId, -1)}><Minus size={13} /></Button><span className="num w-6 text-center text-sm">{l.qty}</span><Button isIconOnly size="sm" variant="tertiary" aria-label={`Add one ${l.p.name}`} isDisabled={l.p.category !== 'Time packs' && l.qty >= l.p.stock} onPress={() => set(l.productId, 1)}><Plus size={13} /></Button></div>
                <span className="num text-sm w-16 text-end">{cur(l.p.price * l.qty, c)}</span>
              </li>))}
          </ul>)}
      </ScrollShadow>
      <Separator />
      <div className="grid grid-cols-2 gap-2">
        <Select value={who} onChange={v => setWho(String(v))} variant="secondary" aria-label="Customer" fullWidth>
          <Label>Customer</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
          <Select.Popover><ListBox><ListBox.Item id="walkin" textValue="Walk-in">Walk-in<ListBox.ItemIndicator /></ListBox.Item>{members.filter(m => m.status === 'active').map(m => <ListBox.Item key={m.id} id={m.id} textValue={m.name}>{m.name}<Description>{cur(m.balance, c)} wallet</Description><ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover>
        </Select>
        <Select value={where} onChange={v => setWhere(String(v))} variant="secondary" aria-label="Deliver to" fullWidth>
          <Label>Deliver to</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
          <Select.Popover><ListBox><ListBox.Item id="counter" textValue="Counter">Counter pickup<ListBox.ItemIndicator /></ListBox.Item>{stations.filter(s => s.status === 'in-session').map(s => <ListBox.Item key={s.id} id={s.id} textValue={s.name}>{s.id} <span className="text-muted">@{s.member}</span><ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover>
        </Select>
      </div>
      <ToggleButtonGroup aria-label="Payment method" selectionMode="single" disallowEmptySelection fullWidth selectedKeys={new Set([method])} onSelectionChange={k => { const v = [...k][0] as PayMethod; if (v) setMethod(v) }}>
        <ToggleButton id="cash"><Banknote size={15} />Cash</ToggleButton><ToggleButton id="card"><ToggleButtonGroup.Separator /><CreditCard size={15} />Card</ToggleButton><ToggleButton id="wallet"><ToggleButtonGroup.Separator /><Wallet size={15} />Wallet</ToggleButton>
      </ToggleButtonGroup>
      {walletShort && lines.length > 0 && <Alert status="warning"><Alert.Indicator /><Alert.Content><Alert.Title>{member ? 'Wallet balance too low' : 'Pick a member for wallet payments'}</Alert.Title></Alert.Content></Alert>}
      <dl className="text-sm flex flex-col gap-1">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="num">{cur(sub, c)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Tax ({taxPct}%)</dt><dd className="num">{cur(tax, c)}</dd></div>
        <div className="flex justify-between text-base font-semibold pt-1"><dt>Total</dt><dd className="num">{cur(total, c)}</dd></div>
      </dl>
      <Button size="lg" isDisabled={!lines.length || walletShort} onPress={() => { charge(); onDone?.() }}><Receipt size={17} />Charge {cur(total, c)}</Button>
      <Modal.Backdrop isOpen={!!receipt} onOpenChange={o => !o && setReceipt(null)}>
        <Modal.Container size="xs"><Modal.Dialog><Modal.CloseTrigger />
          <Modal.Header><Modal.Icon className="bg-success/15 text-success"><Receipt size={20} /></Modal.Icon><Modal.Heading>Payment received</Modal.Heading></Modal.Header>
          <Modal.Body>
            <ul className="text-sm flex flex-col gap-1">{receiptLines.map((l, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate">{l.qty}× {l.name}</span><span className="num">{cur(l.total, c)}</span></li>)}</ul>
            <Separator className="my-2" />
            <div className="flex justify-between font-semibold"><span>Total paid</span><span className="num">{receipt && cur(receipt.amount, c)}</span></div>
            <p className="text-xs text-muted mt-1 num">{receipt?.id} · {receipt?.method} · {receipt?.ref}</p>
          </Modal.Body>
          <Modal.Footer><Button slot="close" className="w-full">New order</Button></Modal.Footer>
        </Modal.Dialog></Modal.Container>
      </Modal.Backdrop>
    </div>
  )
}

export default function Cafe() {
  const products = useStore(s => s.products); const tx = useStore(s => s.transactions); const members = useStore(s => s.members); const c = useStore(s => s.settings.currency)
  const [cat, setCat] = useState<string>('All'); const [q, setQ] = useState(''); const [cart, setCart] = useState<CartLine[]>([]); const [sheet, setSheet] = useState(false)
  const list = useMemo(() => products.filter(p => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase())), [products, cat, q])
  const add = (p: Product) => setCart(cs => cs.some(l => l.productId === p.id) ? cs.map(l => l.productId === p.id ? { ...l, qty: l.qty + 1 } : l) : [...cs, { productId: p.id, qty: 1 }])
  const count = cart.reduce((t, l) => t + l.qty, 0); const cartTotal = cart.reduce((t, l) => t + (products.find(p => p.id === l.productId)?.price ?? 0) * l.qty, 0)
  const recent = tx.filter(t => t.type === 'cafe').slice(0, 30)
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Point of sale" title="Café / POS" subtitle="Drinks, snacks, meals and time packs. Stock updates and the ledger follow every sale." />
      <div className="grid gap-4 lg:grid-cols-[1fr_380px] items-start">
        <div className="flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <SearchField aria-label="Search products" value={q} onChange={setQ} className="w-full sm:w-64"><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search products" /><SearchField.ClearButton /></SearchField.Group></SearchField>
            <ToggleButtonGroup aria-label="Category" selectionMode="single" disallowEmptySelection selectedKeys={new Set([cat])} onSelectionChange={k => { const v = [...k][0]; if (v) setCat(String(v)) }} className="max-w-full overflow-x-auto no-scrollbar">
              {CATS.map((x, i) => <ToggleButton key={x} id={x}>{i > 0 && <ToggleButtonGroup.Separator />}{x}</ToggleButton>)}
            </ToggleButtonGroup>
          </div>
          {list.length === 0 ? <Card><EmptyState title="No products match" text="Try another category or clear the search." /></Card> : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {list.map(p => {
                const I = CAT_ICON[p.category]; const out = p.category !== 'Time packs' && p.stock === 0; const low = p.category !== 'Time packs' && p.stock <= p.reorder && !out; const inCart = cart.find(l => l.productId === p.id)?.qty
                return (
                  <Button key={p.id} variant="tertiary" isDisabled={out || (!!inCart && p.category !== 'Time packs' && inCart >= p.stock)} onPress={() => add(p)} aria-label={`Add ${p.name}, ${cur(p.price, c)}`}
                    className="h-auto w-full flex-col items-stretch gap-2 p-3 text-start font-normal relative">
                    <div className="flex items-center justify-between"><span className="size-8 rounded-lg bg-default grid place-items-center text-muted"><I size={16} /></span>
                      {inCart ? <Chip size="sm" color="accent" variant="primary">{inCart}</Chip> : out ? <Chip size="sm" color="danger" variant="soft">Sold out</Chip> : low ? <Chip size="sm" color="warning" variant="soft">{p.stock} left</Chip> : null}</div>
                    <div><div className="text-sm font-medium leading-snug line-clamp-2 min-h-[2.4em]">{p.name}</div><div className="num text-sm text-muted">{cur(p.price, c)}</div></div>
                  </Button>)
              })}
            </div>)}
          <Card className="p-4 gap-2 mt-2">
            <Card.Title>Recent café sales</Card.Title>
            <DataTable<Transaction> label="Recent café sales" rows={recent} rowId={t => t.id} pageSize={6} minWidth={520} initialSort={{ id: 'at', dir: 'descending' }}
              columns={[
                { id: 'at', label: 'Time', sort: (a, b) => a.at - b.at, cell: t => <span className="num text-muted">{new Date(t.at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} {timeShort(t.at)}</span> },
                { id: 'ref', label: 'Order', rowHeader: true, cell: t => t.ref },
                { id: 'who', label: 'Customer', cell: t => members.find(m => m.id === t.memberId)?.name ?? 'Walk-in' },
                { id: 'method', label: 'Paid with', cell: t => <Chip size="sm" variant="soft">{t.method}</Chip> },
                { id: 'amount', label: 'Total', align: 'end', sort: (a, b) => a.amount - b.amount, cell: t => <span className="num">{cur(t.amount, c)}</span> },
              ]} empty={{ title: 'No café sales yet' }} />
          </Card>
        </div>
        <Card className="hidden lg:flex p-4 sticky top-4 max-h-[calc(100vh-7rem)]"><CartPanel cart={cart} setCart={setCart} /></Card>
      </div>
      {count > 0 && <div className="lg:hidden fixed bottom-[4.25rem] inset-x-3 z-20">
        <Button size="lg" className="w-full justify-between shadow-overlay" isDisabled={!count} onPress={() => setSheet(true)}><span className="flex items-center gap-2"><ShoppingCart size={17} />{count} item{count === 1 ? '' : 's'}</span><span className="num">{cur(cartTotal, c)}</span></Button>
      </div>}
      <Drawer.Backdrop isOpen={sheet} onOpenChange={setSheet}><Drawer.Content placement="bottom"><Drawer.Dialog><Drawer.Handle /><Drawer.Body className="pt-2"><CartPanel cart={cart} setCart={setCart} onDone={() => setSheet(false)} /></Drawer.Body></Drawer.Dialog></Drawer.Content></Drawer.Backdrop>
    </div>
  )
}
