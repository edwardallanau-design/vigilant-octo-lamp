import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArchiveIcon, LayoutDashboard, ListTodo } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/activities', label: 'Activities', icon: ListTodo },
  { href: '/archive', label: 'Archive', icon: ArchiveIcon },
]

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-56 shrink-0 border-r border-border bg-sidebar p-4 md:block">
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex-1 pb-16 md:pb-0">
        <div className="mx-auto max-w-5xl p-4 sm:p-6">{children}</div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 flex border-t border-border bg-sidebar md:hidden">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium text-sidebar-foreground"
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
