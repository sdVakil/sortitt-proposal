import type { Role } from "@/lib/decision/types"

export async function decisionApi<T>(
  action: string,
  payload?: unknown,
  role = "applicant",
): Promise<T> {
  const response = await fetch("/api/decision", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-role": role,
    },
    body: JSON.stringify({ action, payload: payload ?? {} }),
  })
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new Error(data.error || "Request failed.")
  return data as T
}

export function staffRole(): Role {
  if (typeof window === "undefined") return "maker"
  const saved = window.sessionStorage.getItem("sortitt-decision-role")
  if (saved === "viewer" || saved === "maker" || saved === "checker" || saved === "admin") {
    return saved
  }
  return "maker"
}
