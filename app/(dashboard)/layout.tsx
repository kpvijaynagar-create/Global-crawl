'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Activity, Building2, Map, Bell, Settings,
  BarChart3, Shield, Radio, LogOut
} from 'lucide-react'
import clsx from 'clsx'

const NAV = [
  { href: '/dashboard', label: 'Signal Feed', icon: Activity },
  { href: '/companies', label: 'Companies', icon: Building2 },
  { href: '/heatmap', label: 'Demand Heatmap', icon: Map },
  { href: '/watchlist', label: 'Watchlist', icon: Bell },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/crawler', label: 'Crawler Status', icon: Radio },
  { href: '/admin', label: 'Admin', icon: Shield },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg)' }}>
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col border-r" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
        {/* Logo */}
        <div className="px-5 py-5 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold" style={{ background: 'var(--accent)' }}>N</div>
            <div>
              <div className="text-sm font-semibold text-white">NAT Global</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Signal Intelligence</div>
            </div>
          </div>
        </div>

        {/* Live indicator */}
        <div className="px-5 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
          <span className="w-2 h-2 rounded-full bg-green-400 live-dot" />
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Live — crawling now</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = path === href || path.startsWith(href + '/')
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all',
                  active
                    ? 'text-white font-medium'
                    : 'hover:text-white'
                )}
                style={{
                  background: active ? 'var(--accent-glow)' : 'transparent',
                  color: active ? 'white' : 'var(--text-muted)',
                  borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                <Icon size={16} />
                {label}
              </Link>
            )
          })}
        </nav>

        {/* Bottom */}
        <div className="px-3 py-4 border-t" style={{ borderColor: 'var(--border)' }}>
          <Link href="/settings" className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all hover:text-white" style={{ color: 'var(--text-muted)' }}>
            <Settings size={16} />
            Settings
          </Link>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
