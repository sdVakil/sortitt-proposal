"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState, type FormEvent } from "react"
import { LogoMark } from "@/components/logo-mark"

const fieldClass =
  "h-11 rounded-xl border border-sortitt-border bg-sortitt-soft px-3 text-base font-normal outline-none focus:border-sortitt-orange"

export function DecisionLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          next: searchParams.get("next"),
        }),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: string; next?: string }
      if (!response.ok) throw new Error(data.error || "Could not sign in.")
      router.push(data.next || "/decision")
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.")
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-sortitt-ink">
      <header className="bg-sortitt-dark">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-white">Manageaze</span>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="w-full max-w-md rounded-3xl border border-sortitt-border bg-white p-8 shadow-[0_16px_50px_rgba(26,36,43,0.06)]">
          <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
          <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
            <label className="flex flex-col gap-2 text-sm font-medium">
              Email
              <input
                type="email"
                name="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={fieldClass}
              />
            </label>
            {error ? <p className="text-sm text-red-700">{error}</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-sortitt-orange text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Log in"}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
