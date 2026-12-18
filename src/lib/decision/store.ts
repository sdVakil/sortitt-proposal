import { questions } from "@/lib/decision/catalog"
import { present, runEngine } from "@/lib/decision/engine"
import { buildReport } from "@/lib/decision/report"
import { createSeed } from "@/lib/decision/seed"
import type {
  Applicant,
  Cohort,
  CohortDraft,
  CohortPending,
  Condition,
  CreditPolicy,
  Database,
  EligibilityRule,
  EngineConfig,
  ParameterKey,
  PendingConfig,
  PolicyDraft,
  PolicyPending,
  Role,
} from "@/lib/decision/types"

const memoryKey = "__sortittDecisionDb"

const roles = new Set<Role>(["applicant", "viewer", "maker", "checker", "admin"])

const permissions: Record<Role, string[]> = {
  applicant: ["assess", "simulate", "sama"],
  viewer: ["read", "report", "application", "simulate"],
  maker: ["read", "report", "application", "simulate", "assess", "draft", "submit", "clone"],
  checker: ["read", "report", "application", "simulate", "assess", "approve", "reject", "lifecycle"],
  admin: [
    "read",
    "report",
    "application",
    "simulate",
    "assess",
    "sama",
    "draft",
    "submit",
    "clone",
    "approve",
    "reject",
    "lifecycle",
    "review",
    "reset",
  ],
}

const parameters = new Set<string>([
  "age",
  "salaryMonthly",
  "nationality",
  "creditHistory12m",
  "currentCredit",
  "industry",
  "employmentType",
  "employmentDurationMonths",
  "bouncedCheque",
  "courtJudgement",
  "insideKsa",
  "utilitiesOutstanding",
  "samaScore",
])

const operators = new Set(["between", "gte", "lte", "eq", "in", "not_in", "any"])
const stages = new Set(["identity", "employment", "obligations", "bureau"])

function db(): Database {
  const holder = globalThis as typeof globalThis & { [memoryKey]?: Database }
  if (!holder[memoryKey]) holder[memoryKey] = createSeed()
  return holder[memoryKey]
}

export function resetDatabase() {
  const holder = globalThis as typeof globalThis & { [memoryKey]?: Database }
  holder[memoryKey] = createSeed()
  return holder[memoryKey]
}

function allow(role: Role, permission: string) {
  return permissions[role].includes(permission)
}

function fail(status: number, error: string) {
  return { status, body: { error } }
}

function ok(body: unknown) {
  return { status: 200, body }
}

function asRecord(value: unknown) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

function text(value: unknown, label: string) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${label} is required.`)
  return value.trim()
}

function dateOrNull(value: unknown) {
  if (value === null || value === undefined || value === "") return null
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Use a YYYY-MM-DD date.")
  }
  return value
}

function dateRequired(value: unknown) {
  const parsed = dateOrNull(value)
  if (!parsed) throw new Error("Effective from is required.")
  return parsed
}

function numberValue(value: unknown, label: string) {
  const parsed = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a number.`)
  return parsed
}

function nid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

function audit(database: Database, role: Role, action: string, entityType: string, entityId: string, summary: string) {
  database.audit.unshift({
    id: nid("aud"),
    at: new Date().toISOString(),
    role,
    action,
    entityType,
    entityId,
    summary,
  })
}

function normalizeCondition(value: unknown, index: number): Condition {
  const row = asRecord(value)
  const parameter = String(row.parameter ?? "")
  if (!parameters.has(parameter)) throw new Error("A condition uses an unknown parameter.")
  const operator = String(row.operator ?? "")
  if (!operators.has(operator)) throw new Error("A condition uses an unknown operator.")
  const min = row.min === undefined || row.min === "" || row.min === null ? undefined : numberValue(row.min, "Minimum")
  const max = row.max === undefined || row.max === "" || row.max === null ? undefined : numberValue(row.max, "Maximum")
  if ((operator === "between" || operator === "gte") && min === undefined) {
    throw new Error("A numeric condition needs its minimum.")
  }
  if ((operator === "between" || operator === "lte") && max === undefined) {
    throw new Error("A numeric condition needs its maximum.")
  }
  const values = Array.isArray(row.values)
    ? row.values.map((item) => String(item).trim()).filter(Boolean)
    : undefined
  if ((operator === "in" || operator === "not_in") && (!values || values.length === 0)) {
    throw new Error("Choose at least one value.")
  }
  return {
    id: typeof row.id === "string" && row.id ? row.id : `c-${index + 1}`,
    parameter: parameter as ParameterKey,
    operator: operator as Condition["operator"],
    effect: row.effect === "exclude" ? "exclude" : "include",
    mandatory: row.mandatory !== false,
    group: Number.isInteger(row.group) ? Number(row.group) : 0,
    min,
    max,
    value:
      typeof row.value === "boolean" || typeof row.value === "number" || typeof row.value === "string"
        ? row.value
        : undefined,
    values,
  }
}

function cohortDraft(payload: unknown, policies: CreditPolicy[]): CohortDraft {
  const row = asRecord(payload)
  const name = text(row.name, "Cohort name")
  const policyId = text(row.policyId, "Credit policy")
  if (!policies.some((policy) => policy.id === policyId)) throw new Error("Choose a credit policy that exists.")
  const conditions = Array.isArray(row.conditions) ? row.conditions.map(normalizeCondition) : []
  if (conditions.length === 0) throw new Error("Add at least one condition.")
  const priority = numberValue(row.priority, "Priority")
  if (!Number.isInteger(priority) || priority < 1 || priority > 99) {
    throw new Error("Priority must be a whole number from 1 to 99.")
  }
  return {
    name,
    description: typeof row.description === "string" ? row.description.trim() : "",
    priority,
    overlap: row.overlap === "refer" ? "refer" : "allow",
    conditions,
    policyId,
    effectiveFrom: dateRequired(row.effectiveFrom),
    effectiveTo: dateOrNull(row.effectiveTo),
  }
}

function policyDraft(payload: unknown): PolicyDraft {
  const row = asRecord(payload)
  const maxLoan = numberValue(row.maxLoan, "Maximum loan")
  const minLoan = numberValue(row.minLoan, "Minimum loan")
  const profitRate = numberValue(row.profitRate, "Profit rate")
  const minTenure = numberValue(row.minTenure, "Minimum tenure")
  const maxTenure = numberValue(row.maxTenure, "Maximum tenure")
  const maxDbr = numberValue(row.maxDbr, "Debt burden ratio")
  const maxMonthlyInstalment = numberValue(row.maxMonthlyInstalment, "Maximum instalment")
  if (minLoan < 0 || maxLoan < minLoan) throw new Error("Maximum loan must be at least the minimum loan.")
  if (profitRate < 0 || profitRate > 1) throw new Error("Profit rate must be between 0 and 100%.")
  if (!Number.isInteger(minTenure) || !Number.isInteger(maxTenure) || minTenure < 1 || maxTenure < minTenure) {
    throw new Error("Tenure must be whole months, and the maximum must be at least the minimum.")
  }
  if (maxDbr <= 0 || maxDbr > 1) throw new Error("Debt burden ratio must be between 0 and 100%.")
  if (maxMonthlyInstalment <= 0) throw new Error("Maximum instalment must be greater than zero.")
  const documents = Array.isArray(row.requiredDocuments)
    ? row.requiredDocuments.map((item) => String(item).trim()).filter(Boolean)
    : []
  return {
    name: text(row.name, "Policy name"),
    maxLoan,
    minLoan,
    profitRate,
    minTenure,
    maxTenure,
    maxDbr,
    maxMonthlyInstalment,
    requiredDocuments: documents,
    effectiveFrom: dateRequired(row.effectiveFrom),
    effectiveTo: dateOrNull(row.effectiveTo),
  }
}

function normalizeRule(value: unknown, index: number): EligibilityRule {
  const row = asRecord(value)
  const condition = normalizeCondition(value, index)
  const stage = String(row.stage ?? "")
  if (!stages.has(stage)) throw new Error("An eligibility rule needs a stage.")
  return {
    ...condition,
    id: typeof row.id === "string" && row.id ? row.id : `rule-${index + 1}`,
    name: text(row.name, "Rule name"),
    stage: stage as EligibilityRule["stage"],
    onFail: row.onFail === "refer" ? "refer" : "decline",
    stopProcessing: row.stopProcessing !== false,
  }
}

function configDraft(payload: unknown): EngineConfig {
  const row = asRecord(payload)
  const rules = Array.isArray(row.rules) ? row.rules.map(normalizeRule) : []
  const borderlineRatio = numberValue(row.borderlineRatio ?? 0.9, "Borderline ratio")
  if (borderlineRatio < 0 || borderlineRatio > 1) throw new Error("Borderline ratio must be between 0 and 100%.")
  return {
    salaryBasis: row.salaryBasis === "annual" ? "annual" : "monthly",
    borderlineRatio,
    rules,
  }
}

function applyCohort(cohort: Cohort, draft: CohortDraft) {
  cohort.name = draft.name
  cohort.description = draft.description
  cohort.priority = draft.priority
  cohort.overlap = draft.overlap
  cohort.conditions = draft.conditions
  cohort.policyId = draft.policyId
  cohort.effectiveFrom = draft.effectiveFrom
  cohort.effectiveTo = draft.effectiveTo
}

function applyPolicy(policy: CreditPolicy, draft: PolicyDraft) {
  policy.name = draft.name
  policy.maxLoan = draft.maxLoan
  policy.minLoan = draft.minLoan
  policy.profitRate = draft.profitRate
  policy.minTenure = draft.minTenure
  policy.maxTenure = draft.maxTenure
  policy.maxDbr = draft.maxDbr
  policy.maxMonthlyInstalment = draft.maxMonthlyInstalment
  policy.requiredDocuments = draft.requiredDocuments
  policy.effectiveFrom = draft.effectiveFrom
  policy.effectiveTo = draft.effectiveTo
}

function snapshotCohort(cohort: Cohort) {
  const draft: CohortDraft = {
    name: cohort.name,
    description: cohort.description,
    priority: cohort.priority,
    overlap: cohort.overlap,
    conditions: structuredClone(cohort.conditions),
    policyId: cohort.policyId,
    effectiveFrom: cohort.effectiveFrom,
    effectiveTo: cohort.effectiveTo,
  }
  cohort.versions.push({ ...draft, version: cohort.version, savedAt: new Date().toISOString() })
}

function snapshotPolicy(policy: CreditPolicy) {
  const draft = policyDraft(policy)
  policy.versions.push({ ...draft, version: policy.version, savedAt: new Date().toISOString() })
}

function validateApplicant(value: unknown): Applicant {
  const row = asRecord(value)
  const applicant: Applicant = {}
  const ranges: Record<string, [number, number]> = {
    age: [1, 100],
    salaryMonthly: [0, 10000000],
    employmentDurationMonths: [0, 720],
    utilitiesOutstanding: [0, 10000000],
    existingMonthlyObligations: [0, 10000000],
    samaScore: [0, 1000],
  }
  for (const question of questions) {
    if (!present(row[question.key])) continue
    const raw = row[question.key]
    if (question.kind === "number") {
      if (typeof raw !== "number" || !Number.isFinite(raw)) {
        throw new Error(`${question.short} needs a number.`)
      }
      const [min, max] = ranges[question.key] ?? [question.min, question.max]
      if (raw < min || raw > max) throw new Error(`${question.short} is outside the accepted range.`)
      if (question.integer && !Number.isInteger(raw)) throw new Error(`${question.short} must be a whole number.`)
      Object.assign(applicant, { [question.key]: raw })
      continue
    }
    if (question.kind === "boolean") {
      if (typeof raw !== "boolean") throw new Error(`${question.short} needs a yes or no.`)
      Object.assign(applicant, { [question.key]: raw })
      continue
    }
    if (typeof raw !== "string" || !raw.trim()) throw new Error(`${question.short} is missing.`)
    Object.assign(applicant, { [question.key]: raw.trim() })
  }
  for (const key of ["electricBillName", "bankStatementName"] as const) {
    const raw = row[key]
    if (typeof raw === "string" && raw.trim()) applicant[key] = raw.trim()
  }
  return applicant
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)]
}

function randomSamaRecord() {
  return {
    bouncedCheque: pick(["none", "settled", "unpaid"] as const),
    courtJudgement: pick(["none", "settled", "unsettled"] as const),
    creditHistory12m: pick(["none", "dpd30", "dpd60", "dpd90"] as const),
    currentCredit: pick(["clean", "acceptable", "restricted"] as const),
    existingMonthlyObligations: Math.floor(Math.random() * 4001),
    samaScore: 400 + Math.floor(Math.random() * 451),
  }
}

function assess(database: Database, applicant: Applicant, phase: "gate" | "final", save: boolean, actor: Role, options?: {
  includeDrafts?: boolean
  usePending?: boolean
}) {
  const pending = options?.usePending ? database.pendingConfig : null
  const config = pending
    ? {
        salaryBasis: pending.salaryBasis,
        borderlineRatio: pending.borderlineRatio,
        rules: pending.rules,
      }
    : database.config
  const result = runEngine({
    applicant,
    cohorts: database.cohorts,
    policies: database.policies,
    config,
    phase,
    today: today(),
    includeDrafts: options?.includeDrafts,
    usePending: options?.usePending,
  })
  if (result.kind === "continue") return { continue: true as const }
  if (!save) return { continue: false as const, decision: result.decision }
  const cohort = database.cohorts.find((item) => item.id === result.decision.cohortId)
  const policy = database.policies.find((item) => item.id === result.decision.policyId)
  database.seq += 1
  const id = `APP-${database.seq}`
  database.applications.unshift({
    id,
    createdAt: new Date().toISOString(),
    applicant: structuredClone(applicant),
    decision: result.decision,
    reviewStatus: applicant.samaScore === undefined ? "declined" : "in_review",
    reviewedAt: null,
    cohortSnapshot: cohort
      ? {
          name: cohort.name,
          description: cohort.description,
          priority: cohort.priority,
          overlap: cohort.overlap,
          conditions: structuredClone(cohort.conditions),
          policyId: cohort.policyId,
          effectiveFrom: cohort.effectiveFrom,
          effectiveTo: cohort.effectiveTo,
        }
      : null,
    policySnapshot: policy ? policyDraft(policy) : null,
  })
  audit(
    database,
    actor,
    "assess",
    "application",
    id,
    `${id} ${result.decision.outcome}. ${result.decision.summary}`,
  )
  return { continue: false as const, applicationId: id, decision: result.decision }
}

function findCohort(database: Database, id: unknown) {
  const cohort = database.cohorts.find((item) => item.id === id)
  if (!cohort) throw new Error("Cohort not found.")
  return cohort
}

function findPolicy(database: Database, id: unknown) {
  const policy = database.policies.find((item) => item.id === id)
  if (!policy) throw new Error("Policy not found.")
  return policy
}

export function handleAction(action: string, payload: unknown, roleValue: string) {
  if (!roles.has(roleValue as Role)) return fail(403, "Unknown role.")
  const role = roleValue as Role
  const database = db()
  try {
    switch (action) {
      case "read": {
        if (!allow(role, "read")) return fail(403, "This role cannot view configuration.")
        return ok({
          cohorts: database.cohorts,
          policies: database.policies,
          config: database.config,
          pendingConfig: database.pendingConfig,
          audit: database.audit.slice(0, 80),
        })
      }
      case "report": {
        if (!allow(role, "report")) return fail(403, "This role cannot view reports.")
        return ok(buildReport(database.applications, database.cohorts, database.policies))
      }
      case "application": {
        if (!allow(role, "application")) return fail(403, "This role cannot open applications.")
        const id = text(asRecord(payload).id, "Application")
        const found = database.applications.find((item) => item.id === id)
        if (!found) return fail(404, "Application not found.")
        return ok(found)
      }
      case "applications": {
        if (!allow(role, "review")) return fail(403, "This role cannot review applications.")
        return ok(database.applications)
      }
      case "reviewApplication": {
        if (!allow(role, "review")) return fail(403, "This role cannot review applications.")
        const row = asRecord(payload)
        const id = text(row.id, "Application")
        const outcome = row.outcome === "rejected" || row.outcome === "referred" ? row.outcome : null
        if (!outcome) return fail(400, "Review must reject or refer the application.")
        const found = database.applications.find((item) => item.id === id)
        if (!found) return fail(404, "Application not found.")
        if (found.reviewStatus !== "in_review") return fail(409, "This application is no longer waiting for review.")
        found.reviewStatus = outcome
        found.reviewedAt = new Date().toISOString()
        audit(database, role, "review", "application", id, `${id} ${outcome}.`)
        return ok(found)
      }
      case "sama": {
        if (!allow(role, "sama")) return fail(403, "This role cannot fetch a SAMA record.")
        return ok(randomSamaRecord())
      }
      case "assess": {
        if (!allow(role, "assess")) return fail(403, "This role cannot assess applications.")
        const row = asRecord(payload)
        const phase = row.phase === "final" ? "final" : row.phase === "gate" ? "gate" : null
        if (!phase) return fail(400, "Phase must be gate or final.")
        const applicant = validateApplicant(row.applicant)
        return ok(assess(database, applicant, phase, true, role))
      }
      case "simulate": {
        if (!allow(role, "simulate")) return fail(403, "This role cannot run a simulation.")
        const row = asRecord(payload)
        const applicant = validateApplicant(row.applicant)
        const result = assess(database, applicant, "final", false, role, {
          includeDrafts: row.includeDrafts === true,
          usePending: row.usePending === true,
        })
        return ok(result)
      }
      case "createCohort": {
        if (!allow(role, "draft")) return fail(403, "This role cannot create cohorts.")
        const draft = cohortDraft(payload, database.policies)
        const cohort: Cohort = {
          ...draft,
          id: nid("coh"),
          status: "draft",
          version: 0,
          versions: [],
          pending: null,
        }
        database.cohorts.push(cohort)
        audit(database, role, "create", "cohort", cohort.id, `Created draft ${cohort.name}.`)
        return ok({ id: cohort.id })
      }
      case "updateCohort": {
        if (!allow(role, "draft")) return fail(403, "This role cannot edit cohorts.")
        const row = asRecord(payload)
        const cohort = findCohort(database, row.id)
        if (cohort.status === "archived") return fail(400, "Archived cohorts cannot be edited. Clone one instead.")
        const draft = cohortDraft(payload, database.policies)
        if (cohort.status === "draft" || cohort.status === "pending_approval") {
          applyCohort(cohort, draft)
          audit(database, role, "update", "cohort", cohort.id, `Updated draft ${cohort.name}.`)
          return ok({ id: cohort.id })
        }
        const pending: CohortPending = {
          ...draft,
          submittedAt: new Date().toISOString(),
          submittedBy: role,
        }
        cohort.pending = pending
        audit(database, role, "submit-change", "cohort", cohort.id, `Submitted a change to ${cohort.name} for approval.`)
        return ok({ id: cohort.id, pending: true })
      }
      case "submitCohort": {
        if (!allow(role, "submit")) return fail(403, "This role cannot submit cohorts.")
        const cohort = findCohort(database, asRecord(payload).id)
        if (cohort.status !== "draft") return fail(400, "Only a draft cohort can be submitted.")
        cohort.status = "pending_approval"
        audit(database, role, "submit", "cohort", cohort.id, `Submitted ${cohort.name} for approval.`)
        return ok({ id: cohort.id })
      }
      case "approveCohort": {
        if (!allow(role, "approve")) return fail(403, "This role cannot approve cohorts.")
        const cohort = findCohort(database, asRecord(payload).id)
        if (cohort.status === "pending_approval") {
          cohort.version += 1
          cohort.status = "active"
          snapshotCohort(cohort)
          cohort.pending = null
          audit(database, role, "approve", "cohort", cohort.id, `Approved ${cohort.name} as version ${cohort.version}.`)
          return ok({ id: cohort.id })
        }
        if ((cohort.status === "active" || cohort.status === "inactive") && cohort.pending) {
          applyCohort(cohort, cohort.pending)
          cohort.version += 1
          snapshotCohort(cohort)
          cohort.pending = null
          audit(database, role, "approve", "cohort", cohort.id, `Approved changes to ${cohort.name} as version ${cohort.version}.`)
          return ok({ id: cohort.id })
        }
        return fail(400, "There is nothing waiting for approval on this cohort.")
      }
      case "rejectCohort": {
        if (!allow(role, "reject")) return fail(403, "This role cannot reject cohorts.")
        const cohort = findCohort(database, asRecord(payload).id)
        if (cohort.status === "pending_approval") cohort.status = "draft"
        cohort.pending = null
        audit(database, role, "reject", "cohort", cohort.id, `Rejected the pending change for ${cohort.name}.`)
        return ok({ id: cohort.id })
      }
      case "setCohortStatus": {
        if (!allow(role, "lifecycle")) return fail(403, "This role cannot change cohort status.")
        const row = asRecord(payload)
        const cohort = findCohort(database, row.id)
        const status = String(row.status ?? "")
        if (status === "inactive" && cohort.status === "active") cohort.status = "inactive"
        else if (status === "active" && cohort.status === "inactive") cohort.status = "active"
        else if (status === "archived" && cohort.status !== "archived") {
          cohort.status = "archived"
          cohort.pending = null
        } else return fail(400, "That status change is not available.")
        audit(database, role, "status", "cohort", cohort.id, `Set ${cohort.name} to ${cohort.status}.`)
        return ok({ id: cohort.id })
      }
      case "cloneCohort": {
        if (!allow(role, "clone")) return fail(403, "This role cannot clone cohorts.")
        const source = findCohort(database, asRecord(payload).id)
        const copy: Cohort = {
          ...structuredClone(source),
          id: nid("coh"),
          name: `Copy of ${source.name}`,
          status: "draft",
          version: 0,
          versions: [],
          pending: null,
        }
        database.cohorts.push(copy)
        audit(database, role, "clone", "cohort", copy.id, `Cloned ${source.name} into ${copy.name}.`)
        return ok({ id: copy.id })
      }
      case "createPolicy": {
        if (!allow(role, "draft")) return fail(403, "This role cannot create policies.")
        const draft = policyDraft(payload)
        const policy: CreditPolicy = {
          ...draft,
          id: nid("pol"),
          status: "draft",
          version: 0,
          versions: [],
          pending: null,
        }
        database.policies.push(policy)
        audit(database, role, "create", "policy", policy.id, `Created draft policy ${policy.name}.`)
        return ok({ id: policy.id })
      }
      case "updatePolicy": {
        if (!allow(role, "draft")) return fail(403, "This role cannot edit policies.")
        const row = asRecord(payload)
        const policy = findPolicy(database, row.id)
        const draft = policyDraft(payload)
        if (policy.status === "draft" || policy.status === "pending_approval") {
          applyPolicy(policy, draft)
          audit(database, role, "update", "policy", policy.id, `Updated draft policy ${policy.name}.`)
          return ok({ id: policy.id })
        }
        if (policy.status === "inactive" || policy.status === "active") {
          const pending: PolicyPending = {
            ...draft,
            submittedAt: new Date().toISOString(),
            submittedBy: role,
          }
          policy.pending = pending
          audit(database, role, "submit-change", "policy", policy.id, `Submitted a change to ${policy.name} for approval.`)
          return ok({ id: policy.id, pending: true })
        }
        return fail(400, "This policy cannot be edited.")
      }
      case "submitPolicy": {
        if (!allow(role, "submit")) return fail(403, "This role cannot submit policies.")
        const policy = findPolicy(database, asRecord(payload).id)
        if (policy.status !== "draft") return fail(400, "Only a draft policy can be submitted.")
        policy.status = "pending_approval"
        audit(database, role, "submit", "policy", policy.id, `Submitted ${policy.name} for approval.`)
        return ok({ id: policy.id })
      }
      case "approvePolicy": {
        if (!allow(role, "approve")) return fail(403, "This role cannot approve policies.")
        const policy = findPolicy(database, asRecord(payload).id)
        if (policy.status === "pending_approval") {
          policy.version += 1
          policy.status = "active"
          snapshotPolicy(policy)
          policy.pending = null
          audit(database, role, "approve", "policy", policy.id, `Approved ${policy.name} as version ${policy.version}.`)
          return ok({ id: policy.id })
        }
        if ((policy.status === "active" || policy.status === "inactive") && policy.pending) {
          applyPolicy(policy, policy.pending)
          policy.version += 1
          snapshotPolicy(policy)
          policy.pending = null
          audit(database, role, "approve", "policy", policy.id, `Approved changes to ${policy.name} as version ${policy.version}.`)
          return ok({ id: policy.id })
        }
        return fail(400, "There is nothing waiting for approval on this policy.")
      }
      case "rejectPolicy": {
        if (!allow(role, "reject")) return fail(403, "This role cannot reject policies.")
        const policy = findPolicy(database, asRecord(payload).id)
        if (policy.status === "pending_approval") policy.status = "draft"
        policy.pending = null
        audit(database, role, "reject", "policy", policy.id, `Rejected the pending change for ${policy.name}.`)
        return ok({ id: policy.id })
      }
      case "setPolicyStatus": {
        if (!allow(role, "lifecycle")) return fail(403, "This role cannot change policy status.")
        const row = asRecord(payload)
        const policy = findPolicy(database, row.id)
        const status = String(row.status ?? "")
        if (status === "inactive" && policy.status === "active") policy.status = "inactive"
        else if (status === "active" && policy.status === "inactive") policy.status = "active"
        else return fail(400, "That status change is not available.")
        audit(database, role, "status", "policy", policy.id, `Set ${policy.name} to ${policy.status}.`)
        return ok({ id: policy.id })
      }
      case "clonePolicy": {
        if (!allow(role, "clone")) return fail(403, "This role cannot clone policies.")
        const source = findPolicy(database, asRecord(payload).id)
        const copy: CreditPolicy = {
          ...structuredClone(source),
          id: nid("pol"),
          name: `Copy of ${source.name}`,
          status: "draft",
          version: 0,
          versions: [],
          pending: null,
        }
        database.policies.push(copy)
        audit(database, role, "clone", "policy", copy.id, `Cloned ${source.name} into ${copy.name}.`)
        return ok({ id: copy.id })
      }
      case "submitConfig": {
        if (!allow(role, "submit")) return fail(403, "This role cannot submit eligibility rules.")
        const draft = configDraft(payload)
        const pending: PendingConfig = {
          ...draft,
          submittedAt: new Date().toISOString(),
          submittedBy: role,
        }
        database.pendingConfig = pending
        audit(database, role, "submit", "config", "eligibility", "Submitted eligibility rules for approval.")
        return ok({ pending: true })
      }
      case "approveConfig": {
        if (!allow(role, "approve")) return fail(403, "This role cannot approve eligibility rules.")
        if (!database.pendingConfig) return fail(400, "There are no eligibility changes waiting.")
        database.config = {
          salaryBasis: database.pendingConfig.salaryBasis,
          borderlineRatio: database.pendingConfig.borderlineRatio,
          rules: database.pendingConfig.rules,
        }
        database.pendingConfig = null
        audit(database, role, "approve", "config", "eligibility", "Approved eligibility rule changes.")
        return ok({ approved: true })
      }
      case "rejectConfig": {
        if (!allow(role, "reject")) return fail(403, "This role cannot reject eligibility rules.")
        database.pendingConfig = null
        audit(database, role, "reject", "config", "eligibility", "Rejected eligibility rule changes.")
        return ok({ rejected: true })
      }
      case "reset": {
        if (!allow(role, "reset")) return fail(403, "This role cannot reset the demo data.")
        resetDatabase()
        audit(db(), role, "reset", "database", "memory", "Restored the in-memory demo data.")
        return ok({ reset: true })
      }
      default:
        return fail(404, "Unknown action.")
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not complete that action."
    return fail(400, message)
  }
}
