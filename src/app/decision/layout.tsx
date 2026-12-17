import type { Metadata } from "next"
import type { ReactNode } from "react"
import { DecisionShell } from "@/components/decision/shell"

export const metadata: Metadata = {
  title: "Credit decision · Manageaze",
  description: "Chat-led credit application assessed by an in-memory decision engine.",
}

export default function DecisionLayout({ children }: { children: ReactNode }) {
  return <DecisionShell>{children}</DecisionShell>
}
