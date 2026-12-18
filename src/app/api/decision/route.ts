import { currentRole } from "@/lib/auth/session"
import { handleAction } from "@/lib/decision/store"

export async function POST(request: Request) {
  const account = await currentRole()
  if (!account) return Response.json({ error: "Sign in to continue." }, { status: 401 })

  let body: { action?: string; payload?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 })
  }
  if (!body.action) return Response.json({ error: "Missing action." }, { status: 400 })

  const role = account === "admin" ? "admin" : "applicant"
  const result = handleAction(body.action, body.payload, role)
  return Response.json(result.body, { status: result.status })
}
