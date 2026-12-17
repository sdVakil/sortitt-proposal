"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LogoMark } from "@/components/logo-mark";

function displayName(email: string) {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length === 0) return "Your profile";
  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AccountProfile() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email")?.trim() ?? "";
  const name = email ? displayName(email) : "";

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-sortitt-ink">
      <header className="bg-sortitt-dark">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-white">
              Manageaze
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8">
        {email ? (
          <>
            <p className="text-sm font-medium text-sortitt-orange">
              Your profile
            </p>
            <div className="mt-4 flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[rgba(255,92,53,0.12)] text-base font-semibold text-sortitt-orange">
                {initials(name)}
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {name}
                </h1>
                <p className="mt-2 text-base text-sortitt-muted">{email}</p>
                <p className="mt-2 text-sm font-medium text-sortitt-orange">
                  Email verified
                </p>
              </div>
            </div>

            <dl className="mt-10 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-sortitt-border bg-sortitt-soft px-4 py-4">
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-sortitt-muted">
                  Account
                </dt>
                <dd className="mt-2 text-lg font-semibold">Active</dd>
              </div>
              <div className="rounded-2xl border border-sortitt-border bg-sortitt-soft px-4 py-4">
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-sortitt-muted">
                  Password
                </dt>
                <dd className="mt-2 text-lg font-semibold">Set</dd>
              </div>
            </dl>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold tracking-tight">Your profile</h1>
            <p className="mt-3 text-base leading-7 text-sortitt-muted">
              Sign up to open your profile.
            </p>
            <Link
              href="/login?mode=signup"
              className="mt-6 inline-flex h-11 items-center rounded-full bg-sortitt-orange px-6 text-sm font-semibold text-white"
            >
              Sign up
            </Link>
          </>
        )}

        <Link
          href="/"
          className="mt-10 inline-flex text-sm font-medium text-sortitt-orange"
        >
          Back to matches
        </Link>
      </main>
    </div>
  );
}
