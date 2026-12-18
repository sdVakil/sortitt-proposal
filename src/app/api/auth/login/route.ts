import { cookies } from "next/headers"
import { createSessionValue, findAccount, homeFor, sessionCookie } from "@/lib/auth/accounts"

export async function POST(request: Request) {
  let body: { email?: string; password?: string; next?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 })
  }

  const account = findAccount(body.email ?? "", body.password ?? "")
  if (!account) return Response.json({ error: "Email or password is incorrect." }, { status: 401 })

  const store = await cookies()
  store.set(sessionCookie, await createSessionValue(account.role), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  })

  const next = safeNext(body.next, account.role)
  return Response.json({ role: account.role, next })
}

function safeNext(next: string | undefined, role: "customer" | "admin") {
  if (!next || !next.startsWith("/decision") || next.startsWith("/decision/login")) return homeFor(role)
  if (role === "customer" && next !== "/decision") return "/decision"
  if (
    role === "admin" &&
    next !== "/decision" &&
    !next.startsWith("/decision/admin") &&
    !next.startsWith("/decision/reports") &&
    !next.startsWith("/decision/reviews") &&
    !next.startsWith("/decision/applications/")
  ) {
    return homeFor(role)
  }
  return next
}
