export type Role = "applicant" | "viewer" | "maker" | "checker" | "admin"

export type Outcome = "approve" | "refer" | "decline"

export type ReviewStatus = "in_review" | "rejected" | "referred" | "declined"

export type StageId = "identity" | "employment" | "obligations" | "bureau"

export type CohortStatus =
  | "draft"
  | "pending_approval"
  | "active"
  | "inactive"
  | "archived"

export type PolicyStatus = "draft" | "pending_approval" | "active" | "inactive"

export type CreditHistory12m = "none" | "dpd30" | "dpd60" | "dpd90"

export type CurrentCredit = "clean" | "acceptable" | "restricted"

export type EmploymentType = "employed" | "self_employed" | "pensioner"

export type BounceStatus = "none" | "unpaid" | "settled"

export type JudgementStatus = "none" | "unsettled" | "settled"

export type SalaryBasis = "monthly" | "annual"

export type Operator = "between" | "gte" | "lte" | "eq" | "in" | "not_in" | "any"

export type Applicant = {
  age?: number
  salaryMonthly?: number
  nationality?: string
  creditHistory12m?: CreditHistory12m
  currentCredit?: CurrentCredit
  industry?: string
  employmentType?: EmploymentType
  employmentDurationMonths?: number
  bouncedCheque?: BounceStatus
  courtJudgement?: JudgementStatus
  insideKsa?: boolean
  utilitiesOutstanding?: number
  electricBillName?: string
  bankStatementName?: string
  samaScore?: number
  existingMonthlyObligations?: number
}

export type ParameterKey = Exclude<
  keyof Applicant,
  "existingMonthlyObligations" | "electricBillName" | "bankStatementName"
>

export type RuleCore = {
  parameter: ParameterKey
  operator: Operator
  effect: "include" | "exclude"
  min?: number
  max?: number
  value?: string | number | boolean
  values?: string[]
}

export type Condition = RuleCore & {
  id: string
  mandatory: boolean
  group: number
}

export type EligibilityRule = RuleCore & {
  id: string
  name: string
  stage: StageId
  onFail: "decline" | "refer"
  stopProcessing: boolean
}

export type CohortDraft = {
  name: string
  description: string
  priority: number
  overlap: "allow" | "refer"
  conditions: Condition[]
  policyId: string
  effectiveFrom: string
  effectiveTo: string | null
}

export type CohortVersion = CohortDraft & {
  version: number
  savedAt: string
}

export type CohortPending = CohortDraft & {
  submittedAt: string
  submittedBy: Role
}

export type Cohort = CohortDraft & {
  id: string
  status: CohortStatus
  version: number
  versions: CohortVersion[]
  pending: CohortPending | null
}

export type PolicyDraft = {
  name: string
  maxLoan: number
  minLoan: number
  profitRate: number
  minTenure: number
  maxTenure: number
  maxDbr: number
  maxMonthlyInstalment: number
  requiredDocuments: string[]
  effectiveFrom: string
  effectiveTo: string | null
}

export type PolicyVersion = PolicyDraft & {
  version: number
  savedAt: string
}

export type PolicyPending = PolicyDraft & {
  submittedAt: string
  submittedBy: Role
}

export type CreditPolicy = PolicyDraft & {
  id: string
  status: PolicyStatus
  version: number
  versions: PolicyVersion[]
  pending: PolicyPending | null
}

export type EngineConfig = {
  salaryBasis: SalaryBasis
  borderlineRatio: number
  rules: EligibilityRule[]
}

export type PendingConfig = EngineConfig & {
  submittedAt: string
  submittedBy: Role
}

export type Reason = {
  layer: "eligibility" | "cohort" | "policy" | "decision"
  rule: string
  result: "pass" | "fail" | "refer" | "skip"
  detail: string
}

export type ApiCall = {
  id: StageId
  label: string
  cost: number
  status: "called" | "skipped" | "waiting"
  reason: string
}

export type Financing = {
  maxLoanAmount: number
  profitRate: number
  minTenure: number
  tenureMonths: number
  monthlyInstalment: number
  dbr: number
  bindingConstraint: string
  requiredDocuments: string[]
}

export type Decision = {
  outcome: Outcome
  summary: string
  cohortId: string | null
  cohortName: string | null
  cohortVersion: number | null
  policyId: string | null
  policyName: string | null
  policyVersion: number | null
  matchingCohorts: { id: string; name: string; priority: number }[]
  financing: Financing | null
  reasons: Reason[]
  apiCalls: ApiCall[]
  apiCost: number
  savedApiCost: number
  stoppedAt: StageId | null
}

export type ApplicationRecord = {
  id: string
  createdAt: string
  applicant: Applicant
  decision: Decision
  reviewStatus: ReviewStatus
  reviewedAt: string | null
  cohortSnapshot: CohortDraft | null
  policySnapshot: PolicyDraft | null
}

export type AuditEntry = {
  id: string
  at: string
  role: Role
  action: string
  entityType: string
  entityId: string
  summary: string
}

export type Database = {
  cohorts: Cohort[]
  policies: CreditPolicy[]
  config: EngineConfig
  pendingConfig: PendingConfig | null
  applications: ApplicationRecord[]
  audit: AuditEntry[]
  seq: number
}

export type ReportRow = {
  id: string
  createdAt: string
  outcome: Outcome
  cohortName: string
  amount: number | null
  profitRate: number | null
  nationality: string
  employmentType: string
  age: number | null
  salary: number | null
  summary: string
}

export type CohortReport = {
  id: string
  name: string
  applications: number
  approved: number
  referred: number
  declined: number
  averageLoan: number
  exposure: number
  profitRate: number | null
}

export type Report = {
  total: number
  approve: number
  refer: number
  decline: number
  byCohort: CohortReport[]
  byNationality: { name: string; count: number }[]
  byEmployment: { name: string; count: number }[]
  declineReasons: { reason: string; count: number }[]
  applications: ReportRow[]
}

export type EngineResult =
  | { kind: "continue" }
  | { kind: "decision"; decision: Decision }

export type AssessResponse =
  | { continue: true }
  | {
      continue: false
      applicationId: string
      decision: Decision
    }
