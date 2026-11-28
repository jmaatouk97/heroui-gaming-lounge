import { useMemo, useRef, useState } from 'react'
import { Button, Card, Chip, ColorArea, ColorField, ColorPicker, ColorSlider, ColorSwatch, Description, Drawer, Input, Label, ListBox, ProgressBar, Select, Separator, Slider, Switch, Tabs, TextArea, TextField, ToggleButton, ToggleButtonGroup, Tooltip, parseColor, toast } from '@heroui/react'
import type { Color } from '@heroui/react'
import { Check, Copy, Download, Moon, RotateCcw, Save, Sun, Trash2, Upload, Copy as Dup } from 'lucide-react'
import { useUi } from '@/store/useUi'
import { ModeSwitch } from './Shell'
import { FONTS_MONO, FONTS_SANS, PRESETS, TOKENS, TOKEN_GROUPS, contrast, readTokenHex, type Density, type MotionLevel } from '@/lib/theme'

/* One editable HeroUI colour token: swatch + picker, hex field, per-token reset */
function TokenRow({ mode, tkey, label, hint, hex, overridden }: { mode: 'light' | 'dark'; tkey: string; label: string; hint?: string; hex: string; overridden: boolean }) {
  const setToken = useUi(s => s.setToken); const resetToken = useUi(s => s.resetToken)
  const [draft, setDraft] = useState<Color | null>(null)
  const color = useMemo(() => { try { return parseColor(hex) } catch { return parseColor('#000000') } }, [hex])
  const commit = (c: Color | null) => { if (c) setToken(mode, tkey, c.toString('hex')) }
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      <ColorPicker value={color} onChange={commit}>
        <ColorPicker.Trigger aria-label={`Pick ${label} colour`}><ColorSwatch size="md" /></ColorPicker.Trigger>
        <ColorPicker.Popover className="w-64">
          <ColorArea aria-label={`${label} saturation and brightness`} className="max-w-full" colorSpace="hsb" xChannel="saturation" yChannel="brightness"><ColorArea.Thumb /></ColorArea>
          <ColorSlider channel="hue" className="gap-1 px-1" colorSpace="hsb" aria-label={`${label} hue`}><ColorSlider.Track><ColorSlider.Thumb /></ColorSlider.Track></ColorSlider>
        </ColorPicker.Popover>
      </ColorPicker>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium flex items-center gap-1.5 truncate">{label}{overridden && <span className="size-1.5 rounded-full bg-accent shrink-0" title="Customised" />}</div>
        {hint && <div className="text-[11px] text-muted truncate">{hint}</div>}
      </div>
      <ColorField aria-label={`${label} hex`} value={draft ?? color} onChange={c => { setDraft(c); if (c) commit(c) }} onBlur={() => setDraft(null)} className="w-[108px]">
        <ColorField.Group variant="secondary"><ColorField.Input className="num text-xs" /></ColorField.Group>
      </ColorField>
      <Tooltip delay={300}>
        <Button isIconOnly size="sm" variant="ghost" aria-label={`Reset ${label}`} isDisabled={!overridden} onPress={() => resetToken(mode, tkey)}><RotateCcw size={13} /></Button>
        <Tooltip.Content><p>Reset to preset</p></Tooltip.Content>
      </Tooltip>
    </div>
  )
}

function ColorsTab() {
  const a = useUi(s => s.appearance); const resetMode = useUi(s => s.resetMode)
  const [editing, setEditing] = useState<'light' | 'dark'>(a.mode === 'dark' ? 'dark' : 'light')
  const ov = a[editing]
  const hexes = useMemo(() => Object.fromEntries(TOKENS.map(t => [t.key, ov[t.key] ?? readTokenHex(t.key, editing)])), [ov, editing, a.radius]) // eslint-disable-line react-hooks/exhaustive-deps
  const cr = contrast(hexes['accent'], hexes['accent-foreground']), cr2 = contrast(hexes['foreground'], hexes['background']), cr3 = contrast(hexes['muted'], hexes['background'])
  const badge = (v: number) => <Chip size="sm" variant="soft" color={v >= 4.5 ? 'success' : v >= 3 ? 'warning' : 'danger'}>{v.toFixed(1)}:1 {v >= 4.5 ? 'AA' : v >= 3 ? 'Large only' : 'Fail'}</Chip>
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1"><span className="eyebrow">Editing palette</span>
          <ToggleButtonGroup aria-label="Palette being edited" selectionMode="single" disallowEmptySelection selectedKeys={new Set([editing])} onSelectionChange={k => { const v = [...k][0] as 'light' | 'dark'; if (v) setEditing(v) }}>
            <ToggleButton id="light"><Sun size={14} />Light</ToggleButton><ToggleButton id="dark"><ToggleButtonGroup.Separator /><Moon size={14} />Dark</ToggleButton>
          </ToggleButtonGroup></div>
        <Button size="sm" variant="tertiary" isDisabled={!Object.keys(ov).length} onPress={() => resetMode(editing)}><RotateCcw size={13} />Reset {editing}</Button>
      </div>
      <p className="text-xs text-muted">Light and dark palettes are stored separately. Values are the HeroUI v3 CSS variables (<code className="num">--accent</code>, <code className="num">--surface</code>…), so every component follows instantly. The switch above only chooses which palette you edit; use the header toggle to view it.</p>
      <div className="grid grid-cols-1 gap-1.5 text-xs">
        <div className="flex items-center justify-between"><span>Accent text on accent</span>{badge(cr)}</div>
        <div className="flex items-center justify-between"><span>Foreground on background</span>{badge(cr2)}</div>
        <div className="flex items-center justify-between"><span>Muted text on background</span>{badge(cr3)}</div>
      </div>
      {TOKEN_GROUPS.map(g => (
        <section key={g} aria-label={g}>
          <div className="eyebrow pb-1 border-b border-separator">{g}</div>
          {TOKENS.filter(t => t.group === g).map(t => <TokenRow key={`${editing}-${t.key}`} mode={editing} tkey={t.key} label={t.label} hint={t.hint} hex={hexes[t.key]} overridden={t.key in ov} />)}
        </section>
      ))}
    </div>
  )
}

function PresetsTab() {
  const a = useUi(s => s.appearance); const applyPreset = useUi(s => s.applyPreset)
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted">Presets replace both palettes and the corner radius. Colour edits afterwards switch the preset to “Custom”.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {PRESETS.map(p => {
          const on = a.preset === p.id; const acc = p.light.accent ?? '#338ef7'; const accD = p.dark.accent ?? acc
          return (
            <button key={p.id} type="button" onClick={() => applyPreset(p.id)} aria-pressed={on} className={`text-start rounded-xl border p-3 flex flex-col gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-focus ${on ? 'border-accent bg-accent/[0.06]' : 'border-border hover:bg-default'}`}>
              <div className="flex items-center gap-1.5"><span className="size-5 rounded-full border border-border" style={{ background: p.id === 'heroui' ? 'var(--default)' : p.light.background ?? '#f5f5f5' }} /><span className="size-5 rounded-full" style={{ background: acc }} /><span className="size-5 rounded-full border border-border" style={{ background: accD }} />{on && <Check size={15} className="ms-auto text-accent" />}</div>
              <div><div className="font-medium text-sm">{p.name}</div><div className="text-xs text-muted">{p.note}</div></div>
            </button>
          )
        })}
        <div className={`rounded-xl border p-3 text-sm ${a.preset === 'custom' ? 'border-accent bg-accent/[0.06]' : 'border-dashed border-border text-muted'}`}><div className="font-medium">Custom</div><div className="text-xs text-muted">Your own edits{a.preset === 'custom' ? ' (active)' : ''}</div></div>
      </div>
    </div>
  )
}

const seg = (id: string, label: string, first = false) => <ToggleButton key={id} id={id}>{!first && <ToggleButtonGroup.Separator />}{label}</ToggleButton>

function TypeShapeTab() {
  const a = useUi(s => s.appearance); const patch = useUi(s => s.patch)
  const sel = (v: string, set: (x: string) => void, label: string, opts: string[]) => (
    <Select value={v} onChange={k => k && set(String(k))} variant="secondary" fullWidth aria-label={label}>
      <Label>{label}</Label><Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
      <Select.Popover><ListBox>{opts.map(o => <ListBox.Item key={o} id={o} textValue={o}><span style={{ fontFamily: `"${o}"` }}>{o}</span><ListBox.ItemIndicator /></ListBox.Item>)}</ListBox></Select.Popover>
    </Select>
  )
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3"><div className="eyebrow">Typography</div>
        {sel(a.fontSans, v => patch({ fontSans: v }), 'Interface font', FONTS_SANS)}
        {sel(a.fontMono, v => patch({ fontMono: v }), 'Numbers & code font', FONTS_MONO)}
        <Slider value={a.fontScale} onChange={v => patch({ fontScale: v as number })} minValue={0.88} maxValue={1.2} step={0.02} aria-label="Type scale"><Label>Type scale</Label><Slider.Output>{({ state }) => `${Math.round((state.values[0] as number) * 100)}%`}</Slider.Output><Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track></Slider>
        <Card variant="secondary" className="p-3 gap-1"><div className="text-lg font-semibold">Friday finals — 24 PCs live</div><div className="text-sm text-muted">Pro zone is at capacity. Next session starts in 12 minutes.</div><div className="num text-sm">$128.50 · 03h 25m · v1.40.2.1</div></Card>
      </section>
      <Separator />
      <section className="flex flex-col gap-3"><div className="eyebrow">Shape</div>
        <ToggleButtonGroup aria-label="Corner presets" selectionMode="single" disallowEmptySelection fullWidth selectedKeys={new Set([String(a.radius)])} onSelectionChange={k => { const v = [...k][0]; if (v) patch({ radius: Number(v) }) }}>
          {[['0.125', 'Sharp'], ['0.375', 'Subtle'], ['0.5', 'Default'], ['0.75', 'Rounded'], ['1', 'Soft']].map(([v, l], i) => seg(v, l, i === 0))}
        </ToggleButtonGroup>
        <Slider value={a.radius} onChange={v => patch({ radius: v as number })} minValue={0} maxValue={1.25} step={0.025} aria-label="Corner radius"><Label>Corner radius</Label><Slider.Output>{({ state }) => `${(state.values[0] as number).toFixed(2)} rem`}</Slider.Output><Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track></Slider>
        <Slider value={a.fieldRadius} onChange={v => patch({ fieldRadius: v as number })} minValue={0.5} maxValue={2} step={0.1} aria-label="Field roundness"><Label>Form field roundness</Label><Slider.Output>{({ state }) => `×${(state.values[0] as number).toFixed(1)}`}</Slider.Output><Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track></Slider>
        <div className="flex flex-col gap-1.5"><span className="text-sm">Border width</span>
          <ToggleButtonGroup aria-label="Border width" selectionMode="single" disallowEmptySelection selectedKeys={new Set([String(a.borderWidth)])} onSelectionChange={k => { const v = [...k][0]; if (v) patch({ borderWidth: Number(v) }) }}>{[['0', 'None'], ['1', '1 px'], ['2', '2 px']].map(([v, l], i) => seg(v, l, i === 0))}</ToggleButtonGroup></div>
        <Switch isSelected={a.shadows} onChange={v => patch({ shadows: v })}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Surface shadows</Label><Description>Subtle elevation on cards and fields (light mode).</Description></Switch.Content></Switch>
      </section>
      <Separator />
      <section className="flex flex-col gap-3"><div className="eyebrow">Density & motion</div>
        <div className="flex flex-col gap-1.5"><span className="text-sm">Page density</span>
          <ToggleButtonGroup aria-label="Density" selectionMode="single" disallowEmptySelection fullWidth selectedKeys={new Set([a.density])} onSelectionChange={k => { const v = [...k][0] as Density; if (v) patch({ density: v }) }}>{[['compact', 'Compact'], ['standard', 'Standard'], ['comfortable', 'Comfortable']].map(([v, l], i) => seg(v, l, i === 0))}</ToggleButtonGroup></div>
        <div className="flex flex-col gap-1.5"><span className="text-sm">Animation</span>
          <ToggleButtonGroup aria-label="Motion" selectionMode="single" disallowEmptySelection fullWidth selectedKeys={new Set([a.motion])} onSelectionChange={k => { const v = [...k][0] as MotionLevel; if (v) patch({ motion: v }) }}>{[['full', 'Full'], ['subtle', 'Subtle'], ['off', 'Off']].map(([v, l], i) => seg(v, l, i === 0))}</ToggleButtonGroup>
          <span className="text-xs text-muted">Your system’s “reduce motion” setting is always respected.</span></div>
      </section>
    </div>
  )
}

function ThemesTab() {
  const saved = useUi(s => s.saved); const { saveTheme, loadTheme, renameTheme, duplicateTheme, deleteTheme, importTheme, exportTheme, resetAll } = useUi.getState()
  const [name, setName] = useState(''); const [json, setJson] = useState(''); const [err, setErr] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const download = () => { const b = new Blob([exportTheme()], { type: 'application/json' }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = 'arena-theme.json'; l.click(); URL.revokeObjectURL(u); toast.success('Theme exported', { description: 'arena-theme.json' }) }
  const apply = (text: string) => { const r = importTheme(text); if (r.ok) { setErr(''); setJson(''); toast.success('Theme imported') } else setErr(r.error || 'Import failed') }
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2"><div className="eyebrow">Save current look</div>
        <div className="flex gap-2 items-end"><TextField className="flex-1" value={name} onChange={setName} aria-label="Theme name"><Input placeholder="e.g. Night shift" variant="secondary" /></TextField>
          <Button onPress={() => { useUi.getState().saveTheme(name); setName(''); toast.success('Theme saved') }}><Save size={15} />Save</Button></div></section>
      <section className="flex flex-col gap-2"><div className="eyebrow">Saved themes ({saved.length})</div>
        {saved.length === 0 && <p className="text-sm text-muted">Nothing saved yet. Customise colours, then save them here.</p>}
        {saved.map(t => (
          <div key={t.id} className="flex items-center gap-1.5 rounded-xl border border-separator p-2">
            <span className="size-5 rounded-full shrink-0" style={{ background: t.appearance.light.accent ?? 'var(--accent)' }} />
            <TextField className="flex-1 min-w-0" value={t.name} onChange={v => renameTheme(t.id, v)} aria-label="Rename theme"><Input variant="secondary" /></TextField>
            <Button size="sm" variant="secondary" onPress={() => { loadTheme(t.id); toast(`Applied “${t.name}”`) }}>Apply</Button>
            <Tooltip delay={300}><Button isIconOnly size="sm" variant="ghost" aria-label={`Duplicate ${t.name}`} onPress={() => duplicateTheme(t.id)}><Dup size={14} /></Button><Tooltip.Content><p>Duplicate</p></Tooltip.Content></Tooltip>
            <Tooltip delay={300}><Button isIconOnly size="sm" variant="ghost" aria-label={`Delete ${t.name}`} onPress={() => deleteTheme(t.id)}><Trash2 size={14} /></Button><Tooltip.Content><p>Delete</p></Tooltip.Content></Tooltip>
          </div>))}
      </section>
      <Separator />
      <section className="flex flex-col gap-2"><div className="eyebrow">Export / import</div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onPress={download}><Download size={15} />Download JSON</Button>
          <Button variant="tertiary" onPress={() => { navigator.clipboard?.writeText(exportTheme()); toast.success('Copied to clipboard') }}><Copy size={15} />Copy JSON</Button>
          <Button variant="tertiary" onPress={() => fileRef.current?.click()}><Upload size={15} />Import file</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Import theme file" onChange={async e => { const f = e.target.files?.[0]; if (f) apply(await f.text()); e.target.value = '' }} />
        </div>
        <TextField value={json} onChange={setJson} aria-label="Paste theme JSON" isInvalid={!!err}><TextArea variant="secondary" rows={4} placeholder="…or paste theme JSON here" className="num text-xs" /></TextField>
        {err && <p className="text-xs text-danger" role="alert">{err}</p>}
        <Button className="self-start" variant="secondary" isDisabled={!json.trim()} onPress={() => apply(json)}>Apply pasted JSON</Button>
      </section>
      <Separator />
      <Button variant="danger-soft" className="self-start" onPress={() => { resetAll(); toast('Appearance restored to HeroUI defaults') }}><RotateCcw size={14} />Restore HeroUI defaults</Button>
    </div>
  )
}

function LivePreview() {
  return (
    <div className="rounded-xl border border-separator bg-background p-3 flex flex-col gap-2.5" aria-label="Live preview">
      <div className="flex flex-wrap items-center gap-2"><Button size="sm">Primary</Button><Button size="sm" variant="secondary">Secondary</Button><Button size="sm" variant="tertiary">Tertiary</Button><Button size="sm" variant="danger">Danger</Button></div>
      <div className="flex flex-wrap items-center gap-2"><Chip color="accent" variant="soft" size="sm">In session</Chip><Chip color="success" variant="soft" size="sm">Available</Chip><Chip color="warning" variant="soft" size="sm">Reserved</Chip><Chip color="danger" variant="soft" size="sm">Offline</Chip><Chip size="sm" variant="soft">Maintenance</Chip></div>
      <div className="flex items-center gap-3"><ProgressBar aria-label="Preview progress" value={64} className="flex-1" size="sm"><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar><Switch defaultSelected size="sm" aria-label="Preview switch"><Switch.Control><Switch.Thumb /></Switch.Control></Switch></div>
    </div>
  )
}

export function AppearanceStudio() {
  const open = useUi(s => s.studioOpen); const setOpen = useUi(s => s.setStudioOpen)
  const preset = useUi(s => s.appearance.preset)
  return (
    <Drawer.Backdrop isOpen={open} onOpenChange={setOpen}>
      <Drawer.Content placement="right">
        <Drawer.Dialog className="w-full sm:w-[520px]" aria-label="Appearance Studio">
          <Drawer.CloseTrigger />
          <Drawer.Header>
            <div className="flex items-center gap-2 pe-8"><Drawer.Heading>Appearance Studio</Drawer.Heading><Chip size="sm" variant="soft">{preset === 'custom' ? 'Custom' : PRESETS.find(p => p.id === preset)?.name}</Chip></div>
            <div className="flex items-center justify-between gap-3 mt-1"><span className="text-xs text-muted">Edits the real HeroUI tokens used across the whole app. Saved on this device.</span><ModeSwitch compact /></div>
          </Drawer.Header>
          <Drawer.Body className="flex flex-col gap-4 pt-1">
            <LivePreview />
            <Tabs defaultSelectedKey="presets">
              <Tabs.ListContainer><Tabs.List aria-label="Studio sections">
                <Tabs.Tab id="presets">Presets<Tabs.Indicator /></Tabs.Tab><Tabs.Tab id="colors">Colors<Tabs.Indicator /></Tabs.Tab>
                <Tabs.Tab id="type">Type & shape<Tabs.Indicator /></Tabs.Tab><Tabs.Tab id="themes">Themes<Tabs.Indicator /></Tabs.Tab>
              </Tabs.List></Tabs.ListContainer>
              <Tabs.Panel id="presets" className="pt-4"><PresetsTab /></Tabs.Panel>
              <Tabs.Panel id="colors" className="pt-4"><ColorsTab /></Tabs.Panel>
              <Tabs.Panel id="type" className="pt-4"><TypeShapeTab /></Tabs.Panel>
              <Tabs.Panel id="themes" className="pt-4"><ThemesTab /></Tabs.Panel>
            </Tabs>
          </Drawer.Body>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}
