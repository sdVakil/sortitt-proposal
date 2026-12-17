import {
  describeCondition,
  fieldLabel,
  formatValue,
  parameterMeta,
  stageFields,
  stages,
} from "@/lib/decision/catalog"
import type {
  Applicant,
  ApiCall,
  Cohort,
  CohortDraft,
  Condition,
  CreditPolicy,
  Decision,
  EligibilityRule,
  EngineConfig,
  EngineResult,
  Financing,
  Outcome,
  ParameterKey,
  PolicyDraft,
  Reason,
  RuleCore,
  SalaryBasis,
  StageId,
} from "@/lib/decision/types"

export type EngineInput = {
  applicant: Applicant
  cohorts: Cohort[]
  policies: CreditPolicy[]
  config: EngineConfig
  phase: "gate" | "final"
  today: string
  includeDrafts?: boolean
  usePending?: boolean
}

type Line = { result: "pass" | "fail" | "missing"; detail: string; group: number }

function round2(value: number) {
  return Math.round(value * 100) / 100
}

function round4(value: number) {
  return Math.round(value * 10000) / 10000
}

export function present(value: unknown) {
  return value !== undefined && value !== null && value !== ""
}

function readValue(applicant: Applicant, parameter: ParameterKey, basis: SalaryBasis) {
  if (parameter === "salaryMonthly" && typeof applicant.salaryMonthly === "number") {
    return basis === "annual" ? applicant.salaryMonthly * 12 : applicant.salaryMonthly
  }
  return applicant[parameter]
}

export function matchesOperator(value: unknown, rule: RuleCore) {
  if (rule.operator === "any") return true
  if (rule.operator === "between" || rule.operator === "gte" || rule.operator === "lte") {
    if (typeof value !== "number" || !Number.isFinite(value)) return false
    if (rule.operator === "between") {
      return value >= (rule.min ?? Number.NEGATIVE_INFINITY) && value <= (rule.max ?? Number.POSITIVE_INFINITY)
    }
    if (rule.operator === "gte") {
      const bound = rule.min ?? (typeof rule.value === "number" ? rule.value : Number.NaN)
      return value >= bound
    }
    const bound = rule.max ?? (typeof rule.value === "number" ? rule.value : Number.NaN)
    return value <= bound
  }
  if (rule.operator === "eq") return value === rule.value
  if (rule.operator === "in") return (rule.values ?? []).includes(String(value))
  if (rule.operator === "not_in") return !(rule.values ?? []).includes(String(value))
  return false
}

function passes(applicant: Applicant, rule: RuleCore, basis: SalaryBasis) {
  const ok = matchesOperator(readValue(applicant, rule.parameter, basis), rule)
  if (rule.effect === "exclude" && rule.operator !== "any") return !ok
  return ok
}

function actualText(applicant: Applicant, parameter: ParameterKey, basis: SalaryBasis) {
  if (parameter === "salaryMonthly" && typeof applicant.salaryMonthly === "number") {
    const amount = basis === "annual" ? applicant.salaryMonthly * 12 : applicant.salaryMonthly
    const period = basis === "annual" ? "Annual" : "Monthly"
    return `${period} salary is SAR ${amount.toLocaleString("en-US")}`
  }
  return `${parameterMeta[parameter].label} is ${formatValue(parameter, applicant[parameter])}`
}

function inForce(from: string, to: string | null, today: string) {
  if (from && today < from) return false
  if (to && today > to) return false
  return true
}

function stageIndex(stage: StageId) {
  return stages.findIndex((item) => item.id === stage)
}

function apiCalls(stop: StageId | null): ApiCall[] {
  const last = stop ? stageIndex(stop) : stages.length - 1
  return stages.map((stage, index) => ({
    id: stage.id,
    label: stage.label,
    cost: stage.cost,
    status: index <= last ? "called" : "skipped",
    reason:
      index <= last
        ? "Lookup ran"
        : "Skipped because an earlier rule stopped the application",
  }))
}

function costs(calls: ApiCall[]) {
  const apiCost = calls.filter((call) => call.status === "called").reduce((sum, call) => sum + call.cost, 0)
  const savedApiCost = calls.filter((call) => call.status === "skipped").reduce((sum, call) => sum + call.cost, 0)
  return { apiCost, savedApiCost }
}

function decisionShell(partial: Omit<Decision, "apiCost" | "savedApiCost" | "apiCalls"> & { stoppedAt: StageId | null }): Decision {
  const calls = apiCalls(partial.stoppedAt)
  return { ...partial, apiCalls: calls, ...costs(calls) }
}

function groupsOf(conditions: Condition[]) {
  const map = new Map<number, Condition[]>()
  for (const condition of conditions) {
    const list = map.get(condition.group) ?? []
    list.push(condition)
    map.set(condition.group, list)
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list)
}

function evaluateConditions(applicant: Applicant, conditions: Condition[], basis: SalaryBasis) {
  const groups = groupsOf(conditions)
  const lines: Line[] = []
  let matched = false
  let missing = false
  if (groups.length === 0) {
    return { matched: false, missing: false, lines }
  }
  for (const group of groups) {
    const groupNo = group[0]?.group ?? 0
    const prefix = groups.length > 1 ? `Alternative ${groupNo + 1}: ` : ""
    let groupPass = true
    let saw = false
    for (const condition of group) {
      const raw = applicant[condition.parameter]
      if (!present(raw)) {
        if (condition.mandatory) {
          groupPass = false
          missing = true
          saw = true
          lines.push({
            group: groupNo,
            result: "missing",
            detail: `${prefix}${parameterMeta[condition.parameter].label} was not provided.`,
          })
        }
        continue
      }
      saw = true
      const ok = passes(applicant, condition, basis)
      if (!ok) groupPass = false
      lines.push({
        group: groupNo,
        result: ok ? "pass" : "fail",
        detail: `${prefix}${actualText(applicant, condition.parameter, basis)}, ${ok ? "which satisfies" : "which does not satisfy"} ${describeCondition(condition, basis)}.`,
      })
    }
    if (groupPass && saw) matched = true
  }
  return { matched, missing, lines }
}

function affordable(instalment: number, factor: number, tenure: number) {
  if (instalment <= 0 || tenure <= 0 || factor <= 0) return 0
  return (instalment * tenure) / factor
}

function finance(
  policy: PolicyDraft,
  salary: number,
  obligations: number,
  borderline: number,
): { status: Outcome; financing: Financing; detail: string } {
  const tenure = policy.maxTenure
  const years = tenure / 12
  const factor = 1 + policy.profitRate * years
  const dbrRoom = salary * policy.maxDbr - obligations
  const fromDbr = affordable(dbrRoom, factor, tenure)
  const fromCap = affordable(policy.maxMonthlyInstalment, factor, tenure)
  const amount = Math.floor(Math.max(0, Math.min(fromDbr, fromCap, policy.maxLoan)))
  let binding = "cohort maximum loan"
  if (fromDbr <= fromCap && fromDbr <= policy.maxLoan) binding = "debt burden ratio"
  else if (fromCap <= policy.maxLoan) binding = "maximum monthly instalment"
  const instalment = tenure > 0 ? (amount * factor) / tenure : 0
  const dbr = salary > 0 ? (obligations + instalment) / salary : 1
  const financing: Financing = {
    maxLoanAmount: amount,
    profitRate: policy.profitRate,
    minTenure: policy.minTenure,
    tenureMonths: tenure,
    monthlyInstalment: round2(instalment),
    dbr: round4(dbr),
    bindingConstraint: binding,
    requiredDocuments: policy.requiredDocuments,
  }
  if (salary <= 0 || dbrRoom <= 0 || amount <= 0) {
    return {
      status: "decline",
      financing,
      detail: "Existing payments use the full debt-burden allowance, so no loan amount is available.",
    }
  }
  if (amount < policy.minLoan) {
    const close = amount >= policy.minLoan * borderline
    return {
      status: close ? "refer" : "decline",
      financing,
      detail: close
        ? `The affordable amount is SAR ${amount.toLocaleString("en-US")}, just under the minimum of SAR ${policy.minLoan.toLocaleString("en-US")}.`
        : `The affordable amount is SAR ${amount.toLocaleString("en-US")}, below the minimum of SAR ${policy.minLoan.toLocaleString("en-US")}.`,
    }
  }
  return {
    status: "approve",
    financing,
    detail: `Maximum eligible amount is SAR ${amount.toLocaleString("en-US")}, limited by the ${binding}. Profit rate is ${(policy.profitRate * 100).toFixed(2)}% over ${tenure} months.`,
  }
}

function emptyMatch(): Decision["matchingCohorts"] {
  return []
}

function blocked(
  outcome: Outcome,
  summary: string,
  reasons: Reason[],
  stoppedAt: StageId | null,
): EngineResult {
  return {
    kind: "decision",
    decision: decisionShell({
      outcome,
      summary,
      cohortId: null,
      cohortName: null,
      cohortVersion: null,
      policyId: null,
      policyName: null,
      policyVersion: null,
      matchingCohorts: emptyMatch(),
      financing: null,
      reasons,
      stoppedAt,
    }),
  }
}

function selectable(cohort: Cohort, includeDrafts: boolean) {
  if (cohort.status === "active") return true
  return includeDrafts && (cohort.status === "draft" || cohort.status === "pending_approval")
}

function policyView(policy: CreditPolicy, usePending: boolean) {
  if (usePending && policy.pending) {
    return { draft: policy.pending, version: policy.version + 1, proposed: true }
  }
  return { draft: policy, version: policy.version, proposed: false }
}

function policyUsable(policy: CreditPolicy, includeDrafts: boolean, usePending: boolean) {
  if (usePending && policy.pending) return true
  if (policy.status === "active") return true
  return includeDrafts && (policy.status === "draft" || policy.status === "pending_approval")
}

export function runEngine(input: EngineInput): EngineResult {
  const { applicant, config } = input
  const basis = config.salaryBasis
  const rules = [...config.rules].sort((a, b) => stageIndex(a.stage) - stageIndex(b.stage))

  if (input.phase === "gate") {
    for (const rule of rules) {
      if (!present(applicant[rule.parameter])) continue
      if (passes(applicant, rule, basis)) continue
      const detail = `${actualText(applicant, rule.parameter, basis)}, which fails “${rule.name}” (${describeCondition(rule, basis)}).`
      const reasons: Reason[] = [
        { layer: "eligibility", rule: rule.name, result: rule.onFail === "decline" ? "fail" : "refer", detail },
        {
          layer: "cohort",
          rule: "Cohort matching",
          result: "skip",
          detail: "Cohort matching did not run because eligibility stopped the application.",
        },
        {
          layer: "policy",
          rule: "Credit policy",
          result: "skip",
          detail: "No credit policy was applied.",
        },
      ]
      const summary =
        rule.onFail === "decline"
          ? `Declined. ${detail} Later paid lookups were skipped.`
          : `Referred. ${detail} Later paid lookups were skipped.`
      return blocked(rule.onFail, summary, reasons, rule.stage)
    }
    return { kind: "continue" }
  }

  const reasons: Reason[] = []
  let eligibility: Outcome | null = null
  let stoppedAt: StageId | null = null

  for (const stage of stages) {
    const stageRules = rules.filter((rule) => rule.stage === stage.id)
    let halt = false
    for (const rule of stageRules) {
      if (!present(applicant[rule.parameter])) {
        eligibility = eligibility === "decline" ? "decline" : "refer"
        reasons.push({
          layer: "eligibility",
          rule: rule.name,
          result: "refer",
          detail: `${parameterMeta[rule.parameter].label} is missing, so “${rule.name}” cannot be treated as passed.`,
        })
        if (rule.stopProcessing) {
          stoppedAt = stage.id
          halt = true
          break
        }
        continue
      }
      if (passes(applicant, rule, basis)) {
        reasons.push({
          layer: "eligibility",
          rule: rule.name,
          result: "pass",
          detail: `${actualText(applicant, rule.parameter, basis)}, which satisfies “${rule.name}”.`,
        })
        continue
      }
      const failed = rule.onFail === "refer" ? "refer" : "decline"
      eligibility = eligibility === "decline" || failed === "decline" ? "decline" : "refer"
      reasons.push({
        layer: "eligibility",
        rule: rule.name,
        result: failed === "decline" ? "fail" : "refer",
        detail: `${actualText(applicant, rule.parameter, basis)}, which fails “${rule.name}” (${describeCondition(rule, basis)}).`,
      })
      if (rule.stopProcessing) {
        stoppedAt = stage.id
        halt = true
        break
      }
    }
    if (halt) break
    const missing = stageFields[stage.id].filter((field) => !present(applicant[field]))
    if (missing.length > 0) {
      eligibility = "refer"
      stoppedAt = stage.id
      reasons.push({
        layer: "eligibility",
        rule: "Required data",
        result: "refer",
        detail: `Missing ${missing.map((field) => fieldLabel(field)).join(", ")}. Incomplete data is referred rather than treated as acceptable.`,
      })
      break
    }
  }

  if (eligibility) {
    reasons.push(
      {
        layer: "cohort",
        rule: "Cohort matching",
        result: "skip",
        detail: "Cohort matching did not run because eligibility did not pass.",
      },
      {
        layer: "policy",
        rule: "Credit policy",
        result: "skip",
        detail: "No credit policy was applied.",
      },
    )
    const lead = reasons.find((reason) => reason.result === "fail" || reason.result === "refer")
    const summary =
      eligibility === "decline"
        ? `Declined. ${lead?.detail ?? "An eligibility rule failed."}${stoppedAt ? " Later paid lookups were skipped." : ""}`
        : `Referred for review. ${lead?.detail ?? "Information is incomplete."}`
    return blocked(eligibility, summary, reasons, stoppedAt)
  }

  const matches: {
    cohort: Cohort
    draft: CohortDraft
    version: number
    lines: Line[]
  }[] = []
  let missingCohort = false

  for (const cohort of input.cohorts) {
    if (!selectable(cohort, Boolean(input.includeDrafts))) continue
    const pending = input.usePending && cohort.pending ? cohort.pending : null
    const draft: CohortDraft = pending ?? cohort
    const version = pending ? cohort.version + 1 : cohort.version
    if (!inForce(draft.effectiveFrom, draft.effectiveTo, input.today)) {
      reasons.push({
        layer: "cohort",
        rule: cohort.name,
        result: "skip",
        detail: `${cohort.name} is outside its effective dates.`,
      })
      continue
    }
    const evaluation = evaluateConditions(applicant, draft.conditions, basis)
    if (evaluation.missing) missingCohort = true
    if (evaluation.matched) {
      matches.push({ cohort, draft, version, lines: evaluation.lines })
      continue
    }
    const cause = evaluation.lines.find((line) => line.result === "fail" || line.result === "missing")
    reasons.push({
      layer: "cohort",
      rule: cohort.name,
      result: evaluation.missing && !evaluation.lines.some((line) => line.result === "fail") ? "refer" : "fail",
      detail: cause?.detail ?? `${cohort.name} did not match.`,
    })
  }

  if (matches.length === 0) {
    const outcome: Outcome = missingCohort ? "refer" : "decline"
    reasons.push({
      layer: "decision",
      rule: "Cohort assignment",
      result: outcome === "decline" ? "fail" : "refer",
      detail: missingCohort
        ? "No cohort could be confirmed because required data is missing."
        : "No active cohort matches this applicant.",
    })
    return {
      kind: "decision",
      decision: decisionShell({
        outcome,
        summary: missingCohort
          ? "Referred for review. Cohort assignment is incomplete."
          : "Declined. No active cohort matches this applicant.",
        cohortId: null,
        cohortName: null,
        cohortVersion: null,
        policyId: null,
        policyName: null,
        policyVersion: null,
        matchingCohorts: [],
        financing: null,
        reasons,
        stoppedAt: null,
      }),
    }
  }

  const matchingCohorts = matches
    .map((match) => ({
      id: match.cohort.id,
      name: match.draft.name,
      priority: match.draft.priority,
    }))
    .sort((a, b) => a.priority - b.priority)
  const best = matchingCohorts[0]?.priority ?? 0
  const top = matches.filter((match) => match.draft.priority === best)
  const overlap = matches.some((match) => match.draft.overlap === "refer")

  if (top.length > 1 || (overlap && matches.length > 1)) {
    reasons.push({
      layer: "decision",
      rule: "Cohort priority",
      result: "refer",
      detail:
        top.length > 1
          ? `${top.map((match) => match.draft.name).join(" and ")} share priority ${best}. Assignment is ambiguous.`
          : "More than one cohort matches and at least one is marked to refer on overlap.",
    })
    return {
      kind: "decision",
      decision: decisionShell({
        outcome: "refer",
        summary: "Referred for review. Cohort assignment is ambiguous.",
        cohortId: null,
        cohortName: null,
        cohortVersion: null,
        policyId: null,
        policyName: null,
        policyVersion: null,
        matchingCohorts,
        financing: null,
        reasons,
        stoppedAt: null,
      }),
    }
  }

  const winner = top[0]
  for (const line of winner.lines) {
    reasons.push({
      layer: "cohort",
      rule: winner.draft.name,
      result: line.result === "missing" ? "refer" : line.result,
      detail: line.detail,
    })
  }
  reasons.push({
    layer: "decision",
    rule: "Cohort priority",
    result: "pass",
    detail:
      matches.length === 1
        ? `${winner.draft.name} is the only match, at priority ${winner.draft.priority}.`
        : `${matches.length} cohorts matched. ${winner.draft.name} has priority ${winner.draft.priority}, the highest, so its policy applies.`,
  })

  const policy = input.policies.find((item) => item.id === winner.draft.policyId)
  if (!policy || !policyUsable(policy, Boolean(input.includeDrafts), Boolean(input.usePending))) {
    reasons.push({
      layer: "policy",
      rule: "Credit policy",
      result: "refer",
      detail: "The matched cohort does not have an active credit policy.",
    })
    return {
      kind: "decision",
      decision: decisionShell({
        outcome: "refer",
        summary: `Referred for review. ${winner.draft.name} matches, but its credit policy is not active.`,
        cohortId: winner.cohort.id,
        cohortName: winner.draft.name,
        cohortVersion: winner.version,
        policyId: policy?.id ?? null,
        policyName: policy?.name ?? null,
        policyVersion: null,
        matchingCohorts,
        financing: null,
        reasons,
        stoppedAt: null,
      }),
    }
  }

  const view = policyView(policy, Boolean(input.usePending))
  if (!inForce(view.draft.effectiveFrom, view.draft.effectiveTo, input.today)) {
    reasons.push({
      layer: "policy",
      rule: view.draft.name,
      result: "refer",
      detail: "The credit policy is outside its effective dates.",
    })
    return {
      kind: "decision",
      decision: decisionShell({
        outcome: "refer",
        summary: `Referred for review. ${winner.draft.name} matches, but the credit policy is not in force.`,
        cohortId: winner.cohort.id,
        cohortName: winner.draft.name,
        cohortVersion: winner.version,
        policyId: policy.id,
        policyName: view.draft.name,
        policyVersion: view.version,
        matchingCohorts,
        financing: null,
        reasons,
        stoppedAt: null,
      }),
    }
  }

  if (view.draft.maxTenure < 1) {
    reasons.push({
      layer: "policy",
      rule: view.draft.name,
      result: "refer",
      detail: "The credit policy has no usable tenure.",
    })
    return {
      kind: "decision",
      decision: decisionShell({
        outcome: "refer",
        summary: "Referred for review. The credit policy tenure is not configured.",
        cohortId: winner.cohort.id,
        cohortName: winner.draft.name,
        cohortVersion: winner.version,
        policyId: policy.id,
        policyName: view.draft.name,
        policyVersion: view.version,
        matchingCohorts,
        financing: null,
        reasons,
        stoppedAt: null,
      }),
    }
  }

  const salary = applicant.salaryMonthly ?? 0
  const obligations = applicant.existingMonthlyObligations ?? 0
  const priced = finance(view.draft, salary, obligations, config.borderlineRatio)
  reasons.push({
    layer: "policy",
    rule: view.draft.name,
    result: priced.status === "approve" ? "pass" : priced.status === "refer" ? "refer" : "fail",
    detail: priced.detail,
  })
  const summary =
    priced.status === "approve"
      ? `Approved under ${winner.draft.name}. Maximum SAR ${priced.financing.maxLoanAmount.toLocaleString("en-US")} at ${(priced.financing.profitRate * 100).toFixed(2)}% over ${priced.financing.tenureMonths} months.`
      : priced.status === "refer"
        ? `Referred for review. ${priced.detail}`
        : `Declined. ${priced.detail}`

  return {
    kind: "decision",
    decision: decisionShell({
      outcome: priced.status,
      summary,
      cohortId: winner.cohort.id,
      cohortName: winner.draft.name,
      cohortVersion: winner.version,
      policyId: policy.id,
      policyName: view.draft.name,
      policyVersion: view.version,
      matchingCohorts,
      financing: priced.financing,
      reasons,
      stoppedAt: null,
    }),
  }
}
