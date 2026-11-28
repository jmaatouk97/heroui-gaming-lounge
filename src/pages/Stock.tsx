import { useMemo, useState } from 'react'
import { AlertDialog, Alert, Button, Card, Chip, Input, Label, ListBox, Modal, NumberField, Popover, ProgressBar, SearchField, Select, Switch, TextField, toast } from '@heroui/react'
import { AlertTriangle, Boxes, PackagePlus, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { PageHeader, StatTile } from '@/components/common'
import { DataTable } from '@/components/DataTable'
import { cur, useStore } from '@/store/useStore'
import type { Product } from '@/store/types'

const CATS: Product['category'][] = ['Drinks', 'Snacks', 'Meals', 'Time packs']

function NumberInput({ label, value, onChange, min = 0, step = 1, fmt }: { label: string; value: number; onChange: (v: number) => void; min?: number; step?: number; fmt?: Intl.NumberFormatOptions }) {
  return <NumberField value={value} onChange={v => onChange(Number.isFinite(v) ? v : 0)} minValue={min} step={step} formatOptions={fmt} variant="secondary"><Label>{label}</Label><NumberField.Group><NumberField.DecrementButton /><NumberField.Input /><NumberField.IncrementButton /></NumberField.Group></NumberField>
}

function ProductModal({ product, onClose }: { product: Product | 'new' | null; onClose: () => void }) {
  const base: Product = { id: '', name: '', category: 'Drinks', price: 2, cost: 0.8, stock: 20, reorder: 10, unit: 'unit' }
  const [d, setD] = useState<Product>(base); const [seed, setSeed] = useState<string>('')
  const key = product === 'new' ? 'new' : product?.id ?? ''
  if (key !== seed) { setSeed(key); setD(product === 'new' || !product ? base : product) }
  const valid = d.name.trim().length > 1 && d.price > 0
  const save = () => { useStore.getState().upsertProduct({ ...d, id: d.id || `p${Date.now().toString(36)}`, name: d.name.trim() }); toast.success(product === 'new' ? 'Product added' : 'Product updated', { description: d.name }); onClose() }
  return (
    <Modal.Backdrop isOpen={!!product} onOpenChange={o => !o && onClose()}>
      <Modal.Container size="sm" scroll="inside"><Modal.Dialog><Modal.CloseTrigger />
        <Modal.Header><Modal.Heading>{product === 'new' ? 'Add product' : 'Edit product'}</Modal.Heading></Modal.Header>
        <Modal.Body className="flex flex-col gap-3">
          <TextField value={d.name} onChange={v => setD({ ...d, name: v })} isRequired isInvalid={d.name.length > 0 && d.name.trim().length < 2}><Label>Name</Label><Input variant="secondary" placeholder="e.g. Cold brew" /></TextField>
          <Select value={d.category} onChange={v => setD({ ...d, category: v as Product['category'] })} variant="secondary" fullWidth aria-label="Category"><Label>Category</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{CATS.map(c => <ListBox.Item key={c} id={c} textValue={c}>{c}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
          <div className="grid grid-cols-2 gap-3">
            <NumberInput label="Price" value={d.price} onChange={v => setD({ ...d, price: v })} step={0.25} fmt={{ style: 'decimal', minimumFractionDigits: 2 }} />
            <NumberInput label="Unit cost" value={d.cost} onChange={v => setD({ ...d, cost: v })} step={0.1} fmt={{ style: 'decimal', minimumFractionDigits: 2 }} />
            <NumberInput label="In stock" value={d.stock} onChange={v => setD({ ...d, stock: v })} />
            <NumberInput label="Reorder at" value={d.reorder} onChange={v => setD({ ...d, reorder: v })} />
          </div>
          <TextField value={d.unit} onChange={v => setD({ ...d, unit: v })}><Label>Unit</Label><Input variant="secondary" placeholder="can, bag, slice…" /></TextField>
        </Modal.Body>
        <Modal.Footer><Button slot="close" variant="secondary">Cancel</Button><Button isDisabled={!valid} onPress={save}>{product === 'new' ? 'Add product' : 'Save changes'}</Button></Modal.Footer>
      </Modal.Dialog></Modal.Container>
    </Modal.Backdrop>
  )
}

function RestockPopover({ p }: { p: Product }) {
  const [qty, setQty] = useState(Math.max(6, p.reorder)); const restock = useStore(s => s.restock)
  return (
    <Popover>
      <Button size="sm" variant="secondary" aria-label={`Restock ${p.name}`}><PackagePlus size={14} />Restock</Button>
      <Popover.Content placement="bottom end" className="w-60"><Popover.Dialog>
        <Popover.Heading>Restock {p.name}</Popover.Heading>
        <div className="mt-2 flex flex-col gap-3"><NumberInput label={`Add (${p.unit}s)`} value={qty} onChange={setQty} min={1} />
          <Button slot="close" onPress={() => { restock(p.id, qty); toast.success(`+${qty} ${p.name}`, { description: `Now ${p.stock + qty} in stock` }) }}>Add to stock</Button></div>
      </Popover.Dialog></Popover.Content>
    </Popover>
  )
}

export default function Stock() {
  const products = useStore(s => s.products); const c = useStore(s => s.settings.currency)
  const [q, setQ] = useState(''); const [cat, setCat] = useState('all'); const [lowOnly, setLowOnly] = useState(false)
  const [edit, setEdit] = useState<Product | 'new' | null>(null); const [del, setDel] = useState<Product | null>(null)
  const goods = useMemo(() => products.filter(p => p.category !== 'Time packs'), [products])
  const low = goods.filter(p => p.stock <= p.reorder)
  const value = goods.reduce((t, p) => t + p.stock * p.cost, 0); const retail = goods.reduce((t, p) => t + p.stock * p.price, 0)
  const rows = useMemo(() => products.filter(p => (cat === 'all' || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()) && (!lowOnly || (p.category !== 'Time packs' && p.stock <= p.reorder))), [products, cat, q, lowOnly])
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Inventory" title="Stock" subtitle="Track café stock, margins and reorder points. Sales at the POS draw stock down automatically."
        actions={<><Button variant="tertiary" isDisabled={!low.length} onPress={() => { low.forEach(p => useStore.getState().restock(p.id, Math.max(p.reorder * 2 - p.stock, 1))); toast.success(`Restocked ${low.length} low items`, { description: 'Topped up to twice the reorder level' }) }}><PackagePlus size={15} />Restock all low ({low.length})</Button><Button onPress={() => setEdit('new')}><Plus size={15} />Add product</Button></>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatTile label="Products" icon={<Boxes size={16} />} value={products.length} hint={`${goods.length} stocked · ${products.length - goods.length} time packs`} />
        <StatTile label="Stock at cost" icon={<Wallet size={16} />} value={cur(value, c)} hint={`${cur(retail, c)} at retail`} />
        <StatTile label="Potential margin" tone="success" value={`${Math.round((1 - value / Math.max(1, retail)) * 100)}%`} hint="On stock held" />
        <StatTile label="Needs reorder" icon={<AlertTriangle size={16} />} tone={low.length ? 'danger' : 'success'} value={low.length} hint={low.length ? 'At or below reorder level' : 'All stocked'} />
      </div>
      {low.length > 0 && <Alert status="warning"><Alert.Indicator /><Alert.Content><Alert.Title>{low.length} item{low.length > 1 ? 's are' : ' is'} at or below the reorder level</Alert.Title><Alert.Description>{low.slice(0, 4).map(p => p.name).join(', ')}{low.length > 4 ? '…' : ''}</Alert.Description></Alert.Content><Button size="sm" variant="tertiary" className="hidden sm:flex" onPress={() => setLowOnly(true)}>Show only these</Button></Alert>}
      <Card className="p-4 gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <SearchField aria-label="Search stock" value={q} onChange={setQ} className="w-full sm:w-64"><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search products" /><SearchField.ClearButton /></SearchField.Group></SearchField>
          <Select value={cat} onChange={v => setCat(String(v))} aria-label="Category filter" className="w-44" variant="secondary"><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox><ListBox.Item id="all" textValue="All categories">All categories<ListBox.ItemIndicator /></ListBox.Item>{CATS.map(x => <ListBox.Item key={x} id={x} textValue={x}>{x}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
          <Switch isSelected={lowOnly} onChange={setLowOnly}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Low stock only</Label></Switch.Content></Switch>
        </div>
        <DataTable<Product> label="Inventory" rows={rows} rowId={p => p.id} pageSize={9} minWidth={860} initialSort={{ id: 'name', dir: 'ascending' }}
          empty={{ title: 'No products match', text: 'Adjust the filters or add a new product.', action: <Button size="sm" onPress={() => setEdit('new')}><Plus size={14} />Add product</Button> }}
          columns={[
            { id: 'name', label: 'Product', rowHeader: true, sort: (a, b) => a.name.localeCompare(b.name), cell: p => <div><div className="font-medium">{p.name}</div><div className="text-xs text-muted">{p.category}</div></div> },
            { id: 'stock', label: 'Stock level', sort: (a, b) => a.stock / Math.max(1, a.reorder) - b.stock / Math.max(1, b.reorder), className: 'w-56', cell: p => p.category === 'Time packs' ? <Chip size="sm" variant="soft">Unlimited</Chip> : (
              <ProgressBar aria-label={`${p.name} stock`} value={Math.min(100, p.stock / Math.max(1, p.reorder * 3) * 100)} color={p.stock === 0 ? 'danger' : p.stock <= p.reorder ? 'warning' : 'success'} size="sm"><div className="flex justify-between text-xs mb-1"><span className="num">{p.stock} {p.unit}{p.stock === 1 ? '' : 's'}</span><span className="text-muted">min {p.reorder}</span></div><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>) },
            { id: 'price', label: 'Price', align: 'end', sort: (a, b) => a.price - b.price, cell: p => <span className="num">{cur(p.price, c)}</span> },
            { id: 'cost', label: 'Cost', align: 'end', sort: (a, b) => a.cost - b.cost, cell: p => <span className="num text-muted">{p.cost ? cur(p.cost, c) : '—'}</span> },
            { id: 'margin', label: 'Margin', align: 'end', sort: (a, b) => (a.price - a.cost) / a.price - (b.price - b.cost) / b.price, cell: p => p.cost ? <span className="num">{Math.round((1 - p.cost / p.price) * 100)}%</span> : <span className="text-muted">—</span> },
            { id: 'act', label: <span className="sr-only">Actions</span>, align: 'end', cell: p => (
              <div className="flex justify-end gap-1">{p.category !== 'Time packs' && <RestockPopover p={p} />}
                <Button isIconOnly size="sm" variant="ghost" aria-label={`Edit ${p.name}`} onPress={() => setEdit(p)}><Pencil size={14} /></Button>
                <Button isIconOnly size="sm" variant="ghost" aria-label={`Delete ${p.name}`} onPress={() => setDel(p)}><Trash2 size={14} /></Button></div>) },
          ]} />
      </Card>
      <ProductModal product={edit} onClose={() => setEdit(null)} />
      <AlertDialog.Backdrop isOpen={!!del} onOpenChange={o => !o && setDel(null)}>
        <AlertDialog.Container><AlertDialog.Dialog>
          <AlertDialog.Header><AlertDialog.Icon status="danger" /><AlertDialog.Heading>Delete {del?.name}?</AlertDialog.Heading></AlertDialog.Header>
          <AlertDialog.Body><p>This removes the product from the POS and the stock list. Past sales are kept in the ledger.</p></AlertDialog.Body>
          <AlertDialog.Footer><Button slot="close" variant="tertiary">Keep product</Button><Button slot="close" variant="danger" onPress={() => { if (del) { useStore.getState().removeProduct(del.id); toast(`${del.name} deleted`) } }}>Delete</Button></AlertDialog.Footer>
        </AlertDialog.Dialog></AlertDialog.Container>
      </AlertDialog.Backdrop>
    </div>
  )
}
