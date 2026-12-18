import { Suspense, type ReactNode } from "react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { DecisionShell } from "@/components/decision/shell"
import { currentRole } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "Credit decision · Manageaze",
  description: "Chat-led credit application assessed by an in-memory decision engine.",
}

export default function DecisionLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="px-5 py-8 text-sm text-sortitt-muted">Checking your session…</p>}>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  )
}

async function SignedIn({ children }: { children: ReactNode }) {
  const role = await currentRole()
  if (!role) redirect("/decision/login")
  return <DecisionShell role={role}>{children}</DecisionShell>
}
