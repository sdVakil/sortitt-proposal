import { NextResponse, type NextRequest } from "next/server"
import { canOpen, homeFor, readSessionValue, sessionCookie } from "@/lib/auth/accounts"

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const role = await readSessionValue(request.cookies.get(sessionCookie)?.value)

  if (pathname === "/decision/login") {
    if (role) return NextResponse.redirect(new URL(homeFor(role), request.url))
    return NextResponse.next()
  }

  if (pathname.startsWith("/api/decision") || pathname.startsWith("/api/sama")) {
    if (!role) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
    return NextResponse.next()
  }

  if (!pathname.startsWith("/decision")) return NextResponse.next()

  if (!role) {
    const login = new URL("/decision/login", request.url)
    login.searchParams.set("next", pathname)
    return NextResponse.redirect(login)
  }

  if (!canOpen(role, pathname)) {
    return NextResponse.redirect(new URL(homeFor(role), request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/decision", "/decision/:path*", "/api/decision", "/api/sama"],
}
