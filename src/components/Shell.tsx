import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Avatar, Button, Chip, Kbd, ListBox, Modal, Popover, ScrollShadow, SearchField, Separator, Tooltip, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { Activity, Bell, CircleDot, Coffee, Component, Gamepad2, LayoutDashboard, Monitor, Moon, Package, Palette, Search, Server, Settings, Sun, Trophy, Users, Wallet, Command, Ellipsis } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useUi } from '@/store/useUi'
import { ago } from './common'
import type { Mode } from '@/lib/theme'

export const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, desc: 'Floor map & live status' },
  { to: '/cafe', label: 'Café / POS', icon: Coffee, desc: 'Orders, time packs & checkout' },
  { to: '/stock', label: 'Stock', icon: Package, desc: 'Inventory and reordering' },
  { to: '/finance', label: 'Finance', icon: Wallet, desc: 'Revenue, ledger & payouts' },
  { to: '/members', label: 'Members', icon: Users, desc: 'Profiles, wallets & tiers' },
  { to: '/monitoring', label: 'Monitoring', icon: Activity, desc: 'PC health & telemetry' },
  { to: '/games', label: 'Games & Updates', icon: Gamepad2, desc: 'Library, robocopy & Kestrel pushes' },
  { to: '/events', label: 'Events', icon: Trophy, desc: 'Tournaments & registrations' },
  { to: '/settings', label: 'Settings', icon: Settings, desc: 'Lounge, rates & update server' },
  { to: '/ui-showcase', label: 'UI Showcase', icon: Component, desc: 'HeroUI component laboratory' },
] as const

const isActive = (path: string, to: string) => (to === '/' ? path === '/' : path.startsWith(to))

export function KestrelChip() {
  const jobs = useStore(s => s.jobs); const running = jobs.filter(j => j.status === 'running').length
  const port = useStore(s => s.settings.kestrelPort)
  return (
    <Chip color={running ? 'warning' : 'success'} variant="soft" size="sm">
      <span className={`inline-block size-1.5 rounded-full ${running ? 'bg-warning' : 'bg-success'}`} />
      Kestrel :{port} · {running ? `${running} job${running > 1 ? 's' : ''}` : 'idle'}
    </Chip>
  )
}

export function Sidebar() {
  const { pathname } = useLocation(); const nav = useNavigate()
  const lounge = useStore(s => s.settings.loungeName)
  const setStudio = useUi(s => s.setStudioOpen)
  return (
    <aside className="hidden md:flex w-[68px] lg:w-[236px] shrink-0 flex-col border-r border-separator bg-surface h-full">
      <div className="h-14 flex items-center gap-2.5 px-4 border-b border-separator">
        <div className="size-8 rounded-lg bg-accent text-accent-foreground grid place-items-center shrink-0"><Gamepad2 size={17} /></div>
        <div className="hidden lg:block min-w-0 leading-tight"><div className="font-semibold truncate">Arena</div><div className="text-[11px] text-muted truncate">{lounge}</div></div>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto scroll-thin p-2 flex flex-col gap-0.5" aria-label="Main">
        {NAV.map(n => {
          const active = isActive(pathname, n.to); const Icon = n.icon
          return (
            <Tooltip key={n.to} delay={400}>
              <Button variant={active ? 'secondary' : 'ghost'} className="justify-start gap-3 w-full lg:px-3 px-0 min-w-0 h-9" aria-current={active ? 'page' : undefined} aria-label={n.label} onPress={() => nav(n.to)}>
                <Icon size={17} className={active ? 'text-accent' : 'text-muted'} /><span className="hidden lg:inline truncate">{n.label}</span>
              </Button>
              <Tooltip.Content className="lg:hidden"><p>{n.label}</p></Tooltip.Content>
            </Tooltip>
          )
        })}
      </nav>
      <div className="p-2 border-t border-separator flex flex-col gap-2">
        <div className="hidden lg:flex"><KestrelChip /></div>
        <Button variant="tertiary" className="justify-start gap-3 lg:px-3 px-0 w-full h-9" aria-label="Open Appearance Studio" onPress={() => setStudio(true)}>
          <Palette size={17} /><span className="hidden lg:inline">Appearance Studio</span>
        </Button>
      </div>
    </aside>
  )
}

export function ModeSwitch({ compact }: { compact?: boolean }) {
  const mode = useUi(s => s.appearance.mode); const setMode = useUi(s => s.setMode)
  return (
    <ToggleButtonGroup aria-label="Colour mode" size={compact ? 'sm' : 'md'} selectionMode="single" disallowEmptySelection selectedKeys={new Set([mode])} onSelectionChange={k => { const v = [...k][0] as Mode; if (v) setMode(v) }}>
      <ToggleButton isIconOnly id="light" aria-label="Light mode"><Sun size={15} /></ToggleButton>
      <ToggleButton isIconOnly id="dark" aria-label="Dark mode"><ToggleButtonGroup.Separator /><Moon size={15} /></ToggleButton>
      <ToggleButton isIconOnly id="system" aria-label="System mode"><ToggleButtonGroup.Separator /><Monitor size={15} /></ToggleButton>
    </ToggleButtonGroup>
  )
}

export function Header() {
  const { pathname } = useLocation()
  const cur = NAV.find(n => isActive(pathname, n.to)) ?? NAV[0]
  const activity = useStore(s => s.activity); const setCmd = (v: boolean) => useStore.setState({ commandOpen: v })
  const setStudio = useUi(s => s.setStudioOpen)
  const [seen, setSeen] = useState(Date.now())
  const unread = activity.filter(a => a.at > seen).length
  return (
    <header className="h-14 shrink-0 border-b border-separator bg-surface/90 backdrop-blur flex items-center gap-2 px-3 md:px-5">
      <div className="min-w-0 mr-auto">
        <div className="eyebrow leading-none hidden sm:block">Arena console</div>
        <div className="font-semibold truncate leading-tight">{cur.label}</div>
      </div>
      <Button variant="tertiary" className="hidden sm:flex gap-2 text-muted w-56 justify-between font-normal" aria-label="Open command palette" onPress={() => setCmd(true)}>
        <span className="flex items-center gap-2"><Search size={15} />Search or jump to…</span>
        <Kbd><Kbd.Abbr keyValue="ctrl" /><Kbd.Content>K</Kbd.Content></Kbd>
      </Button>
      <Button isIconOnly variant="tertiary" className="sm:hidden" aria-label="Search" onPress={() => setCmd(true)}><Search size={16} /></Button>
      <div className="hidden xl:block"><KestrelChip /></div>
      <ModeSwitch compact />
      <Button isIconOnly variant="tertiary" aria-label="Open Appearance Studio" onPress={() => setStudio(true)}><Palette size={16} /></Button>
      <Popover onOpenChange={o => { if (o) setSeen(Date.now()) }}>
        <Button isIconOnly variant="tertiary" aria-label={`Notifications${unread ? `, ${unread} new` : ''}`} className="relative">
          <Bell size={16} />{unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-danger ring-2 ring-surface" />}
        </Button>
        <Popover.Content className="w-[340px]" placement="bottom end">
          <Popover.Dialog>
            <Popover.Heading>Activity</Popover.Heading>
            <ScrollShadow className="max-h-80 mt-2 -mx-1 px-1">
              <ul className="flex flex-col">
                {activity.slice(0, 14).map(a => (
                  <li key={a.id} className="flex gap-2.5 py-2 border-b border-separator last:border-0">
                    <CircleDot size={14} className={`mt-0.5 shrink-0 ${a.kind === 'alert' ? 'text-danger' : a.kind === 'update' ? 'text-accent' : a.kind === 'sale' ? 'text-success' : 'text-muted'}`} />
                    <div className="min-w-0"><div className="text-sm leading-snug">{a.text}</div><div className="text-[11px] text-muted">{ago(a.at)}</div></div>
                  </li>
                ))}
              </ul>
            </ScrollShadow>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
      <Avatar size="sm" className="hidden sm:flex"><Avatar.Fallback>OP</Avatar.Fallback></Avatar>
    </header>
  )
}

export function MobileNav() {
  const { pathname } = useLocation(); const nav = useNavigate()
  const [more, setMore] = useState(false)
  const main = NAV.slice(0, 4); const rest = NAV.slice(4)
  const moreActive = rest.some(n => isActive(pathname, n.to))
  return (
    <>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-separator bg-surface/95 backdrop-blur grid grid-cols-5 pb-[env(safe-area-inset-bottom)]" aria-label="Primary">
        {main.map(n => { const a = isActive(pathname, n.to); const I = n.icon; return (
          <Button key={n.to} variant="ghost" className={`h-14 flex-col gap-0.5 rounded-none text-[11px] ${a ? 'text-accent' : 'text-muted'}`} aria-current={a ? 'page' : undefined} onPress={() => nav(n.to)}><I size={19} />{n.label.replace(' / POS', '')}</Button>
        ) })}
        <Button variant="ghost" className={`h-14 flex-col gap-0.5 rounded-none text-[11px] ${moreActive ? 'text-accent' : 'text-muted'}`} onPress={() => setMore(true)}><Ellipsis size={19} />More</Button>
      </nav>
      <Modal.Backdrop isOpen={more} onOpenChange={setMore}>
        <Modal.Container placement="bottom" size="sm">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header><Modal.Heading>More</Modal.Heading></Modal.Header>
            <Modal.Body>
              <div className="grid grid-cols-2 gap-2">
                {rest.map(n => { const I = n.icon; return (
                  <Button key={n.to} variant={isActive(pathname, n.to) ? 'secondary' : 'tertiary'} className="h-16 flex-col gap-1" onPress={() => { setMore(false); nav(n.to) }}><I size={18} />{n.label}</Button>
                ) })}
                <Button variant="tertiary" className="h-16 flex-col gap-1" onPress={() => { setMore(false); useUi.getState().setStudioOpen(true) }}><Palette size={18} />Appearance</Button>
              </div>
              <Separator className="my-3" />
              <div className="flex items-center justify-between"><span className="text-sm text-muted">Colour mode</span><ModeSwitch /></div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  )
}

export function CommandPalette() {
  const open = useStore(s => s.commandOpen); const stations = useStore(s => s.stations); const games = useStore(s => s.games); const members = useStore(s => s.members)
  const nav = useNavigate(); const [q, setQ] = useState('')
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); useStore.setState(s => ({ commandOpen: !s.commandOpen })) } }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => { if (open) setQ('') }, [open])
  const items = useMemo(() => {
    const all = [
      ...NAV.map(n => ({ id: `nav:${n.to}`, label: n.label, hint: n.desc, group: 'Go to', icon: n.icon })),
      ...stations.map(s => ({ id: `st:${s.id}`, label: s.name, hint: `${s.zone} · ${s.status}`, group: 'Stations', icon: Server })),
      ...games.map(g => ({ id: `game:${g.id}`, label: g.title, hint: `${g.launcher} · v${g.version}`, group: 'Games', icon: Gamepad2 })),
      ...members.slice(0, 40).map(m => ({ id: `mem:${m.id}`, label: m.name, hint: `${m.tier} · @${m.handle}`, group: 'Members', icon: Users })),
    ]
    const t = q.trim().toLowerCase()
    return (t ? all.filter(i => (i.label + ' ' + i.hint).toLowerCase().includes(t)) : all.filter(i => i.group === 'Go to')).slice(0, 14)
  }, [q, stations, games, members])
  const run = (key: string) => {
    useStore.setState({ commandOpen: false })
    const [k, v] = [key.split(':')[0], key.slice(key.indexOf(':') + 1)]
    if (k === 'nav') nav(v)
    else if (k === 'st') { nav('/'); useStore.setState({ drawerId: v }) }
    else if (k === 'game') { nav('/games'); useStore.setState({ gamesTab: 'games' }) }
    else if (k === 'mem') nav('/members')
  }
  return (
    <Modal.Backdrop isOpen={open} onOpenChange={o => useStore.setState({ commandOpen: o })}>
      <Modal.Container placement="top" size="md">
        <Modal.Dialog aria-label="Command palette">
          <Modal.Body className="flex flex-col gap-3 pt-5">
            <SearchField autoFocus aria-label="Search" value={q} onChange={setQ} fullWidth>
              <SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Jump to a page, station, game or member…" /><SearchField.ClearButton /></SearchField.Group>
            </SearchField>
            <ListBox aria-label="Results" className="max-h-80 overflow-auto scroll-thin" onAction={k => run(String(k))} renderEmptyState={() => <div className="p-6 text-center text-sm text-muted">No matches for “{q}”.</div>}>
              {items.map(i => { const I = i.icon; return (
                <ListBox.Item key={i.id} id={i.id} textValue={i.label}>
                  <I size={16} className="text-muted shrink-0" />
                  <div className="flex-1 min-w-0"><div className="truncate">{i.label}</div><div className="text-xs text-muted truncate">{i.hint}</div></div>
                  <Chip size="sm" variant="soft">{i.group}</Chip>
                </ListBox.Item>
              ) })}
            </ListBox>
            <div className="flex items-center gap-3 text-xs text-muted"><Command size={12} />Press <Kbd><Kbd.Content>Esc</Kbd.Content></Kbd> to close</div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
