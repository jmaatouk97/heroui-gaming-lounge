import { useMemo, useState, type ReactNode } from 'react'
import {
  Accordion, Alert, AlertDialog, Autocomplete, Avatar, AvatarGroup, Badge, Breadcrumbs, Button, ButtonGroup, Calendar, Card, Checkbox, CheckboxGroup, Chip, CloseButton, ColorSwatch, ComboBox, DateField, DatePicker, Description, Disclosure, Drawer, Dropdown,
  Input, InputGroup, InputOTP, Kbd, Label, Link, ListBox, Meter, Modal, NumberField, Pagination, Popover, ProgressBar, ProgressCircle, Radio, RadioGroup, ScrollShadow, SearchField, Select, Separator, Skeleton, Slider, Spinner, Surface, Switch, Tabs, TextArea, TextField, TimeField,
  ToggleButton, ToggleButtonGroup, Toolbar, Tooltip, toast,
} from '@heroui/react'
import { Bell, Bold, Bookmark, ChevronDown, Italic, Mail, Plus, Search, Trash2, Underline } from 'lucide-react'
import { PageHeader, StatTile, StatusChip, GameThumb, EmptyState } from '@/components/common'
import { StationTile } from '@/components/FloorMap'
import { KestrelChip } from '@/components/Shell'
import { DataTable } from '@/components/DataTable'
import { useStore } from '@/store/useStore'
import { TOKENS } from '@/lib/theme'
import type { Station, StationStatus } from '@/store/types'

type Kind = 'HeroUI' | 'Composed' | 'Custom'
interface Demo { id: string; cat: string; title: string; kind: Kind; desc: string; node: ReactNode; wide?: boolean }

function Sw({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return <Switch size="sm" isSelected={on} onChange={set}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>{label}</Label></Switch.Content></Switch>
}
function Seg<T extends string>({ label, value, set, opts }: { label: string; value: T; set: (v: T) => void; opts: readonly T[] }) {
  return <ToggleButtonGroup aria-label={label} size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([value])} onSelectionChange={k => { const v = [...k][0] as T; if (v) set(v) }}>{opts.map((o, i) => <ToggleButton key={o} id={o}>{i > 0 && <ToggleButtonGroup.Separator />}{o}</ToggleButton>)}</ToggleButtonGroup>
}

/* ---------- demos with controls ---------- */
function ButtonsDemo() {
  const [v, setV] = useState<'primary' | 'secondary' | 'tertiary' | 'outline' | 'ghost' | 'danger' | 'danger-soft'>('primary'); const [size, setSize] = useState<'sm' | 'md' | 'lg'>('md'); const [dis, setDis] = useState(false); const [pend, setPend] = useState(false)
  return (<div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center gap-3"><Seg label="Variant" value={v} set={setV} opts={['primary', 'secondary', 'tertiary', 'outline', 'ghost', 'danger', 'danger-soft'] as const} /><Seg label="Size" value={size} set={setSize} opts={['sm', 'md', 'lg'] as const} /><Sw label="Disabled" on={dis} set={setDis} /><Sw label="Pending" on={pend} set={setPend} /></div>
    <div className="flex flex-wrap items-center gap-3"><Button variant={v} size={size} isDisabled={dis} isPending={pend}>Push update</Button><Button variant={v} size={size} isDisabled={dis} isPending={pend}><Plus size={15} />With icon</Button><Button variant={v} size={size} isIconOnly aria-label="Notifications" isDisabled={dis}><Bell size={16} /></Button></div>
  </div>)
}
function InputsDemo() {
  const [v, setV] = useState('Pro zone'); const bad = v.trim().length < 3
  return (<div className="grid gap-4 sm:grid-cols-2">
    <TextField value={v} onChange={setV} isInvalid={bad}><Label>Primary field</Label><Input placeholder="Zone name" /><Description>Validation turns on below 3 characters.</Description>{bad && <span className="text-xs text-danger">Too short</span>}</TextField>
    <TextField isDisabled><Label>Disabled</Label><Input defaultValue="Locked value" /></TextField>
    <Surface className="p-3 rounded-xl sm:col-span-2"><TextField><Label>Secondary variant (on a surface)</Label><Input variant="secondary" placeholder="Use inside cards and panels" /></TextField></Surface>
    <TextField><Label>Notes</Label><TextArea placeholder="Maintenance notes…" rows={3} /></TextField>
    <InputGroup><Label>Input group</Label><InputGroup.Prefix><Search size={14} /></InputGroup.Prefix><InputGroup.Input placeholder="Search stations" /><InputGroup.Suffix><Kbd><Kbd.Content>/</Kbd.Content></Kbd></InputGroup.Suffix></InputGroup>
  </div>)
}
function SelectionDemo() {
  const [r, setR] = useState('standard'); const [c, setC] = useState<string[]>(['dota2'])
  return (<div className="grid gap-5 sm:grid-cols-2">
    <Select placeholder="Choose zone" fullWidth><Label>Select</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{['Standard', 'Pro', 'VIP', 'Stream'].map(z => <ListBox.Item key={z} id={z} textValue={z}>{z}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select>
    <ComboBox fullWidth><Label>ComboBox</Label><ComboBox.InputGroup><Input placeholder="Type a game…" /><ComboBox.Trigger /></ComboBox.InputGroup><ComboBox.Popover><ListBox>{['Counter-Strike 2', 'Dota 2', 'VALORANT', 'Fortnite'].map(g => <ListBox.Item key={g} id={g} textValue={g}>{g}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></ComboBox.Popover></ComboBox>
    <RadioGroup value={r} onChange={setR}><Label>Radio group</Label>{[['standard', 'Standard · $3/h'], ['pro', 'Pro · $4.50/h'], ['vip', 'VIP · $7/h']].map(([v, l]) => <Radio key={v} value={v}><Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control>{l}</Radio.Content></Radio>)}</RadioGroup>
    <CheckboxGroup value={c} onChange={setC}><Label>Checkbox group</Label>{[['cs2', 'Counter-Strike 2'], ['dota2', 'Dota 2'], ['lol', 'League of Legends']].map(([v, l]) => <Checkbox key={v} value={v}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>{l}</Checkbox.Content></Checkbox>)}</CheckboxGroup>
    <Checkbox isIndeterminate><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>Indeterminate</Checkbox.Content></Checkbox>
    <Autocomplete placeholder="Pick a member" fullWidth><Label>Autocomplete</Label><Autocomplete.Trigger><Autocomplete.Value /><Autocomplete.Indicator /></Autocomplete.Trigger><Autocomplete.Popover><Autocomplete.Filter><SearchField autoFocus aria-label="Search" ><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search…" /></SearchField.Group></SearchField><ListBox>{['Karim Haddad', 'Lea Fontaine', 'Omar Siddiqui'].map(n => <ListBox.Item key={n} id={n} textValue={n}>{n}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Autocomplete.Filter></Autocomplete.Popover></Autocomplete>
  </div>)
}
function ControlsDemo() {
  return (<div className="grid gap-5 sm:grid-cols-2">
    <Slider defaultValue={40} step={10}><Label>Brightness</Label><Slider.Output /><Slider.Track><Slider.Fill /><Slider.Steps /><Slider.Thumb /></Slider.Track></Slider>
    <NumberField defaultValue={4} minValue={1}><Label>NumberField</Label><NumberField.Group><NumberField.DecrementButton /><NumberField.Input /><NumberField.IncrementButton /></NumberField.Group></NumberField>
    <div className="flex flex-col gap-3"><Switch defaultSelected><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Auto-lock idle PCs</Label></Switch.Content></Switch><Switch size="lg"><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Large switch</Label></Switch.Content></Switch></div>
    <SearchField><Label>SearchField</Label><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search…" /><SearchField.ClearButton /></SearchField.Group></SearchField>
    <div><div className="text-sm mb-2">InputOTP</div><InputOTP maxLength={6}><InputOTP.Group>{[0, 1, 2].map(i => <InputOTP.Slot key={i} index={i} />)}</InputOTP.Group><InputOTP.Separator /><InputOTP.Group>{[3, 4, 5].map(i => <InputOTP.Slot key={i} index={i} />)}</InputOTP.Group></InputOTP></div>
  </div>)
}
function DatesDemo() {
  return (<div className="grid gap-5 sm:grid-cols-3">
    <DateField><Label>DateField</Label><DateField.Group><DateField.Input>{s => <DateField.Segment segment={s} />}</DateField.Input></DateField.Group></DateField>
    <TimeField><Label>TimeField</Label><TimeField.Group><TimeField.Input>{s => <TimeField.Segment segment={s} />}</TimeField.Input></TimeField.Group></TimeField>
    <DatePicker><Label>DatePicker</Label><DateField.Group><DateField.Input>{s => <DateField.Segment segment={s} />}</DateField.Input><DateField.Suffix><DatePicker.Trigger><DatePicker.TriggerIndicator /></DatePicker.Trigger></DateField.Suffix></DateField.Group>
      <DatePicker.Popover><Calendar aria-label="Choose date"><Calendar.Header><Calendar.YearPickerTrigger><Calendar.YearPickerTriggerHeading /><Calendar.YearPickerTriggerIndicator /></Calendar.YearPickerTrigger><Calendar.NavButton slot="previous" /><Calendar.NavButton slot="next" /></Calendar.Header><Calendar.Grid><Calendar.GridHeader>{d => <Calendar.HeaderCell>{d}</Calendar.HeaderCell>}</Calendar.GridHeader><Calendar.GridBody>{d => <Calendar.Cell date={d} />}</Calendar.GridBody></Calendar.Grid></Calendar></DatePicker.Popover></DatePicker>
  </div>)
}
function TabsDemo() {
  const [v, setV] = useState<'primary' | 'secondary'>('primary')
  return (<div className="flex flex-col gap-3"><Seg label="Tab variant" value={v} set={setV} opts={['primary', 'secondary'] as const} />
    <Tabs variant={v}><Tabs.ListContainer><Tabs.List aria-label="Demo tabs">{['Overview', 'Telemetry', 'Games'].map(t => <Tabs.Tab key={t} id={t}>{t}<Tabs.Indicator /></Tabs.Tab>)}</Tabs.List></Tabs.ListContainer>{['Overview', 'Telemetry', 'Games'].map(t => <Tabs.Panel key={t} id={t} className="pt-3 text-sm text-muted">{t} panel content.</Tabs.Panel>)}</Tabs></div>)
}
function PaginationDemo() {
  const [p, setP] = useState(2)
  return <Pagination><Pagination.Summary>Page {p} of 5</Pagination.Summary><Pagination.Content><Pagination.Item><Pagination.Previous isDisabled={p === 1} onPress={() => setP(x => x - 1)}><Pagination.PreviousIcon />Prev</Pagination.Previous></Pagination.Item>{[1, 2, 3, 4, 5].map(n => <Pagination.Item key={n}><Pagination.Link isActive={n === p} onPress={() => setP(n)}>{n}</Pagination.Link></Pagination.Item>)}<Pagination.Item><Pagination.Next isDisabled={p === 5} onPress={() => setP(x => x + 1)}>Next<Pagination.NextIcon /></Pagination.Next></Pagination.Item></Pagination.Content></Pagination>
}
function ToastDemo() {
  return (<div className="flex flex-wrap gap-2">
    <Button variant="tertiary" onPress={() => toast('Default notification', { description: 'Something happened on the floor.' })}>Default</Button>
    <Button variant="tertiary" onPress={() => toast.info('Update available', { description: 'Counter-Strike 2 1.40.2.2 is ready to push.' })}>Info</Button>
    <Button variant="tertiary" onPress={() => toast.success('Session ended', { description: 'Charged $7.50' })}>Success</Button>
    <Button variant="tertiary" onPress={() => toast.warning('Low stock', { description: 'Monster Ultra is below its reorder level.' })}>Warning</Button>
    <Button variant="tertiary" onPress={() => toast.danger('PC-A07 offline', { description: 'No heartbeat for 3 hours.' })}>Danger</Button></div>)
}
function ProgressDemo() {
  const [v, setV] = useState(64)
  return (<div className="grid gap-5 sm:grid-cols-2">
    <div className="flex flex-col gap-4"><Slider value={v} onChange={x => setV(x as number)} aria-label="Value"><Label>Value</Label><Slider.Output /><Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track></Slider>
      <ProgressBar value={v} aria-label="Progress"><Label>ProgressBar</Label><ProgressBar.Output /><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
      <ProgressBar value={v} color="success" size="lg" aria-label="Success progress"><Label>Success · large</Label><ProgressBar.Output /><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
      <Meter value={v} color={v > 85 ? 'danger' : v > 65 ? 'warning' : 'success'} aria-label="Meter"><Label>Meter (thresholds)</Label><Meter.Output /><Meter.Track><Meter.Fill /></Meter.Track></Meter></div>
    <div className="flex items-center gap-6 justify-center"><ProgressCircle value={v} aria-label="Circle" size="lg"><ProgressCircle.Track><ProgressCircle.TrackCircle /><ProgressCircle.FillCircle /></ProgressCircle.Track></ProgressCircle><Spinner size="md" /><Spinner size="lg" color="accent" /></div>
  </div>)
}
function SkeletonDemo() { return <div className="grid gap-3 sm:grid-cols-2"><div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-3/5 rounded" /><Skeleton className="h-3 w-4/5 rounded" /></div></div><Skeleton className="h-16 rounded-xl" /></div> }
function OverlayDemo() {
  const [place, setPlace] = useState<'right' | 'left' | 'bottom' | 'top'>('right'); const [size, setSize] = useState<'xs' | 'sm' | 'md' | 'lg'>('sm')
  return (<div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center gap-3"><Seg label="Modal size" value={size} set={setSize} opts={['xs', 'sm', 'md', 'lg'] as const} /><Seg label="Drawer side" value={place} set={setPlace} opts={['right', 'left', 'bottom', 'top'] as const} /></div>
    <div className="flex flex-wrap gap-2">
      <Modal><Button variant="secondary">Open modal</Button><Modal.Backdrop><Modal.Container size={size}><Modal.Dialog><Modal.CloseTrigger /><Modal.Header><Modal.Heading>Session summary</Modal.Heading></Modal.Header><Modal.Body><p className="text-sm text-muted">Modals focus a single task and trap focus until dismissed.</p></Modal.Body><Modal.Footer><Button slot="close" variant="secondary">Cancel</Button><Button slot="close">Confirm</Button></Modal.Footer></Modal.Dialog></Modal.Container></Modal.Backdrop></Modal>
      <Drawer><Button variant="secondary">Open drawer</Button><Drawer.Backdrop><Drawer.Content placement={place}><Drawer.Dialog><Drawer.CloseTrigger /><Drawer.Header><Drawer.Heading>Station panel</Drawer.Heading></Drawer.Header><Drawer.Body><p className="text-sm text-muted">Drawers hold secondary detail without leaving the page.</p></Drawer.Body><Drawer.Footer><Button slot="close">Done</Button></Drawer.Footer></Drawer.Dialog></Drawer.Content></Drawer.Backdrop></Drawer>
      <AlertDialog><Button variant="danger-soft"><Trash2 size={15} />Delete…</Button><AlertDialog.Backdrop><AlertDialog.Container><AlertDialog.Dialog><AlertDialog.Header><AlertDialog.Icon status="danger" /><AlertDialog.Heading>Delete this profile?</AlertDialog.Heading></AlertDialog.Header><AlertDialog.Body><p>This cannot be undone.</p></AlertDialog.Body><AlertDialog.Footer><Button slot="close" variant="tertiary">Cancel</Button><Button slot="close" variant="danger">Delete</Button></AlertDialog.Footer></AlertDialog.Dialog></AlertDialog.Container></AlertDialog.Backdrop></AlertDialog>
      <Popover><Button variant="tertiary">Popover</Button><Popover.Content className="max-w-64"><Popover.Dialog><Popover.Heading>Quick note</Popover.Heading><p className="mt-1 text-sm text-muted">Popovers anchor small forms to a trigger.</p></Popover.Dialog></Popover.Content></Popover>
      <Tooltip delay={0}><Button variant="tertiary" isIconOnly aria-label="Bookmark"><Bookmark size={15} /></Button><Tooltip.Content><p>Tooltip text</p></Tooltip.Content></Tooltip>
    </div></div>)
}
function MenuDemo() {
  return (<div className="flex flex-wrap gap-3">
    <Dropdown><Button variant="secondary">Actions<ChevronDown size={14} /></Button><Dropdown.Popover><Dropdown.Menu onAction={k => toast(`Chose ${String(k)}`)}><Dropdown.Item id="open" textValue="Open"><Label>Open</Label><Kbd className="ms-auto" slot="keyboard" variant="light"><Kbd.Content>↵</Kbd.Content></Kbd></Dropdown.Item><Dropdown.Item id="dup" textValue="Duplicate"><Label>Duplicate</Label></Dropdown.Item><Separator /><Dropdown.Item id="del" textValue="Delete" variant="danger"><Label>Delete</Label></Dropdown.Item></Dropdown.Menu></Dropdown.Popover></Dropdown>
    <ButtonGroup><Button variant="secondary">Merge</Button><Dropdown><Button isIconOnly variant="secondary" aria-label="More options"><ButtonGroup.Separator /><ChevronDown size={14} /></Button><Dropdown.Popover placement="bottom end"><Dropdown.Menu><Dropdown.Item id="a" textValue="Squash"><Label>Squash</Label></Dropdown.Item><Dropdown.Item id="b" textValue="Rebase"><Label>Rebase</Label></Dropdown.Item></Dropdown.Menu></Dropdown.Popover></Dropdown></ButtonGroup>
    <Toolbar aria-label="Formatting"><ToggleButtonGroup selectionMode="multiple" size="sm"><ToggleButton isIconOnly id="b" aria-label="Bold"><Bold size={14} /></ToggleButton><ToggleButton isIconOnly id="i" aria-label="Italic"><ToggleButtonGroup.Separator /><Italic size={14} /></ToggleButton><ToggleButton isIconOnly id="u" aria-label="Underline"><ToggleButtonGroup.Separator /><Underline size={14} /></ToggleButton></ToggleButtonGroup></Toolbar>
  </div>)
}
function StationsDemo() {
  const base = useStore(s => s.stations[0]); const games = useStore(s => s.games)
  const mk = (status: StationStatus, extra: Partial<Station> = {}): Station => ({ ...base, id: status.slice(0, 3).toUpperCase(), status, member: status === 'in-session' ? 'k4rim' : undefined, sessionStartedAt: status === 'in-session' ? Date.now() - 95 * 60e3 : undefined, reservedFor: 'Lea Fontaine', reservedAt: '20:30', ...extra })
  const list: Station[] = [mk('available'), mk('in-session'), mk('reserved'), mk('offline'), mk('maintenance')]
  return (<div className="grid grid-cols-2 sm:grid-cols-5 gap-3">{list.map(s => <div key={s.status} className="h-24"><StationTile st={s} onOpen={() => toast(`Open ${s.status} station`)} /></div>)}<div className="col-span-full flex flex-wrap gap-3 items-center"><KestrelChip />{(['available', 'in-session', 'reserved', 'offline', 'maintenance'] as StationStatus[]).map(s => <StatusChip key={s} status={s} />)}<span className="flex -space-x-2">{games.slice(0, 5).map(g => <GameThumb key={g.id} game={g} size={30} className="ring-2 ring-surface" />)}</span></div></div>)
}

function Swatches() {
  const names = TOKENS.filter(t => !t.key.endsWith('foreground') || t.key === 'foreground').map(t => t.key)
  return <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">{names.map(n => <div key={n} className="flex flex-col gap-1"><div className="h-12 rounded-lg border border-border" style={{ background: `var(--${n})` }} /><span className="num text-[11px] text-muted truncate">--{n}</span></div>)}</div>
}

const DEMOS = (): Demo[] => [
  { id: 'colors', cat: 'Foundations', title: 'Colour tokens', kind: 'HeroUI', desc: 'HeroUI v3 semantic variables. Edit them live in the Appearance Studio.', node: <Swatches />, wide: true },
  { id: 'type', cat: 'Foundations', title: 'Typography', kind: 'Composed', desc: 'Interface font + a monospace face for numbers and code.', node: <div className="flex flex-col gap-1.5"><div className="text-3xl font-semibold tracking-tight">Display 30</div><div className="text-xl font-semibold">Heading 20</div><div className="text-base">Body 16 — Friday finals start at 20:00.</div><div className="text-sm text-muted">Secondary 14 — 24 PCs · 18 players online</div><div className="eyebrow">Eyebrow label</div><div className="num text-lg">$1,284.50 · 03h 25m · v1.40.2.1</div></div> },
  { id: 'shape', cat: 'Foundations', title: 'Radius, borders & elevation', kind: 'Composed', desc: 'Driven by --radius, --border-width and the shadow tokens.', node: <div className="flex flex-wrap gap-4">{['rounded-sm', 'rounded-lg', 'rounded-2xl'].map(r => <div key={r} className={`size-20 bg-surface border border-border ${r}`} style={{ boxShadow: 'var(--surface-shadow)' }} />)}<div className="size-20 rounded-xl bg-overlay border border-border grid place-items-center text-xs" style={{ boxShadow: 'var(--overlay-shadow)' }}>overlay</div></div> },
  { id: 'btn', cat: 'Actions', title: 'Button', kind: 'HeroUI', desc: 'Variants, sizes, icon-only, pending and disabled.', node: <ButtonsDemo /> },
  { id: 'toggle', cat: 'Actions', title: 'Menus, button groups & toolbar', kind: 'HeroUI', desc: 'Dropdown, ButtonGroup with split action, Toolbar with ToggleButtonGroup.', node: <MenuDemo /> },
  { id: 'link', cat: 'Actions', title: 'Link, CloseButton & Kbd', kind: 'HeroUI', desc: 'Inline link with icon, dismiss button and keyboard hints.', node: <div className="flex flex-wrap items-center gap-6"><Link href="#/ui-showcase">Read the docs<Link.Icon /></Link><CloseButton aria-label="Dismiss" /><span className="flex gap-2"><Kbd><Kbd.Abbr keyValue="ctrl" /><Kbd.Content>K</Kbd.Content></Kbd><Kbd><Kbd.Abbr keyValue="shift" /><Kbd.Content>P</Kbd.Content></Kbd></span></div> },
  { id: 'inputs', cat: 'Forms', title: 'Text inputs', kind: 'HeroUI', desc: 'TextField, TextArea, InputGroup, disabled and invalid states.', node: <InputsDemo />, wide: true },
  { id: 'select', cat: 'Forms', title: 'Selection controls', kind: 'HeroUI', desc: 'Select, ComboBox, Autocomplete, RadioGroup, CheckboxGroup.', node: <SelectionDemo />, wide: true },
  { id: 'controls', cat: 'Forms', title: 'Slider, number, switch, OTP', kind: 'HeroUI', desc: 'Value controls.', node: <ControlsDemo />, wide: true },
  { id: 'dates', cat: 'Forms', title: 'Date & time', kind: 'HeroUI', desc: 'DateField, TimeField and DatePicker with Calendar.', node: <DatesDemo />, wide: true },
  { id: 'tabs', cat: 'Navigation', title: 'Tabs', kind: 'HeroUI', desc: 'Primary and secondary variants.', node: <TabsDemo /> },
  { id: 'crumbs', cat: 'Navigation', title: 'Breadcrumbs & pagination', kind: 'HeroUI', desc: 'Location trail and paging.', node: <div className="flex flex-col gap-4"><Breadcrumbs><Breadcrumbs.Item href="#/">Overview</Breadcrumbs.Item><Breadcrumbs.Item href="#/games">Games</Breadcrumbs.Item><Breadcrumbs.Item>Updates</Breadcrumbs.Item></Breadcrumbs><PaginationDemo /></div> },
  { id: 'cmd', cat: 'Navigation', title: 'Command palette', kind: 'Composed', desc: 'Built from Modal + SearchField + ListBox. Press Ctrl K anywhere.', node: <Button variant="secondary" onPress={() => useStore.setState({ commandOpen: true })}><Search size={15} />Open command palette<Kbd className="ms-2"><Kbd.Abbr keyValue="ctrl" /><Kbd.Content>K</Kbd.Content></Kbd></Button> },
  { id: 'alerts', cat: 'Feedback', title: 'Alerts', kind: 'HeroUI', desc: 'Five statuses.', node: <div className="grid gap-2">{(['default', 'accent', 'success', 'warning', 'danger'] as const).map(s => <Alert key={s} status={s}><Alert.Indicator /><Alert.Content><Alert.Title>{s[0].toUpperCase() + s.slice(1)} alert</Alert.Title><Alert.Description>Clear, short supporting text.</Alert.Description></Alert.Content></Alert>)}</div>, wide: true },
  { id: 'toasts', cat: 'Feedback', title: 'Toasts', kind: 'HeroUI', desc: 'Triggered through the global toast queue.', node: <ToastDemo /> },
  { id: 'progress', cat: 'Feedback', title: 'Progress, meter & spinner', kind: 'HeroUI', desc: 'Determinate feedback and loading indicators.', node: <ProgressDemo />, wide: true },
  { id: 'skeleton', cat: 'Feedback', title: 'Skeleton & empty state', kind: 'Composed', desc: 'Loading placeholders and an empty state.', node: <div className="grid gap-4"><SkeletonDemo /><EmptyState title="No matches" text="Empty states explain what to do next." /></div> },
  { id: 'overlays', cat: 'Overlays', title: 'Modal, drawer, alert dialog, popover', kind: 'HeroUI', desc: 'Choose the size and side, then open them.', node: <OverlayDemo />, wide: true },
  { id: 'table', cat: 'Data display', title: 'Table', kind: 'Composed', desc: 'HeroUI Table wrapped with sorting, selection and pagination (DataTable).', node: <DemoTable />, wide: true },
  { id: 'chips', cat: 'Data display', title: 'Chip, badge, avatar', kind: 'HeroUI', desc: 'Statuses, counts and identity.', node: <div className="flex flex-col gap-4"><div className="flex flex-wrap gap-2">{(['default', 'accent', 'success', 'warning', 'danger'] as const).flatMap(c => (['primary', 'soft'] as const).map(v => <Chip key={c + v} color={c} variant={v}>{c} {v}</Chip>))}</div><div className="flex items-center gap-6"><Badge.Anchor><Avatar><Avatar.Fallback>KH</Avatar.Fallback></Avatar><Badge color="danger" size="sm">5</Badge></Badge.Anchor><AvatarGroup><Avatar><Avatar.Fallback>LF</Avatar.Fallback></Avatar><Avatar><Avatar.Fallback>OS</Avatar.Fallback></Avatar><Avatar><Avatar.Fallback>NP</Avatar.Fallback></Avatar></AvatarGroup><span className="flex gap-1.5"><ColorSwatch color="#3b82f6" size="sm" /><ColorSwatch color="#22c55e" size="sm" /><ColorSwatch color="#f59e0b" size="sm" /></span></div></div>, wide: true },
  { id: 'cards', cat: 'Data display', title: 'Cards & stat tiles', kind: 'HeroUI', desc: 'Card variants and the StatTile used on every page.', node: <div className="grid gap-3 sm:grid-cols-4">{(['default', 'secondary', 'tertiary'] as const).map(v => <Card key={v} variant={v} className="p-3"><Card.Title className="text-sm capitalize">{v}</Card.Title><Card.Description>Surface level</Card.Description></Card>)}<StatTile label="Revenue" value="$1,284" hint="Today" tone="success" /></div>, wide: true },
  { id: 'accordion', cat: 'Layout', title: 'Accordion & disclosure', kind: 'HeroUI', desc: 'Collapsible regions.', node: <div className="grid gap-4 sm:grid-cols-2"><Accordion defaultExpandedKeys={['a']}>{[['a', 'What does /MIR do?', 'Mirrors the source folder, deleting extra files at the destination.'], ['b', 'What does /Z do?', 'Restartable mode: copies resume after a network drop.']].map(([k, t, b]) => <Accordion.Item key={k} id={k}><Accordion.Heading><Accordion.Trigger>{t}<Accordion.Indicator /></Accordion.Trigger></Accordion.Heading><Accordion.Panel><Accordion.Body>{b}</Accordion.Body></Accordion.Panel></Accordion.Item>)}</Accordion><Disclosure><Disclosure.Heading><Disclosure.Trigger>Advanced options<Disclosure.Indicator /></Disclosure.Trigger></Disclosure.Heading><Disclosure.Content><p className="text-sm text-muted p-2">Hidden until expanded.</p></Disclosure.Content></Disclosure></div>, wide: true },
  { id: 'sep', cat: 'Layout', title: 'Separator, surface & scroll shadow', kind: 'HeroUI', desc: 'Structure without extra boxes.', node: <div className="grid gap-4 sm:grid-cols-2"><Surface className="p-4 rounded-xl"><div className="text-sm">Surface</div><Separator className="my-3" /><div className="flex h-5 items-center gap-3 text-sm"><span>A</span><Separator orientation="vertical" /><span>B</span><Separator orientation="vertical" /><span>C</span></div></Surface><ScrollShadow className="max-h-32 p-3 rounded-xl border border-separator">{Array.from({ length: 12 }, (_, i) => <p key={i} className="text-sm text-muted py-1">Scrollable line {i + 1}</p>)}</ScrollShadow></div>, wide: true },
  { id: 'stations', cat: 'Lounge components', title: 'Station tiles & status', kind: 'Custom', desc: 'The floor-map tile in every status, plus the shared status and Kestrel chips.', node: <StationsDemo />, wide: true },
]

function DemoTable() {
  const rows = useStore(s => s.stations).slice(0, 14)
  return <DataTable<Station> label="Stations demo" rows={rows} rowId={s => s.id} pageSize={5} selectable minWidth={560} initialSort={{ id: 'name', dir: 'ascending' }} variant="secondary"
    columns={[{ id: 'name', label: 'PC', rowHeader: true, sort: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), cell: s => <span className="num font-medium">{s.name}</span> }, { id: 'zone', label: 'Zone', sort: (a, b) => a.zone.localeCompare(b.zone), cell: s => s.zone }, { id: 'status', label: 'Status', cell: s => <StatusChip status={s.status} /> }, { id: 'cpu', label: 'CPU', align: 'end', sort: (a, b) => a.cpu - b.cpu, cell: s => <span className="num">{s.cpu}%</span> }]} />
}

export default function Showcase() {
  const demos = useMemo(DEMOS, [])
  const cats = [...new Set(demos.map(d => d.cat))]
  const [cat, setCat] = useState(cats[0]); const [q, setQ] = useState('')
  const list = q.trim() ? demos.filter(d => `${d.title} ${d.desc} ${d.cat} ${d.kind}`.toLowerCase().includes(q.toLowerCase())) : demos.filter(d => d.cat === cat)
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Design system" title="UI Showcase" subtitle="Every component here is a live HeroUI v3 instance, using the same theme as the app. Change colours in the Appearance Studio and watch them update." />
      <div className="grid gap-4 lg:grid-cols-[220px_1fr] items-start">
        <aside className="lg:sticky lg:top-4 flex flex-col gap-3">
          <SearchField aria-label="Search components" value={q} onChange={setQ}><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search components" /><SearchField.ClearButton /></SearchField.Group></SearchField>
          <div className="lg:hidden"><Select value={cat} onChange={v => { setCat(String(v)); setQ('') }} aria-label="Category" fullWidth variant="secondary"><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger><Select.Popover><ListBox>{cats.map(c => <ListBox.Item key={c} id={c} textValue={c}>{c}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover></Select></div>
          <nav aria-label="Categories" className="hidden lg:flex flex-col gap-0.5">
            {cats.map(c => <Button key={c} variant={!q && cat === c ? 'secondary' : 'ghost'} className="justify-between h-9" aria-current={!q && cat === c ? 'true' : undefined} onPress={() => { setCat(c); setQ('') }}>{c}<span className="num text-xs text-muted">{demos.filter(d => d.cat === c).length}</span></Button>)}
          </nav>
        </aside>
        <div className="grid gap-3 xl:grid-cols-2 min-w-0">
          {list.length === 0 && <Card className="xl:col-span-2 p-10"><EmptyState title="No components match" text="Try “button”, “table” or “drawer”." /></Card>}
          {list.map(d => (
            <Card key={d.id} className={`p-4 gap-3 min-w-0 ${d.wide ? 'xl:col-span-2' : ''}`}>
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><Card.Title>{d.title}</Card.Title><Card.Description>{d.desc}</Card.Description></div><Chip size="sm" variant="soft" color={d.kind === 'HeroUI' ? 'accent' : d.kind === 'Composed' ? 'success' : 'default'}>{d.kind === 'HeroUI' ? 'Native HeroUI' : d.kind === 'Composed' ? 'HeroUI composition' : 'Lounge component'}</Chip></div>
              <Separator />
              {d.node}
            </Card>))}
        </div>
      </div>
    </div>
  )
}
export { Mail }
