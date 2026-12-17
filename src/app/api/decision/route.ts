import { handleAction } from "@/lib/decision/store"

export async function POST(request: Request) {
  const role = request.headers.get("x-role") ?? "applicant"
  let body: { action?: string; payload?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 })
  }
  if (!body.action) return Response.json({ error: "Missing action." }, { status: 400 })
  const result = handleAction(body.action, body.payload, role)
  return Response.json(result.body, { status: result.status })
}
