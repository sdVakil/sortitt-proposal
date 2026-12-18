import { currentRole } from "@/lib/auth/session"
import { handleAction } from "@/lib/decision/store"

export async function POST() {
  const account = await currentRole()
  if (!account) return Response.json({ error: "Sign in to continue." }, { status: 401 })

  await new Promise((resolve) => setTimeout(resolve, 900))
  const role = account === "admin" ? "admin" : "applicant"
  const result = handleAction("sama", {}, role)
  return Response.json(result.body, { status: result.status })
}
