import { useState } from 'react'
import { AlertDialog, Alert, Button, Card, Chip, Description, Input, Label, NumberField, Switch, Tabs, TextField, toast } from '@heroui/react'
import { Database, Download, RotateCcw, Save } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { useStore, type Settings as S } from '@/store/useStore'

function Row({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return <div className="grid gap-3 md:grid-cols-[minmax(0,260px)_1fr] py-4 border-b border-separator last:border-0"><div><div className="font-medium">{title}</div>{desc && <p className="text-sm text-muted mt-0.5">{desc}</p>}</div><div className="flex flex-col gap-3 max-w-xl">{children}</div></div>
}
const Num = ({ label, value, onChange, min = 0, max, step = 1, desc, fmt }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; desc?: string; fmt?: Intl.NumberFormatOptions }) => (
  <NumberField value={value} onChange={v => onChange(Number.isFinite(v) ? v : min)} minValue={min} maxValue={max} step={step} formatOptions={fmt} variant="secondary" className="max-w-56"><Label>{label}</Label><NumberField.Group><NumberField.DecrementButton /><NumberField.Input className="num" /><NumberField.IncrementButton /></NumberField.Group>{desc && <Description>{desc}</Description>}</NumberField>
)

export default function Settings() {
  const s = useStore(x => x.settings); const set = useStore(x => x.updateSettings); const [reset, setReset] = useState(false)
  const [saved, setSaved] = useState(false); const note = () => { setSaved(true); setTimeout(() => setSaved(false), 1400) }
  const upd = (p: Partial<S>) => { set(p); note() }
  const exportAll = () => {
    const st = useStore.getState(); const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), settings: st.settings, stations: st.stations, members: st.members, products: st.products, transactions: st.transactions, events: st.events, profiles: st.profiles }, null, 2)], { type: 'application/json' })
    const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'arena-demo-data.json'; a.click(); URL.revokeObjectURL(u); toast.success('Demo data exported', { description: 'arena-demo-data.json' })
  }
  return (
    <div className="page page-in">
      <PageHeader eyebrow="Configuration" title="Settings" subtitle="Lounge details, hourly rates and the update server. Changes apply immediately." actions={<Chip size="sm" variant="soft" color={saved ? 'success' : 'default'}>{saved ? <><Save size={11} />Saved</> : 'Auto-saved on this device'}</Chip>} />
      <Card className="p-4 md:p-5">
        <Tabs>
          <Tabs.ListContainer className="max-w-xl"><Tabs.List aria-label="Settings sections">
            {[['general', 'General'], ['rates', 'Rates & billing'], ['server', 'Update server'], ['data', 'Demo data']].map(([id, l]) => <Tabs.Tab key={id} id={id}>{l}<Tabs.Indicator /></Tabs.Tab>)}
          </Tabs.List></Tabs.ListContainer>
          <Tabs.Panel id="general" className="pt-2">
            <Row title="Lounge" desc="Shown in the sidebar and on receipts."><TextField value={s.loungeName} onChange={v => upd({ loungeName: v })} fullWidth><Label>Lounge name</Label><Input variant="secondary" /></TextField>
              <TextField value={s.currency} onChange={v => upd({ currency: v.slice(0, 3) })} className="max-w-32"><Label>Currency symbol</Label><Input variant="secondary" /></TextField></Row>
            <Row title="Sessions" desc="What happens when a player walks away."><Num label="Auto-lock idle PCs after (min)" value={s.autoLockMin} onChange={v => upd({ autoLockMin: v })} min={1} max={60} /></Row>
            <Row title="Notifications">
              <Switch isSelected={s.lowStockAlerts} onChange={v => upd({ lowStockAlerts: v })}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Low-stock alerts</Label><Description>Highlight items at or below their reorder level.</Description></Switch.Content></Switch>
              <Switch isSelected={s.sound} onChange={v => upd({ sound: v })}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Sound on new alerts</Label><Description>Plays a short tone when a PC goes offline.</Description></Switch.Content></Switch></Row>
          </Tabs.Panel>
          <Tabs.Panel id="rates" className="pt-2">
            <Row title="Hourly rates" desc="Applied when a session ends. Charged in quarter-hour steps.">
              <div className="grid grid-cols-2 gap-3">{Object.entries(s.rates).map(([z, v]) => <Num key={z} label={`${z} zone`} value={v} onChange={x => upd({ rates: { ...s.rates, [z]: x } })} step={0.25} min={0.5} fmt={{ style: 'decimal', minimumFractionDigits: 2 }} />)}</div>
              <Alert status="accent"><Alert.Indicator /><Alert.Content><Alert.Description>Rate changes affect new sessions only. Running sessions keep their station rate.</Alert.Description></Alert.Content></Alert></Row>
            <Row title="Tax" desc="Added to café orders at checkout."><Num label="VAT / sales tax (%)" value={s.taxPct} onChange={v => upd({ taxPct: v })} max={40} step={0.5} /></Row>
          </Tabs.Panel>
          <Tabs.Panel id="server" className="pt-2">
            <Row title="Kestrel server" desc="The local ASP.NET Core server that receives update plans and tells client agents what to run."><div className="grid sm:grid-cols-[1fr_140px] gap-3"><TextField value={s.kestrelUrl} onChange={v => upd({ kestrelUrl: v })}><Label>Base URL</Label><Input variant="secondary" className="num" /></TextField><Num label="Port" value={s.kestrelPort} onChange={v => upd({ kestrelPort: v })} min={1} max={65535} /></div><p className="text-xs text-muted num">POST {s.kestrelUrl}:{s.kestrelPort}/api/updates/push</p></Row>
            <Row title="Throughput model" desc="Used to estimate rollout time and drive the simulation.">
              <Num label="Server uplink (MB/s)" value={s.linkMBps} onChange={v => upd({ linkMBps: v })} min={50} max={5000} step={50} desc="1 GbE ≈ 110, 10 GbE ≈ 1100" />
              <Num label="Max concurrent copies" value={s.maxConcurrent} onChange={v => upd({ maxConcurrent: v })} min={1} max={64} /></Row>
            <Row title="Defaults"><Switch isSelected={s.skipBusyDefault} onChange={v => upd({ skipBusyDefault: v })}><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Content><Label>Skip PCs in a session by default</Label><Description>Can be overridden per push.</Description></Switch.Content></Switch></Row>
          </Tabs.Panel>
          <Tabs.Panel id="data" className="pt-2">
            <Row title="Export" desc="Everything lives in this browser. Export a JSON copy of the demo data."><Button variant="secondary" className="self-start" onPress={exportAll}><Download size={15} />Export demo data</Button></Row>
            <Row title="Reset" desc="Restore the original sample lounge: stations, members, sales and events."><Button variant="danger-soft" className="self-start" onPress={() => setReset(true)}><RotateCcw size={15} />Reset demo data…</Button></Row>
            <Row title="About"><div className="text-sm text-muted flex items-start gap-2"><Database size={16} className="mt-0.5 shrink-0" /><p>All data is simulated and stored in your browser (localStorage). No PCs are controlled, no payments are processed and no files are copied.</p></div></Row>
          </Tabs.Panel>
        </Tabs>
      </Card>
      <AlertDialog.Backdrop isOpen={reset} onOpenChange={setReset}>
        <AlertDialog.Container><AlertDialog.Dialog>
          <AlertDialog.Header><AlertDialog.Icon status="danger" /><AlertDialog.Heading>Reset all demo data?</AlertDialog.Heading></AlertDialog.Header>
          <AlertDialog.Body><p>Sales, members, stock changes and update history will return to the original sample. Your appearance settings are kept.</p></AlertDialog.Body>
          <AlertDialog.Footer><Button slot="close" variant="tertiary">Cancel</Button><Button slot="close" variant="danger" onPress={() => { useStore.getState().resetData(); toast.success('Demo data restored') }}>Reset data</Button></AlertDialog.Footer>
        </AlertDialog.Dialog></AlertDialog.Container>
      </AlertDialog.Backdrop>
    </div>
  )
}
