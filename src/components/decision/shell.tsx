"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { LogoMark } from "@/components/logo-mark"

const links = [
  { href: "/decision", label: "Application" },
  { href: "/decision/admin", label: "Configuration" },
  { href: "/decision/reports", label: "Reports" },
]

export function DecisionShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  return (
    <div className="flex min-h-full flex-1 flex-col bg-sortitt-soft text-sortitt-ink">
      <header className="sticky top-0 z-20 bg-sortitt-dark">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-white">Sortitt</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {links.map((link) => {
              const active = link.href === "/decision" ? path === link.href : path.startsWith(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3 py-1.5 font-medium ${active ? "bg-white text-sortitt-dark" : "text-white/80"}`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8">{children}</main>
    </div>
  )
}
