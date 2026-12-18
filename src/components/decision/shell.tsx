"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Suspense, type ReactNode } from "react"
import { LogoMark } from "@/components/logo-mark"
import { DecisionRoleProvider } from "@/components/decision/role-context"
import type { AccountRole } from "@/lib/auth/accounts"

const links: { href: string; label: string; exact: boolean; roles: AccountRole[] }[] = [
  { href: "/decision", label: "Application", exact: true, roles: ["customer", "admin"] },
  { href: "/decision/admin", label: "Configuration", exact: false, roles: ["admin"] },
  { href: "/decision/reports", label: "Reports", exact: false, roles: ["admin"] },
  { href: "/decision/reviews", label: "Reviews", exact: false, roles: ["admin"] },
]

export function DecisionShell({ role, children }: { role: AccountRole; children: ReactNode }) {
  const router = useRouter()
  const visible = links.filter((link) => link.roles.includes(role))

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/decision/login")
    router.refresh()
  }

  return (
    <DecisionRoleProvider role={role}>
      <div className="flex min-h-full flex-1 flex-col bg-sortitt-soft text-sortitt-ink">
        <header className="sticky top-0 z-20 bg-sortitt-dark">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
            <Link href="/" className="flex items-center gap-2.5">
              <LogoMark />
              <span className="text-lg font-semibold tracking-tight text-white">Manageaze</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              {visible.map((link) => (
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
              <button
                type="button"
                onClick={() => void signOut()}
                className="rounded-full px-3 py-1.5 font-medium text-white/80"
              >
                Log out
              </button>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8">{children}</main>
      </div>
    </DecisionRoleProvider>
  )
}

function ActivePath({ href, exact }: { href: string; exact: boolean }) {
  const path = usePathname()
  const active = exact ? path === href : path.startsWith(href)
  if (!active) return null
  return <span data-active="" className="hidden" aria-hidden="true" />
}
