"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { describeCondition, fieldLabel, formatValue } from "@/lib/decision/catalog"
import { decisionApi } from "@/lib/decision/client"
import type { ApplicationRecord, Decision } from "@/lib/decision/types"
import { DecisionCard } from "@/components/decision/decision-card"
import { btnPrimary, btnSecondary } from "@/components/decision/styles"

const reviewLabel = {
  in_review: "In review",
  rejected: "Rejected",
  referred: "Referred",
  declined: "Declined",
}

export function ApplicationView({ id }: { id: string }) {
  const [record, setRecord] = useState<ApplicationRecord | null>(null)
  const [replay, setReplay] = useState<Decision | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void decisionApi<ApplicationRecord>("application", { id })
      .then(setRecord)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Application not found."))
  }, [id])

  async function review(outcome: "rejected" | "referred") {
    if (!record) return
    setBusy(true)
    setError("")
    try {
      const next = await decisionApi<ApplicationRecord>("reviewApplication", { id: record.id, outcome })
      setRecord(next)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the review.")
    } finally {
      setBusy(false)
    }
  }

  async function runReplay() {
    if (!record) return
    setError("")
    try {
      const response = await decisionApi<{ decision: Decision }>(
        "simulate",
        { applicant: record.applicant },
      )
      setReplay(response.decision)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not replay this application.")
    }
  }

  if (error && !record) return <p className="text-sm text-red-700">{error}</p>
  if (!record) return <p className="text-sm text-sortitt-muted">Loading application…</p>

  return (
    <div className="space-y-5">
      <div>
        <Link href="/decision/reviews" className="text-sm font-medium text-sortitt-orange">
          Back to reviews
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{record.id}</h1>
        <p className="mt-2 text-sm text-sortitt-muted">{new Date(record.createdAt).toLocaleString()}</p>
        <p className="mt-2 text-sm font-medium">{reviewLabel[record.reviewStatus]}</p>
      </div>
      {record.reviewStatus === "in_review" ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} disabled={busy} onClick={() => void review("referred")}>
            Refer
          </button>
          <button type="button" className={btnSecondary} disabled={busy} onClick={() => void review("rejected")}>
            Reject
          </button>
        </div>
      ) : null}
      <DecisionCard decision={record.decision} applicant={record.applicant} />
      <section className="rounded-3xl border border-sortitt-border bg-white p-5">
        <h2 className="text-lg font-semibold">Applicant data used</h2>
        <dl className="mt-3 grid gap-2 sm:grid-cols-2">
          {Object.entries(record.applicant).map(([key, value]) => (
            <div key={key} className="flex justify-between gap-3 text-sm">
              <dt className="text-sortitt-muted">{fieldLabel(key as keyof typeof record.applicant)}</dt>
              <dd className="font-medium">{formatValue(key as keyof typeof record.applicant, value)}</dd>
            </div>
          ))}
        </dl>
      </section>
      {record.cohortSnapshot ? (
        <section className="rounded-3xl border border-sortitt-border bg-white p-5">
          <h2 className="text-lg font-semibold">Cohort at decision time</h2>
          <p className="mt-1 text-sm text-sortitt-muted">
            {record.cohortSnapshot.name}, priority {record.cohortSnapshot.priority}, version stored with this application.
          </p>
          <ul className="mt-3 space-y-1 text-sm">
            {record.cohortSnapshot.conditions.map((condition) => (
              <li key={condition.id}>{describeCondition(condition)}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {record.policySnapshot ? (
        <section className="rounded-3xl border border-sortitt-border bg-white p-5">
          <h2 className="text-lg font-semibold">Policy at decision time</h2>
          <p className="mt-1 text-sm text-sortitt-muted">
            {record.policySnapshot.name}. Maximum SAR {record.policySnapshot.maxLoan.toLocaleString("en-US")} at{" "}
            {(record.policySnapshot.profitRate * 100).toFixed(2)}%.
          </p>
        </section>
      ) : null}
      <div>
        <button type="button" className={btnSecondary} onClick={() => void runReplay()}>
          Assess again with current rules
        </button>
        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
        {replay ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-sortitt-muted">
              {replay.outcome === record.decision.outcome
                ? "The outcome is unchanged under the rules in force now."
                : `Under the rules in force now this would be ${replay.outcome}. The stored decision is unchanged.`}
            </p>
            <DecisionCard decision={replay} allowWhatIf={false} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
