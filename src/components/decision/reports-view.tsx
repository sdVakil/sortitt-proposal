"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { percent, sar } from "@/lib/decision/catalog"
import { decisionApi, staffRole } from "@/lib/decision/client"
import { reportCsv } from "@/lib/decision/report"
import type { Report } from "@/lib/decision/types"
import { RoleBar } from "@/components/decision/role-bar"
import { btnSecondary, cardClass } from "@/components/decision/styles"

const employmentLabels: Record<string, string> = {
  employed: "Employed",
  self_employed: "Self-employed",
  pensioner: "Pensioner",
  Unknown: "Not captured",
}

export function ReportsView() {
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    const next = await decisionApi<Report>("report", {}, staffRole())
    setReport(next)
  }, [])

  useEffect(() => {
    void load().catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load reports."))
    const onRole = () => {
      void load().catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load reports."))
    }
    window.addEventListener("decision-role", onRole)
    return () => window.removeEventListener("decision-role", onRole)
  }, [load])

  function download() {
    if (!report) return
    const blob = new Blob([reportCsv(report)], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "manageaze-credit-report.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-sortitt-orange">Credit decision</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Reports</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-sortitt-muted">
            Counts, rates, exposure, and decline reasons from applications held in memory.
          </p>
        </div>
        <button type="button" className={btnSecondary} onClick={download} disabled={!report || report.total === 0}>
          Export CSV
        </button>
      </div>
      <RoleBar />
      {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {!report ? <p className="text-sm text-sortitt-muted">Loading reports…</p> : null}
      {report ? (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Metric label="Applications" value={String(report.total)} />
            <Metric label="Approved" value={rate(report.approve, report.total)} />
            <Metric label="Referred" value={rate(report.refer, report.total)} />
            <Metric label="Declined" value={rate(report.decline, report.total)} />
          </div>
          <section className={cardClass}>
            <h2 className="text-lg font-semibold">By cohort</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="text-xs text-sortitt-muted">
                  <tr>
                    <th className="py-2 font-medium">Cohort</th>
                    <th className="py-2 font-medium">Applications</th>
                    <th className="py-2 font-medium">Approval rate</th>
                    <th className="py-2 font-medium">Average loan</th>
                    <th className="py-2 font-medium">Exposure</th>
                    <th className="py-2 font-medium">Profit rate</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byCohort.map((cohort) => (
                    <tr key={cohort.id} className="border-t border-sortitt-border">
                      <td className="py-3 font-medium">{cohort.name}</td>
                      <td>{cohort.applications}</td>
                      <td>{cohort.applications === 0 ? "—" : rate(cohort.approved, cohort.applications)}</td>
                      <td>{cohort.approved === 0 ? "—" : sar(cohort.averageLoan)}</td>
                      <td>{sar(cohort.exposure)}</td>
                      <td>{cohort.profitRate === null ? "—" : percent(cohort.profitRate, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <div className="grid gap-5 lg:grid-cols-2">
            <Bars title="By nationality" rows={report.byNationality} />
            <Bars
              title="By employment"
              rows={report.byEmployment.map((row) => ({
                name: employmentLabels[row.name] ?? row.name,
                count: row.count,
              }))}
            />
          </div>
          <section className={cardClass}>
            <h2 className="text-lg font-semibold">Decline reasons</h2>
            {report.declineReasons.length === 0 ? (
              <p className="mt-3 text-sm text-sortitt-muted">No declines yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {report.declineReasons.map((reason) => (
                  <li key={reason.reason} className="flex justify-between text-sm">
                    <span>{reason.reason}</span>
                    <span className="font-medium">{reason.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className={cardClass}>
            <h2 className="text-lg font-semibold">Applications</h2>
            {report.applications.length === 0 ? (
              <p className="mt-3 text-sm text-sortitt-muted">
                No applications yet. Start one from the chat.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-sortitt-border">
                {report.applications.map((application) => (
                  <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <Link href={`/decision/applications/${application.id}`} className="font-medium text-sortitt-orange">
                      {application.id}
                    </Link>
                    <span className="capitalize">{application.outcome}</span>
                    <span>{application.cohortName}</span>
                    <span>{application.amount === null ? "—" : sar(application.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}

function rate(count: number, total: number) {
  if (total === 0) return "0%"
  return `${Math.round((count / total) * 100)}%`
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className={cardClass}>
      <p className="text-xs text-sortitt-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  )
}

function Bars({ title, rows }: { title: string; rows: { name: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.count))
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-sortitt-muted">No data yet.</p> : null}
      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li key={row.name}>
            <div className="flex justify-between text-sm">
              <span>{row.name}</span>
              <span className="font-medium">{row.count}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-sortitt-soft">
              <div className="h-2 rounded-full bg-sortitt-orange" style={{ width: `${(row.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
