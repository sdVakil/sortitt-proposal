"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import {
  addressDocumentAsk,
  customerQuestionKeys,
  examples,
  fetchedQuestionKeys,
  introMessage,
  liveLookups,
  questionAsk,
  questions,
  reviewMessage,
  samaFetchMessage,
  sar,
  type Question,
} from "@/lib/decision/catalog"
import { decisionApi } from "@/lib/decision/client"
import type { Applicant, AssessResponse, Decision } from "@/lib/decision/types"
import { DecisionCard } from "@/components/decision/decision-card"
import { btnPrimary, fieldClass } from "@/components/decision/styles"

type Bubble = { id: string; from: "bot" | "user"; text: string }

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function displayStored(question: Question, value: unknown) {
  if (question.unit === "years" && typeof value === "number") {
    const years = value / 12
    const pretty = Number.isInteger(years) ? String(years) : years.toFixed(1)
    return `${pretty} ${years === 1 ? "year" : "years"}`
  }
  if (question.unit === "sar" && typeof value === "number") return sar(value)
  if (question.kind === "boolean") return value ? "Yes" : "No"
  if (question.kind === "choice") {
    return question.options?.find((option) => option.value === String(value))?.label ?? String(value)
  }
  return String(value)
}

export function AcquisitionChat() {
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const [applicant, setApplicant] = useState<Applicant>({})
  const [cursor, setCursor] = useState(0)
  const [decision, setDecision] = useState<Decision | null>(null)
  const [applicationId, setApplicationId] = useState<string | null>(null)
  const [typing, setTyping] = useState(true)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState("")
  const [error, setError] = useState("")
  const [session, setSession] = useState(0)
  const [needFiles, setNeedFiles] = useState(false)
  const [inReview, setInReview] = useState(false)
  const [electricBill, setElectricBill] = useState("")
  const [bankStatement, setBankStatement] = useState("")
  const token = useRef(0)
  const lock = useRef(false)
  const logRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const electricRef = useRef<HTMLInputElement>(null)
  const bankRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const current = token.current
    const timer = window.setTimeout(() => {
      if (token.current !== current) return
      setBubbles([
        { id: `intro-${current}`, from: "bot", text: introMessage },
        { id: `q-${current}-0`, from: "bot", text: questionAsk(questions[0], {}) },
      ])
      setTyping(false)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [session])

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" })
  }, [bubbles, typing, decision])

  useEffect(() => {
    inputRef.current?.focus()
  }, [cursor, decision, session])

  function restart() {
    token.current += 1
    lock.current = false
    setBubbles([])
    setApplicant({})
    setCursor(0)
    setDecision(null)
    setApplicationId(null)
    setTyping(true)
    setBusy(false)
    setDraft("")
    setError("")
    setNeedFiles(false)
    setInReview(false)
    setElectricBill("")
    setBankStatement("")
    if (electricRef.current) electricRef.current.value = ""
    if (bankRef.current) bankRef.current.value = ""
    setSession((value) => value + 1)
  }

  async function play(preset: Applicant) {
    const current = ++token.current
    setBusy(true)
    setTyping(false)
    setDecision(null)
    setApplicationId(null)
    setDraft("")
    setError("")
    setNeedFiles(false)
    setInReview(false)
    setElectricBill("")
    setBankStatement("")
    const collected: Applicant = {}
    const items: Bubble[] = [{ id: `${current}-intro`, from: "bot", text: introMessage }]
    setBubbles(items)
    setApplicant({})
    setCursor(0)

    for (let index = 0; index < questions.length; index += 1) {
      if (token.current !== current) return
      const question = questions[index]
      if (preset[question.key] === undefined) break
      items.push({ id: `${current}-q-${index}`, from: "bot", text: questionAsk(question, collected) })
      const value = preset[question.key]
      collected[question.key] = value as never
      items.push({ id: `${current}-a-${index}`, from: "user", text: displayStored(question, value) })
      setBubbles([...items])
      setApplicant({ ...collected })
      setCursor(index)
      await delay(140)
      if (token.current !== current) return
      const upcoming = questions.slice(index + 1).some((item) => preset[item.key] !== undefined)
      const phase = !upcoming && index === questions.length - 1 ? "final" : "gate"
      try {
        const response = await decisionApi<AssessResponse>("assess", { applicant: collected, phase })
        if (token.current !== current) return
        if (!response.continue) {
          items.push({ id: `${current}-end`, from: "bot", text: response.decision.summary })
          setBubbles([...items])
          setDecision(response.decision)
          setApplicationId(response.applicationId)
          setBusy(false)
          return
        }
      } catch (caught) {
        if (token.current !== current) return
        setError(caught instanceof Error ? caught.message : "I could not save that.")
        setBusy(false)
        return
      }
      if (!upcoming) break
      if (question.key === "utilitiesOutstanding") {
        items.push({ id: `${current}-files`, from: "bot", text: addressDocumentAsk })
        setBubbles([...items])
        setNeedFiles(true)
        setBusy(false)
        return
      }
    }

    if (token.current !== current) return
    const next = questions.find((question) => collected[question.key] === undefined)
    if (next) {
      items.push({ id: `${current}-next`, from: "bot", text: questionAsk(next, collected) })
      setCursor(questions.indexOf(next))
      setBubbles([...items])
    }
    setBusy(false)
  }

  async function answer(value: Applicant[keyof Applicant], display: string) {
    if (lock.current) return
    lock.current = true
    const question = questions[cursor]
    const current = token.current
    const nextApplicant = { ...applicant, [question.key]: value }
    setApplicant(nextApplicant)
    setBusy(true)
    setError("")
    setDraft("")
    setBubbles((currentBubbles) => [
      ...currentBubbles,
      { id: `user-${current}-${cursor}`, from: "user", text: display },
    ])
    const last = cursor === questions.length - 1
    try {
      const response = await decisionApi<AssessResponse>("assess", {
        applicant: nextApplicant,
        phase: last ? "final" : "gate",
      })
      if (token.current !== current) return
      if (!response.continue) {
        setTyping(true)
        await delay(350)
        if (token.current !== current) return
        setBubbles((currentBubbles) => [
          ...currentBubbles,
          { id: `end-${current}`, from: "bot", text: response.decision.summary },
        ])
        setDecision(response.decision)
        setApplicationId(response.applicationId)
        setTyping(false)
        setBusy(false)
        return
      }
      if (question.key === "utilitiesOutstanding") {
        setTyping(true)
        await delay(350)
        if (token.current !== current) return
        setBubbles((currentBubbles) => [
          ...currentBubbles,
          { id: `files-${current}`, from: "bot", text: addressDocumentAsk },
        ])
        setNeedFiles(true)
        setTyping(false)
        setBusy(false)
        return
      }
      const next = questions[cursor + 1]
      setTyping(true)
      await delay(350)
      if (token.current !== current) return
      setBubbles((currentBubbles) => [
        ...currentBubbles,
        { id: `q-${current}-${cursor + 1}`, from: "bot" as const, text: questionAsk(next, nextApplicant) },
      ])
      setCursor(cursor + 1)
      setTyping(false)
      setBusy(false)
    } catch (caught) {
      if (token.current !== current) return
      setError(caught instanceof Error ? caught.message : "I could not save that.")
      setBusy(false)
    } finally {
      lock.current = false
    }
  }

  function submitNumber() {
    const question = questions[cursor]
    const value = Number(draft)
    if (!Number.isFinite(value)) {
      setError("I need a number for that.")
      return
    }
    if (question.integer && !Number.isInteger(value)) {
      setError("Use a whole number.")
      return
    }
    if (value < question.min || value > question.max) {
      setError(`Use a value from ${question.min} to ${question.max}.`)
      return
    }
    const stored = question.unit === "years" ? Math.round(value * 12) : value
    const display =
      question.unit === "years"
        ? `${value} ${value === 1 ? "year" : "years"}`
        : question.unit === "sar"
          ? sar(value)
          : String(value)
    void answer(stored, display)
  }

  async function submitFiles() {
    if (!electricBill || !bankStatement) {
      setError("Upload both an electric bill and a bank statement.")
      return
    }
    if (lock.current) return
    lock.current = true
    const current = token.current
    const nextApplicant = { ...applicant, electricBillName: electricBill, bankStatementName: bankStatement }
    setApplicant(nextApplicant)
    setBusy(true)
    setError("")
    setNeedFiles(false)
    setBubbles((currentBubbles) => [
      ...currentBubbles,
      {
        id: `files-user-${current}`,
        from: "user",
        text: `Electric bill: ${electricBill}. Bank statement: ${bankStatement}.`,
      },
    ])
    try {
      setTyping(true)
      await delay(350)
      if (token.current !== current) return
      setBubbles((currentBubbles) => [
        ...currentBubbles,
        { id: `sama-${current}`, from: "bot", text: samaFetchMessage },
      ])
      setTyping(false)
      const response = await fetch("/api/sama", { method: "POST" })
      const fetched = (await response.json().catch(() => ({}))) as Partial<Applicant> & { error?: string }
      if (!response.ok) throw new Error(fetched.error || "The SAMA record could not be fetched.")
      if (token.current !== current) return
      const assessedApplicant = { ...nextApplicant, ...fetched }
      setApplicant(assessedApplicant)
      const assessed = await decisionApi<AssessResponse>("assess", {
        applicant: assessedApplicant,
        phase: "final",
      })
      if (token.current !== current) return
      if (assessed.continue) throw new Error("The application could not be submitted.")
      setBubbles((currentBubbles) => [
        ...currentBubbles,
        { id: `review-${current}`, from: "bot", text: reviewMessage },
      ])
      setDecision(assessed.decision)
      setApplicationId(assessed.applicationId)
      setInReview(true)
      setBusy(false)
    } catch (caught) {
      if (token.current !== current) return
      setError(caught instanceof Error ? caught.message : "The SAMA record could not be fetched.")
      setBusy(false)
    } finally {
      lock.current = false
    }
  }

  const question = questions[cursor]
  const calls = decision?.apiCalls ?? liveLookups(applicant)
  const spent = calls.filter((call) => call.status === "called").reduce((sum, call) => sum + call.cost, 0)
  const saved = calls.filter((call) => call.status === "skipped").reduce((sum, call) => sum + call.cost, 0)
  const showExamples = !decision && !inReview && !busy && !typing && bubbles.every((bubble) => bubble.from === "bot")
  const customerQuestions = questions.filter((item) =>
    (customerQuestionKeys as readonly string[]).includes(item.key),
  )
  const fetchedQuestions = questions.filter((item) =>
    (fetchedQuestionKeys as readonly string[]).includes(item.key),
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div>
        <p className="text-sm font-medium text-sortitt-orange">Credit decision</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Tell me about the application</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-sortitt-muted">
          I collect the details in chat, check eligibility before the expensive credit-bureau lookup, then assign a
          cohort and a credit policy. Nothing here calls a model or a database. It stays in memory.
        </p>

        <section className="mt-6 overflow-hidden rounded-3xl border border-sortitt-border bg-white shadow-sm">
          <div ref={logRef} className="flex h-[32rem] flex-col gap-4 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
            {bubbles.map((bubble) => (
              <div key={bubble.id} className={`flex gap-3 ${bubble.from === "user" ? "justify-end" : ""}`}>
                {bubble.from === "bot" ? (
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sortitt-orange text-xs font-semibold text-white">
                    S
                  </span>
                ) : null}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    bubble.from === "user" ? "bg-sortitt-dark text-white" : "bg-sortitt-soft text-sortitt-ink"
                  }`}
                >
                  {bubble.from === "bot" ? <p className="mb-1 text-xs font-medium text-sortitt-orange">Manageaze assistant</p> : null}
                  {bubble.text}
                </div>
              </div>
            ))}
            {typing ? (
              <div className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sortitt-orange text-xs font-semibold text-white">
                  S
                </span>
                <p className="rounded-2xl bg-sortitt-soft px-4 py-3 text-sm text-sortitt-muted">Typing…</p>
              </div>
            ) : null}
          </div>

          <div className="border-t border-sortitt-border px-4 py-4 sm:px-6">
            {error ? <p className="mb-3 text-sm text-red-700">{error}</p> : null}
            {showExamples ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {examples.map((example) => (
                  <button
                    key={example.id}
                    type="button"
                    className="rounded-full border border-sortitt-border px-3 py-1.5 text-xs font-medium text-sortitt-ink"
                    onClick={() => void play(example.applicant)}
                  >
                    {example.label}
                  </button>
                ))}
              </div>
            ) : null}
            {decision || inReview ? (
              <button type="button" className={btnPrimary} onClick={restart}>
                Start another application
              </button>
            ) : busy || typing ? (
              <p className="text-sm text-sortitt-muted">{busy ? "Checking that answer…" : "One moment…"}</p>
            ) : question.kind === "choice" && question.options ? (
              <div className="flex flex-wrap gap-2">
                {question.options.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    disabled={busy || typing}
                    className="rounded-full border border-sortitt-border px-3 py-2 text-sm font-medium text-sortitt-ink disabled:opacity-50"
                    onClick={() => void answer(option.value as never, option.label)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : needFiles ? (
              <form
                className="flex flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  void submitFiles()
                }}
              >
                <FilePick
                  label="Electric bill"
                  fileName={electricBill}
                  inputRef={electricRef}
                  onPick={setElectricBill}
                />
                <FilePick
                  label="Bank statement"
                  fileName={bankStatement}
                  inputRef={bankRef}
                  onPick={setBankStatement}
                />
                <button type="submit" className={btnPrimary} disabled={!electricBill || !bankStatement}>
                  Continue
                </button>
              </form>
            ) : question.kind === "boolean" ? (
              <div className="flex gap-2">
                <button type="button" className={btnPrimary} disabled={busy || typing} onClick={() => void answer(true, "Yes")}>
                  Yes
                </button>
                <button
                  type="button"
                  className="inline-flex h-10 items-center rounded-full border border-sortitt-border px-4 text-sm font-medium disabled:opacity-50"
                  disabled={busy || typing}
                  onClick={() => void answer(false, "No")}
                >
                  No
                </button>
              </div>
            ) : (
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  submitNumber()
                }}
              >
                <input
                  ref={inputRef}
                  className={fieldClass}
                  inputMode="decimal"
                  value={draft}
                  disabled={busy || typing}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={question.unit === "sar" ? "Amount in SAR" : question.unit === "years" ? "Years" : "Type a number"}
                  aria-label={question.short}
                />
                <button type="submit" className={btnPrimary} disabled={busy || typing}>
                  Send
                </button>
              </form>
            )}
          </div>
        </section>

        {inReview ? (
          <p className="mt-6 rounded-3xl border border-sortitt-border bg-white p-5 text-sm text-sortitt-ink">
            {reviewMessage}
            {applicationId ? ` Reference ${applicationId}.` : ""}
          </p>
        ) : decision ? (
          <div className="mt-6">
            <DecisionCard decision={decision} applicant={applicant} applicationId={applicationId ?? undefined} />
          </div>
        ) : null}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <section className="rounded-3xl border border-sortitt-border bg-white p-4">
          <h2 className="text-sm font-semibold">Lookups</h2>
          <p className="mt-1 text-xs leading-5 text-sortitt-muted">
            Later checks stay uncalled when an earlier rule already decides the application.
          </p>
          <ul className="mt-3 space-y-3">
            {calls.map((call) => (
              <li key={call.id} className="flex items-start justify-between gap-3 text-sm">
                <span>
                  <span className="block font-medium">{call.label}</span>
                  <span className="text-xs text-sortitt-muted">{call.reason}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-sortitt-muted">SAR {call.cost}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm font-medium">
            Spent SAR {spent}
            {saved > 0 ? ` · Saved SAR ${saved}` : ""}
          </p>
        </section>
        <section className="rounded-3xl border border-sortitt-border bg-white p-4">
          <h2 className="text-sm font-semibold">Collected so far</h2>
          <ul className="mt-3 space-y-2">
            {customerQuestions.map((item) => {
              const value = applicant[item.key]
              return (
                <li key={item.key} className="flex justify-between gap-3 text-sm">
                  <span className="text-sortitt-muted">{item.short}</span>
                  <span className="text-right font-medium">{value === undefined ? "—" : displayStored(item, value)}</span>
                </li>
              )
            })}
            {fetchedQuestions.map((item) => {
              const value = applicant[item.key]
              if (value === undefined) return null
              return (
                <li key={item.key} className="flex justify-between gap-3 text-sm">
                  <span className="text-sortitt-muted">{item.short}</span>
                  <span className="text-right font-medium">{displayStored(item, value)}</span>
                </li>
              )
            })}
            <li className="flex justify-between gap-3 text-sm">
              <span className="text-sortitt-muted">Electric bill</span>
              <span className="max-w-[9rem] truncate text-right font-medium">{applicant.electricBillName ?? "—"}</span>
            </li>
            <li className="flex justify-between gap-3 text-sm">
              <span className="text-sortitt-muted">Bank statement</span>
              <span className="max-w-[9rem] truncate text-right font-medium">{applicant.bankStatementName ?? "—"}</span>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  )
}

function FilePick({
  label,
  fileName,
  inputRef,
  onPick,
}: {
  label: string
  fileName: string
  inputRef: RefObject<HTMLInputElement | null>
  onPick: (name: string) => void
}) {
  return (
    <div className="text-sm">
      <span className="mb-1 block text-sortitt-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,image/*"
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(event) => onPick(event.target.files?.[0]?.name ?? "")}
        />
        <button
          type="button"
          className="inline-flex h-10 items-center rounded-full border border-sortitt-border bg-white px-4 text-sm font-medium text-sortitt-ink"
          onClick={() => inputRef.current?.click()}
        >
          Choose file
        </button>
        {fileName ? <span className="min-w-0 truncate text-sortitt-ink">{fileName}</span> : null}
      </div>
    </div>
  )
}
