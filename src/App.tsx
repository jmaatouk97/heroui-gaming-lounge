import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Toast } from '@heroui/react'
import { CommandPalette, Header, MobileNav, Sidebar } from '@/components/Shell'
import { PushDialog, StationDrawer, StationMenuHost } from '@/components/StationOverlays'
import { PageSkeleton } from '@/components/common'
import { AppearanceStudio } from '@/components/AppearanceStudio'
import { useStore } from '@/store/useStore'
import Overview from '@/pages/Overview'

const Cafe = lazy(() => import('@/pages/Cafe')), Stock = lazy(() => import('@/pages/Stock')), Finance = lazy(() => import('@/pages/Finance')), Members = lazy(() => import('@/pages/Members'))
const Monitoring = lazy(() => import('@/pages/Monitoring')), Games = lazy(() => import('@/pages/Games')), Events = lazy(() => import('@/pages/Events'))
const Settings = lazy(() => import('@/pages/Settings')), Showcase = lazy(() => import('@/pages/Showcase'))

function Shell() {
  const loc = useLocation(); const tick = useStore(s => s.tick)
  useEffect(() => { useStore.setState({ drawerId: null, commandOpen: false, pushDialog: null }) }, [loc.pathname])
  useEffect(() => { let n = 0; const t = setInterval(() => tick(++n), 1000); return () => clearInterval(t) }, [tick])
  return (
    <div className="h-full flex bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header />
        <main className="flex-1 min-h-0 overflow-y-auto scroll-thin" id="main" key={loc.pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route path="/" element={<Overview />} /><Route path="/cafe" element={<Cafe />} /><Route path="/stock" element={<Stock />} /><Route path="/finance" element={<Finance />} />
              <Route path="/members" element={<Members />} /><Route path="/monitoring" element={<Monitoring />} /><Route path="/games" element={<Games />} /><Route path="/events" element={<Events />} />
              <Route path="/settings" element={<Settings />} /><Route path="/ui-showcase" element={<Showcase />} /><Route path="*" element={<Overview />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <MobileNav />
      <StationMenuHost /><StationDrawer /><PushDialog /><CommandPalette /><AppearanceStudio />
      <Toast.Provider placement="bottom end" />
    </div>
  )
}
export default function App() { return <HashRouter><Shell /></HashRouter> }
