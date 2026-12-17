import type {
  ApplicationRecord,
  Cohort,
  CreditPolicy,
  Report,
  ReportRow,
} from "@/lib/decision/types"

function row(app: ApplicationRecord): ReportRow {
  return {
    id: app.id,
    createdAt: app.createdAt,
    outcome: app.decision.outcome,
    cohortName: app.decision.cohortName ?? "Unassigned",
    amount: app.decision.financing?.maxLoanAmount ?? null,
    profitRate: app.decision.financing?.profitRate ?? null,
    nationality: app.applicant.nationality ?? "Unknown",
    employmentType: app.applicant.employmentType ?? "Unknown",
    age: app.applicant.age ?? null,
    salary: app.applicant.salaryMonthly ?? null,
    summary: app.decision.summary,
  }
}

export function buildReport(
  applications: ApplicationRecord[],
  cohorts: Cohort[],
  policies: CreditPolicy[],
): Report {
  const approve = applications.filter((app) => app.decision.outcome === "approve").length
  const refer = applications.filter((app) => app.decision.outcome === "refer").length
  const decline = applications.filter((app) => app.decision.outcome === "decline").length
  const declineReasons = new Map<string, number>()
  const byNationality = new Map<string, number>()
  const byEmployment = new Map<string, number>()

  for (const app of applications) {
    byNationality.set(
      app.applicant.nationality ?? "Unknown",
      (byNationality.get(app.applicant.nationality ?? "Unknown") ?? 0) + 1,
    )
    byEmployment.set(
      app.applicant.employmentType ?? "Unknown",
      (byEmployment.get(app.applicant.employmentType ?? "Unknown") ?? 0) + 1,
    )
    if (app.decision.outcome !== "decline") continue
    const fail = app.decision.reasons.find((reason) => reason.result === "fail")
    const key = fail?.rule ?? "Decline"
    declineReasons.set(key, (declineReasons.get(key) ?? 0) + 1)
  }

  const byCohort = cohorts
    .filter((cohort) => cohort.status !== "archived")
    .map((cohort) => {
      const rows = applications.filter((app) => app.decision.cohortId === cohort.id)
      const approved = rows.filter((app) => app.decision.outcome === "approve")
      const policy = policies.find((item) => item.id === cohort.policyId)
      const averageLoan =
        approved.length === 0
          ? 0
          : approved.reduce((sum, app) => sum + (app.decision.financing?.maxLoanAmount ?? 0), 0) /
            approved.length
      return {
        id: cohort.id,
        name: cohort.name,
        applications: rows.length,
        approved: approved.length,
        referred: rows.filter((app) => app.decision.outcome === "refer").length,
        declined: rows.filter((app) => app.decision.outcome === "decline").length,
        averageLoan: Math.round(averageLoan),
        exposure: approved.reduce((sum, app) => sum + (app.decision.financing?.maxLoanAmount ?? 0), 0),
        profitRate: policy?.profitRate ?? null,
      }
    })

  const unassigned = applications.filter((app) => !app.decision.cohortId)
  if (unassigned.length > 0) {
    byCohort.push({
      id: "none",
      name: "No cohort",
      applications: unassigned.length,
      approved: 0,
      referred: unassigned.filter((app) => app.decision.outcome === "refer").length,
      declined: unassigned.filter((app) => app.decision.outcome === "decline").length,
      averageLoan: 0,
      exposure: 0,
      profitRate: null,
    })
  }

  return {
    total: applications.length,
    approve,
    refer,
    decline,
    byCohort,
    byNationality: [...byNationality.entries()].map(([name, count]) => ({ name, count })),
    byEmployment: [...byEmployment.entries()].map(([name, count]) => ({ name, count })),
    declineReasons: [...declineReasons.entries()]
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count),
    applications: applications.map(row),
  }
}

export function reportCsv(report: Report) {
  const header = [
    "Application",
    "When",
    "Outcome",
    "Cohort",
    "Amount",
    "Profit rate",
    "Nationality",
    "Employment",
    "Age",
    "Salary",
    "Summary",
  ]
  const lines = report.applications.map((item) => [
    item.id,
    item.createdAt,
    item.outcome,
    item.cohortName,
    item.amount === null ? "" : String(item.amount),
    item.profitRate === null ? "" : String(item.profitRate),
    item.nationality,
    item.employmentType,
    item.age === null ? "" : String(item.age),
    item.salary === null ? "" : String(item.salary),
    item.summary,
  ])
  return [header, ...lines]
    .map((cells) => cells.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
    .join("\n")
}
