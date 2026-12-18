"use client"

import Link from "next/link"
import { useState } from "react"
import { percent, sar } from "@/lib/decision/catalog"
import { decisionApi } from "@/lib/decision/client"
import type { Applicant, Decision } from "@/lib/decision/types"
import { useDecisionRole } from "@/components/decision/role-context"
import { btnSecondary, fieldClass } from "@/components/decision/styles"

const tone = {
  approve: "bg-emerald-50 text-emerald-800",
  refer: "bg-amber-50 text-amber-900",
  decline: "bg-red-50 text-red-800",
}

const label = { approve: "Approve", refer: "Refer", decline: "Decline" }

const layers = [
  ["eligibility", "Eligibility"],
  ["cohort", "Cohort"],
  ["policy", "Credit policy"],
  ["decision", "Decision"],
] as const

export function DecisionCard({
  decision,
  applicant,
  applicationId,
  allowWhatIf = true,
}: {
  decision: Decision
  applicant?: Applicant
  applicationId?: string
  allowWhatIf?: boolean
}) {
  const role = useDecisionRole()
  return (
    <section className="rounded-3xl border border-sortitt-border bg-white p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${tone[decision.outcome]}`}>
          {label[decision.outcome]}
        </span>
        {decision.cohortName ? (
          <span className="text-sm font-medium text-sortitt-ink">{decision.cohortName}</span>
        ) : null}
        {applicationId && role === "admin" ? (
          <Link href={`/decision/applications/${applicationId}`} className="text-sm font-medium text-sortitt-orange">
            {applicationId}
          </Link>
        ) : applicationId ? (
          <span className="text-sm font-medium text-sortitt-ink">{applicationId}</span>
        ) : null}
      </div>
      <p className="mt-3 text-sm leading-6 text-sortitt-muted">{decision.summary}</p>

      {decision.financing ? (
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <Stat label="Maximum loan" value={sar(decision.financing.maxLoanAmount)} />
          <Stat label="Profit rate" value={percent(decision.financing.profitRate, 2)} />
          <Stat
            label="Tenure"
            value={`${decision.financing.minTenure}–${decision.financing.tenureMonths} months`}
          />
          <Stat label="Monthly instalment" value={sar(decision.financing.monthlyInstalment)} />
          <Stat label="Debt burden" value={percent(decision.financing.dbr)} />
          <Stat label="Limited by" value={decision.financing.bindingConstraint} />
        </dl>
      ) : null}

      {decision.matchingCohorts.length > 1 ? (
        <p className="mt-4 text-sm text-sortitt-muted">
          Also matched: {decision.matchingCohorts.map((cohort) => `${cohort.name} (priority ${cohort.priority})`).join(", ")}.
        </p>
      ) : null}

      {decision.financing && decision.financing.requiredDocuments.length > 0 ? (
        <p className="mt-4 text-sm text-sortitt-muted">
          Documents: {decision.financing.requiredDocuments.join(", ")}.
        </p>
      ) : null}

      <div className="mt-4 grid gap-2">
        {decision.apiCalls.map((call) => (
          <div key={call.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="text-sortitt-ink">{call.label}</span>
            <span className={call.status === "skipped" ? "text-emerald-700" : "text-sortitt-muted"}>
              {call.status === "skipped" ? `Skipped · saved SAR ${call.cost}` : `Called · SAR ${call.cost}`}
            </span>
          </div>
        ))}
        <p className="text-sm font-medium text-sortitt-ink">
          Lookup cost SAR {decision.apiCost}. Saved SAR {decision.savedApiCost}.
        </p>
      </div>

      <div className="mt-4 space-y-4">
        {layers.map(([key, title]) => {
          const reasons = decision.reasons.filter((reason) => reason.layer === key)
          if (reasons.length === 0) return null
          return (
            <div key={key}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-sortitt-muted">{title}</h3>
              <ul className="mt-2 space-y-2">
                {reasons.map((reason, index) => (
                  <li key={`${reason.rule}-${index}`} className="text-sm leading-6 text-sortitt-ink">
                    <span className="font-medium">{reason.rule}. </span>
                    {reason.detail}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      {allowWhatIf && applicant ? <WhatIf applicant={applicant} /> : null}
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-sortitt-soft px-4 py-3">
      <dt className="text-xs text-sortitt-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-sortitt-ink">{value}</dd>
    </div>
  )
}

function WhatIf({ applicant }: { applicant: Applicant }) {
  const [field, setField] = useState<"age" | "salaryMonthly" | "samaScore" | "existingMonthlyObligations">("salaryMonthly")
  const [value, setValue] = useState("")
  const [result, setResult] = useState<Decision | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function run() {
    const numeric = Number(value)
    if (!Number.isFinite(numeric)) {
      setError("Enter a number.")
      return
    }
    setBusy(true)
    setError("")
    try {
      const response = await decisionApi<{ decision: Decision }>("simulate", {
        applicant: { ...applicant, [field]: numeric },
      })
      setResult(response.decision)
    } catch (caught) {
      setResult(null)
      setError(caught instanceof Error ? caught.message : "Simulation failed.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-5 border-t border-sortitt-border pt-4">
      <h3 className="text-sm font-semibold text-sortitt-ink">What if one figure changed?</h3>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select className={fieldClass} value={field} onChange={(event) => setField(event.target.value as typeof field)}>
          <option value="salaryMonthly">Monthly salary</option>
          <option value="samaScore">SAMA score</option>
          <option value="age">Age</option>
          <option value="existingMonthlyObligations">Monthly debt payments</option>
        </select>
        <input
          className={fieldClass}
          inputMode="decimal"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="New value"
          aria-label="What-if value"
        />
        <button type="button" className={btnSecondary} onClick={() => void run()} disabled={busy}>
          {busy ? "Running" : "Simulate"}
        </button>
      </div>
      {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
      {result ? (
        <div className="mt-4">
          <DecisionCard decision={result} allowWhatIf={false} />
        </div>
      ) : null}
    </div>
  )
}
