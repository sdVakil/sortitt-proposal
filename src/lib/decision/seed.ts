import type {
  Cohort,
  CohortDraft,
  Condition,
  CreditPolicy,
  Database,
  EligibilityRule,
  PolicyDraft,
} from "@/lib/decision/types"

function condition(
  partial: Pick<Condition, "parameter" | "operator"> &
    Partial<Condition> & { id: string },
): Condition {
  return {
    mandatory: true,
    group: 0,
    effect: "include",
    ...partial,
  }
}

function policy(
  id: string,
  draft: PolicyDraft,
): CreditPolicy {
  return {
    id,
    status: "active",
    version: 1,
    pending: null,
    ...draft,
    versions: [{ ...draft, version: 1, savedAt: "2026-01-01T00:00:00.000Z" }],
  }
}

function cohort(id: string, draft: CohortDraft): Cohort {
  return {
    id,
    status: "active",
    version: 1,
    pending: null,
    ...draft,
    versions: [
      {
        ...draft,
        conditions: draft.conditions.map((item) => ({ ...item })),
        version: 1,
        savedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
  }
}

const lowPolicy: PolicyDraft = {
  name: "Low risk policy",
  maxLoan: 150000,
  minLoan: 10000,
  profitRate: 0.045,
  minTenure: 12,
  maxTenure: 60,
  maxDbr: 0.33,
  maxMonthlyInstalment: 5000,
  requiredDocuments: ["National ID", "Salary certificate", "Bank statements"],
  effectiveFrom: "2020-01-01",
  effectiveTo: null,
}

const mediumPolicy: PolicyDraft = {
  name: "Medium risk policy",
  maxLoan: 80000,
  minLoan: 5000,
  profitRate: 0.075,
  minTenure: 12,
  maxTenure: 48,
  maxDbr: 0.45,
  maxMonthlyInstalment: 3500,
  requiredDocuments: ["National ID", "Commercial registration", "Bank statements"],
  effectiveFrom: "2020-01-01",
  effectiveTo: null,
}

const highPolicy: PolicyDraft = {
  name: "High risk policy",
  maxLoan: 30000,
  minLoan: 3000,
  profitRate: 0.12,
  minTenure: 6,
  maxTenure: 36,
  maxDbr: 0.55,
  maxMonthlyInstalment: 1500,
  requiredDocuments: ["National ID", "Bank statements"],
  effectiveFrom: "2020-01-01",
  effectiveTo: null,
}

const pensionPolicy: PolicyDraft = {
  name: "Pension policy",
  maxLoan: 60000,
  minLoan: 5000,
  profitRate: 0.06,
  minTenure: 12,
  maxTenure: 48,
  maxDbr: 0.4,
  maxMonthlyInstalment: 2500,
  requiredDocuments: ["National ID", "Pension certificate"],
  effectiveFrom: "2020-01-01",
  effectiveTo: null,
}

const ageRule: EligibilityRule = {
  id: "age-bounds",
  name: "Age range",
  parameter: "age",
  operator: "between",
  effect: "include",
  min: 21,
  max: 70,
  stage: "identity",
  onFail: "decline",
  stopProcessing: true,
}

export function createSeed(): Database {
  return {
    seq: 1000,
    applications: [],
    audit: [],
    pendingConfig: null,
    config: {
      salaryBasis: "monthly",
      borderlineRatio: 0.9,
      rules: [{ ...ageRule }],
    },
    policies: [
      policy("pol-low", lowPolicy),
      policy("pol-medium", mediumPolicy),
      policy("pol-high", highPolicy),
      policy("pol-pension", pensionPolicy),
    ],
    cohorts: [
      cohort("coh-low", {
        name: "Cohort A – Low Risk",
        description: "Employed applicants with a clean record, higher salary, and a stronger credit score.",
        priority: 1,
        overlap: "allow",
        policyId: "pol-low",
        effectiveFrom: "2020-01-01",
        effectiveTo: null,
        conditions: [
          condition({ id: "a-age", parameter: "age", operator: "between", min: 25, max: 55 }),
          condition({ id: "a-salary", parameter: "salaryMonthly", operator: "gte", min: 10000 }),
          condition({ id: "a-nation", parameter: "nationality", operator: "in", values: ["Saudi"] }),
          condition({
            id: "a-credit",
            parameter: "creditHistory12m",
            operator: "in",
            values: ["none", "dpd30"],
          }),
          condition({ id: "a-current", parameter: "currentCredit", operator: "eq", value: "clean" }),
          condition({
            id: "a-industry",
            parameter: "industry",
            operator: "in",
            values: ["Government", "Banking", "Oil & Gas"],
          }),
          condition({
            id: "a-industry-out",
            parameter: "industry",
            operator: "in",
            effect: "exclude",
            values: ["Construction"],
          }),
          condition({ id: "a-work", parameter: "employmentType", operator: "eq", value: "employed" }),
          condition({ id: "a-duration", parameter: "employmentDurationMonths", operator: "gte", min: 36 }),
          condition({ id: "a-cheque", parameter: "bouncedCheque", operator: "in", values: ["none"] }),
          condition({ id: "a-court", parameter: "courtJudgement", operator: "in", values: ["none"] }),
          condition({ id: "a-ksa", parameter: "insideKsa", operator: "eq", value: true }),
          condition({ id: "a-bills", parameter: "utilitiesOutstanding", operator: "between", min: 0, max: 500 }),
          condition({ id: "a-score", parameter: "samaScore", operator: "gte", min: 750 }),
        ],
      }),
      cohort("coh-medium", {
        name: "Cohort B – Medium Risk",
        description: "Self-employed applicants. Other is listed and then excluded, so it cannot match.",
        priority: 2,
        overlap: "allow",
        policyId: "pol-medium",
        effectiveFrom: "2020-01-01",
        effectiveTo: null,
        conditions: [
          condition({ id: "b-age", parameter: "age", operator: "between", min: 21, max: 60 }),
          condition({ id: "b-salary", parameter: "salaryMonthly", operator: "between", min: 5000, max: 9999 }),
          condition({
            id: "b-nation",
            parameter: "nationality",
            operator: "in",
            values: ["Saudi", "Pakistani", "Indian", "Egyptian", "Other"],
          }),
          condition({
            id: "b-nation-out",
            parameter: "nationality",
            operator: "in",
            effect: "exclude",
            values: ["Other"],
          }),
          condition({
            id: "b-credit",
            parameter: "creditHistory12m",
            operator: "in",
            values: ["none", "dpd30"],
          }),
          condition({
            id: "b-current",
            parameter: "currentCredit",
            operator: "in",
            values: ["clean", "acceptable"],
          }),
          condition({
            id: "b-industry",
            parameter: "industry",
            operator: "in",
            values: ["Healthcare", "Education", "Retail"],
          }),
          condition({ id: "b-work", parameter: "employmentType", operator: "eq", value: "self_employed" }),
          condition({ id: "b-duration", parameter: "employmentDurationMonths", operator: "gte", min: 12 }),
          condition({ id: "b-cheque", parameter: "bouncedCheque", operator: "in", values: ["none", "settled"] }),
          condition({ id: "b-court", parameter: "courtJudgement", operator: "in", values: ["none", "settled"] }),
          condition({ id: "b-ksa", parameter: "insideKsa", operator: "eq", value: true }),
          condition({ id: "b-bills", parameter: "utilitiesOutstanding", operator: "between", min: 0, max: 1000 }),
          condition({ id: "b-score", parameter: "samaScore", operator: "gte", min: 600 }),
        ],
      }),
      cohort("coh-high", {
        name: "Cohort C – High Risk",
        description: "Smaller business incomes, including applicants currently outside Saudi Arabia.",
        priority: 3,
        overlap: "allow",
        policyId: "pol-high",
        effectiveFrom: "2020-01-01",
        effectiveTo: null,
        conditions: [
          condition({ id: "c-age", parameter: "age", operator: "between", min: 21, max: 65 }),
          condition({ id: "c-salary", parameter: "salaryMonthly", operator: "between", min: 3000, max: 4999 }),
          condition({
            id: "c-nation",
            parameter: "nationality",
            operator: "in",
            values: ["Saudi", "Pakistani", "Indian", "Egyptian", "Filipino", "Bangladeshi", "Yemeni", "Jordanian"],
          }),
          condition({
            id: "c-credit",
            parameter: "creditHistory12m",
            operator: "in",
            values: ["none", "dpd30", "dpd60"],
          }),
          condition({
            id: "c-current",
            parameter: "currentCredit",
            operator: "in",
            values: ["clean", "acceptable", "restricted"],
          }),
          condition({
            id: "c-industry",
            parameter: "industry",
            operator: "in",
            values: ["Construction", "Hospitality", "Retail", "Other"],
          }),
          condition({ id: "c-work", parameter: "employmentType", operator: "eq", value: "self_employed" }),
          condition({ id: "c-duration", parameter: "employmentDurationMonths", operator: "gte", min: 6 }),
          condition({ id: "c-cheque", parameter: "bouncedCheque", operator: "any" }),
          condition({ id: "c-court", parameter: "courtJudgement", operator: "any" }),
          condition({ id: "c-ksa", parameter: "insideKsa", operator: "eq", value: false }),
          condition({ id: "c-bills", parameter: "utilitiesOutstanding", operator: "between", min: 0, max: 2000 }),
          condition({ id: "c-score", parameter: "samaScore", operator: "gte", min: 400 }),
        ],
      }),
      cohort("coh-pension", {
        name: "Cohort D – Pensioner",
        description: "Pension income with its own duration, score, and policy.",
        priority: 4,
        overlap: "allow",
        policyId: "pol-pension",
        effectiveFrom: "2020-01-01",
        effectiveTo: null,
        conditions: [
          condition({ id: "d-age", parameter: "age", operator: "between", min: 45, max: 70 }),
          condition({ id: "d-salary", parameter: "salaryMonthly", operator: "gte", min: 4000 }),
          condition({ id: "d-nation", parameter: "nationality", operator: "any" }),
          condition({
            id: "d-credit",
            parameter: "creditHistory12m",
            operator: "in",
            values: ["none", "dpd30"],
          }),
          condition({
            id: "d-current",
            parameter: "currentCredit",
            operator: "in",
            values: ["clean", "acceptable"],
          }),
          condition({ id: "d-industry", parameter: "industry", operator: "in", values: ["Pension"] }),
          condition({ id: "d-work", parameter: "employmentType", operator: "eq", value: "pensioner" }),
          condition({ id: "d-duration", parameter: "employmentDurationMonths", operator: "gte", min: 12 }),
          condition({ id: "d-cheque", parameter: "bouncedCheque", operator: "in", values: ["none", "settled"] }),
          condition({ id: "d-court", parameter: "courtJudgement", operator: "in", values: ["none", "settled"] }),
          condition({ id: "d-ksa", parameter: "insideKsa", operator: "eq", value: true }),
          condition({ id: "d-bills", parameter: "utilitiesOutstanding", operator: "between", min: 0, max: 1000 }),
          condition({ id: "d-score", parameter: "samaScore", operator: "gte", min: 650 }),
        ],
      }),
    ],
  }
}
