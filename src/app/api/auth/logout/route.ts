import { cookies } from "next/headers"
import { sessionCookie } from "@/lib/auth/accounts"

export async function POST() {
  const store = await cookies()
  store.delete(sessionCookie)
  return Response.json({ ok: true })
}
