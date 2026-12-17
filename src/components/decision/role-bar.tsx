"use client"

import { useEffect, useState } from "react"
import { staffRole } from "@/lib/decision/client"
import type { Role } from "@/lib/decision/types"

const roles: { id: Role; label: string }[] = [
  { id: "maker", label: "Maker" },
  { id: "checker", label: "Checker" },
  { id: "admin", label: "Admin" },
  { id: "viewer", label: "Viewer" },
]

export function RoleBar() {
  const [role, setRole] = useState<Role>("maker")

  useEffect(() => {
    setRole(staffRole())
  }, [])

  function choose(next: Role) {
    window.sessionStorage.setItem("sortitt-decision-role", next)
    setRole(next)
    window.dispatchEvent(new Event("decision-role"))
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-sortitt-border bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-sortitt-muted">
        Makers draft cohorts and policies. Checkers approve them before they apply to new applications.
      </p>
      <div className="flex shrink-0 gap-1 rounded-full bg-sortitt-soft p-1">
        {roles.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => choose(item.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${role === item.id ? "bg-sortitt-dark text-white" : "text-sortitt-muted"}`}
            aria-pressed={role === item.id}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
