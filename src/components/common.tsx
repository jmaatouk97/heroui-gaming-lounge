import type { ReactNode } from 'react'
import { Card, Chip, Skeleton } from '@heroui/react'
import { Inbox } from 'lucide-react'
import type { Game, Station, StationStatus } from '@/store/types'
import { gameIcon } from '@/lib/covers'

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h1 className="text-xl md:text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-muted text-sm mt-0.5 max-w-prose">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatTile({ label, value, hint, icon, tone }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'success' | 'warning' | 'danger' | 'accent' }) {
  const toneCls = tone === 'success' ? 'text-success' : tone === 'warning' ? 'text-warning' : tone === 'danger' ? 'text-danger' : tone === 'accent' ? 'text-accent' : 'text-muted'
  return (
    <Card className="gap-1.5 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow">{label}</span>
        {icon && <span className={toneCls}>{icon}</span>}
      </div>
      <div className="num text-2xl font-semibold leading-none">{value}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </Card>
  )
}

export const STATUS_META: Record<StationStatus, { label: string; color: 'success' | 'accent' | 'warning' | 'danger' | 'default'; dot: string }> = {
  available: { label: 'Available', color: 'success', dot: 'bg-success' },
  'in-session': { label: 'In session', color: 'accent', dot: 'bg-accent' },
  reserved: { label: 'Reserved', color: 'warning', dot: 'bg-warning' },
  offline: { label: 'Offline', color: 'danger', dot: 'bg-danger' },
  maintenance: { label: 'Maintenance', color: 'default', dot: 'bg-muted' },
}

export function StatusChip({ status, size = 'sm' }: { status: StationStatus; size?: 'sm' | 'md' }) {
  const m = STATUS_META[status]
  return <Chip color={m.color} variant="soft" size={size}><span className={`inline-block size-1.5 rounded-full ${m.dot}`} />{m.label}</Chip>
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <div className="size-10 rounded-full bg-default grid place-items-center text-muted"><Inbox size={18} /></div>
      <div className="font-medium">{title}</div>
      {text && <p className="text-sm text-muted max-w-sm">{text}</p>}
      {action}
    </div>
  )
}

export function PageSkeleton() {
  return <div className="page"><Skeleton className="h-8 w-56 rounded-lg" /><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div><Skeleton className="h-72 rounded-xl" /></div>
}

export function GameThumb({ game, size = 40, className = '' }: { game: Game; size?: number; className?: string }) {
  return <img src={gameIcon(game)} alt="" width={size} height={size * 16 / 9 > size * 1.4 ? size : size} className={`object-cover rounded-md shrink-0 ${className}`} style={{ width: size, height: size }} />
}

export const zoneOrder = ['Standard', 'Pro', 'VIP', 'Stream'] as const
export const byName = (a: Station, b: Station) => a.name.localeCompare(b.name, undefined, { numeric: true })
export const ago = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 60e3)); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago` }
export const dateShort = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
export const timeShort = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
