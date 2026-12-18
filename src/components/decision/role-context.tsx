"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { AccountRole } from "@/lib/auth/accounts"

const DecisionRoleContext = createContext<AccountRole>("customer")

export function DecisionRoleProvider({ role, children }: { role: AccountRole; children: ReactNode }) {
  return <DecisionRoleContext.Provider value={role}>{children}</DecisionRoleContext.Provider>
}

export function useDecisionRole() {
  return useContext(DecisionRoleContext)
}
