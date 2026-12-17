"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LogoMark } from "@/components/logo-mark";
import { demoEmail, demoPassword, safeNext } from "@/data/prompts";

const otp = ["4", "8", "2", "9", "1", "6"];

const fieldClass =
  "h-11 rounded-xl border border-sortitt-border bg-sortitt-soft px-3 text-base font-normal outline-none focus:border-sortitt-orange";

export function LoginScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const startSignup = searchParams.get("mode") === "signup";
  const [mode, setMode] = useState<"login" | "signup" | "verify">(
    startSignup ? "signup" : "login",
  );
  const [email, setEmail] = useState(startSignup ? "" : demoEmail);
  const [password, setPassword] = useState(startSignup ? "" : demoPassword);

  const intro = next?.startsWith("/browse/jobs/")
    ? "Sign in to see more job posts."
    : next?.startsWith("/browse/profiles/")
      ? "Sign in to see more freelancer profiles."
      : next?.startsWith("/jobs/")
        ? "Sign in to open this job description."
        : next?.startsWith("/profiles/")
          ? "Sign in to open this freelancer profile."
          : "Sign in to continue.";

  function submitLogin(event: FormEvent) {
    event.preventDefault();
    router.push(next ?? "/");
  }

  function submitSignup(event: FormEvent) {
    event.preventDefault();
    setMode("verify");
  }

  function verify(event: FormEvent) {
    event.preventDefault();
    router.push(`/account?email=${encodeURIComponent(email)}`);
  }

  function openSignup() {
    setMode("signup");
    setEmail("");
    setPassword("");
  }

  function openLogin() {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
  }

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

      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="w-full max-w-md rounded-3xl border border-sortitt-border bg-white p-8 shadow-[0_16px_50px_rgba(26,36,43,0.06)]">
          {mode === "verify" ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight">
                Verify your email
              </h1>
              <p className="mt-3 text-base leading-7 text-sortitt-muted">
                Enter the 6-digit code sent to {email}.
              </p>
              <form onSubmit={verify} className="mt-8">
                <div className="flex justify-between gap-2">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      aria-label={`Digit ${index + 1}`}
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      readOnly
                      className="h-14 w-12 rounded-xl border border-sortitt-border bg-sortitt-soft text-center text-xl font-semibold outline-none"
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-sortitt-orange text-sm font-semibold text-white"
                >
                  Verify
                </button>
              </form>
            </>
          ) : mode === "signup" ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight">Sign up</h1>
              <p className="mt-3 text-base leading-7 text-sortitt-muted">
                Create an account with your email and a password.
              </p>
              <form onSubmit={submitSignup} className="mt-8 flex flex-col gap-4">
                <label className="flex flex-col gap-2 text-sm font-medium">
                  Email
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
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
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={fieldClass}
                  />
                </label>
                <button
                  type="submit"
                  className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-sortitt-orange text-sm font-semibold text-white"
                >
                  Sign up
                </button>
              </form>
              <button
                type="button"
                onClick={openLogin}
                className="mt-6 inline-flex text-sm font-medium text-sortitt-orange"
              >
                Already have an account? Log in
              </button>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
              <p className="mt-3 text-base leading-7 text-sortitt-muted">
                {intro}
              </p>
              <form onSubmit={submitLogin} className="mt-8 flex flex-col gap-4">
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
                <button
                  type="submit"
                  className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-sortitt-orange text-sm font-semibold text-white"
                >
                  Log in
                </button>
              </form>
              <button
                type="button"
                onClick={openSignup}
                className="mt-6 inline-flex text-sm font-medium text-sortitt-orange"
              >
                New to Manageaze? Sign up
              </button>
            </>
          )}

          {mode !== "verify" ? (
            <Link
              href="/"
              className="mt-4 inline-flex text-sm font-medium text-sortitt-muted"
            >
              Back to matches
            </Link>
          ) : null}
        </div>
      </main>
    </div>
  );
}
