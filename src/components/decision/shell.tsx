"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, type ReactNode } from "react"
import { LogoMark } from "@/components/logo-mark"

const links = [
  { href: "/decision", label: "Application", exact: true },
  { href: "/decision/admin", label: "Configuration", exact: false },
  { href: "/decision/reports", label: "Reports", exact: false },
]

export function DecisionShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-sortitt-soft text-sortitt-ink">
      <header className="sticky top-0 z-20 bg-sortitt-dark">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-white">Manageaze</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3 py-1.5 font-medium text-white/80 has-data-active:bg-white has-data-active:text-sortitt-dark"
              >
                {link.label}
                <Suspense fallback={null}>
                  <ActivePath href={link.href} exact={link.exact} />
                </Suspense>
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8">{children}</main>
    </div>
  )
}

function ActivePath({ href, exact }: { href: string; exact: boolean }) {
  const path = usePathname()
  const active = exact ? path === href : path.startsWith(href)
  if (!active) return null
  return <span data-active="" className="hidden" aria-hidden="true" />
}
