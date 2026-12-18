import type {
  Applicant,
  ApiCall,
  ParameterKey,
  RuleCore,
  StageId,
} from "@/lib/decision/types"

export const stages: {
  id: StageId
  label: string
  cost: number
  detail: string
}[] = [
  {
    id: "identity",
    label: "Identity check",
    cost: 1,
    detail: "Age, nationality, and whether you are a resident in Saudi Arabia.",
  },
  {
    id: "employment",
    label: "Employment check",
    cost: 2,
    detail: "Work type, industry, duration, and salary.",
  },
  {
    id: "obligations",
    label: "Obligations check",
    cost: 3,
    detail: "Utility bills, bounced cheques, and court judgements.",
  },
  {
    id: "bureau",
    label: "Credit bureau",
    cost: 8,
    detail: "SAMA score, repayment history, and existing debt payments.",
  },
]

export const stageFields: Record<StageId, (keyof Applicant)[]> = {
  identity: ["age", "nationality", "insideKsa"],
  employment: [
    "employmentType",
    "industry",
    "employmentDurationMonths",
    "salaryMonthly",
  ],
  obligations: ["utilitiesOutstanding", "bouncedCheque", "courtJudgement"],
  bureau: [
    "creditHistory12m",
    "currentCredit",
    "samaScore",
    "existingMonthlyObligations",
  ],
}

export const nationalities = [
  "Saudi",
  "Pakistani",
  "Indian",
  "Egyptian",
  "Filipino",
  "Bangladeshi",
  "Yemeni",
  "Jordanian",
  "British",
  "Other",
]

export const industries = [
  "Government",
  "Banking",
  "Oil & Gas",
  "Healthcare",
  "Education",
  "Retail",
  "Construction",
  "Hospitality",
  "Pension",
  "Other",
]

const employmentOptions = [
  { value: "employed", label: "Employed" },
  { value: "self_employed", label: "Business owner / self-employed" },
  { value: "pensioner", label: "Pensioner" },
]

const creditOptions = [
  { value: "none", label: "No delinquency" },
  { value: "dpd30", label: "30 days past due" },
  { value: "dpd60", label: "60 days past due" },
  { value: "dpd90", label: "90 days past due" },
]

const currentOptions = [
  { value: "clean", label: "Clean" },
  { value: "acceptable", label: "Acceptable" },
  { value: "restricted", label: "Restricted" },
]

const bounceOptions = [
  { value: "none", label: "No bounced cheque" },
  { value: "settled", label: "Settled bounced cheque" },
  { value: "unpaid", label: "Unpaid bounced cheque" },
]

const judgementOptions = [
  { value: "none", label: "No judgement" },
  { value: "settled", label: "Settled judgement" },
  { value: "unsettled", label: "Unsettled judgement" },
]

export type ParameterMeta = {
  label: string
  kind: "number" | "choice" | "boolean"
  options?: { value: string; label: string }[]
}

export const parameterMeta: Record<ParameterKey, ParameterMeta> = {
  age: { label: "Age", kind: "number" },
  salaryMonthly: { label: "Salary", kind: "number" },
  nationality: {
    label: "Nationality",
    kind: "choice",
    options: nationalities.map((value) => ({ value, label: value })),
  },
  creditHistory12m: {
    label: "Credit history (12 months)",
    kind: "choice",
    options: creditOptions,
  },
  currentCredit: {
    label: "Current credit",
    kind: "choice",
    options: currentOptions,
  },
  industry: {
    label: "Industry group",
    kind: "choice",
    options: industries.map((value) => ({ value, label: value })),
  },
  employmentType: {
    label: "Employment type",
    kind: "choice",
    options: employmentOptions,
  },
  employmentDurationMonths: {
    label: "Employment or business duration",
    kind: "number",
  },
  bouncedCheque: {
    label: "Bounced cheque",
    kind: "choice",
    options: bounceOptions,
  },
  courtJudgement: {
    label: "Court judgement",
    kind: "choice",
    options: judgementOptions,
  },
  insideKsa: { label: "Inside KSA", kind: "boolean" },
  utilitiesOutstanding: { label: "Outstanding utility bills", kind: "number" },
  samaScore: { label: "SAMA credit score", kind: "number" },
}

export function formatValue(parameter: keyof Applicant, value: unknown) {
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (parameter === "existingMonthlyObligations") {
    return typeof value === "number"
      ? `SAR ${value.toLocaleString("en-US")}`
      : String(value ?? "")
  }
  const meta = parameterMeta[parameter as ParameterKey]
  const option = meta?.options?.find((item) => item.value === String(value))
  if (option) return option.label
  if (typeof value === "number") {
    if (parameter === "salaryMonthly" || parameter === "utilitiesOutstanding") {
      return `SAR ${value.toLocaleString("en-US")}`
    }
    if (parameter === "employmentDurationMonths") {
      const years = value / 12
      const pretty = Number.isInteger(years) ? String(years) : years.toFixed(1)
      return `${pretty} ${years === 1 ? "year" : "years"}`
    }
    return value.toLocaleString("en-US")
  }
  return String(value ?? "")
}

function boundText(parameter: ParameterKey, amount: number | undefined) {
  if (amount === undefined) return "an open bound"
  if (parameter === "employmentDurationMonths") return formatValue(parameter, amount)
  if (parameter === "salaryMonthly" || parameter === "utilitiesOutstanding") {
    return `SAR ${amount.toLocaleString("en-US")}`
  }
  return amount.toLocaleString("en-US")
}

export function describeCondition(rule: RuleCore, salaryBasis: "monthly" | "annual" = "monthly") {
  const label =
    rule.parameter === "salaryMonthly"
      ? salaryBasis === "annual"
        ? "Annual salary"
        : "Monthly salary"
      : parameterMeta[rule.parameter].label
  if (rule.operator === "any") return `${label}: any value`
  if (rule.operator === "between") {
    return `${label}: ${boundText(rule.parameter, rule.min)} to ${boundText(rule.parameter, rule.max)}`
  }
  if (rule.operator === "gte") {
    return `${label}: at least ${boundText(rule.parameter, rule.min)}`
  }
  if (rule.operator === "lte") {
    return `${label}: at most ${boundText(rule.parameter, rule.max)}`
  }
  if (rule.operator === "eq") {
    return `${label}: ${formatValue(rule.parameter, rule.value)}`
  }
  const list = (rule.values ?? [])
    .map((value) => formatValue(rule.parameter, value))
    .join(", ")
  const phrase = `${label}: ${list || "none selected"}`
  if (rule.operator === "not_in" || rule.effect === "exclude") return `Exclude ${phrase}`
  return phrase
}

export type Question = {
  key: keyof Applicant
  stage: StageId
  kind: "number" | "choice" | "boolean"
  short: string
  ask: string | ((applicant: Applicant) => string)
  options?: { value: string; label: string }[]
  unit?: "years" | "sar" | "score"
  min: number
  max: number
  integer?: boolean
}

export const questions: Question[] = [
  {
    key: "age",
    stage: "identity",
    kind: "number",
    short: "Age",
    ask: "How old are you?",
    min: 1,
    max: 100,
    integer: true,
  },
  {
    key: "nationality",
    stage: "identity",
    kind: "choice",
    short: "Nationality",
    ask: "What is your nationality?",
    options: nationalities.map((value) => ({ value, label: value })),
    min: 0,
    max: 0,
  },
  {
    key: "insideKsa",
    stage: "identity",
    kind: "boolean",
    short: "Resident in Saudi Arabia",
    ask: "Are you currently a resident in Saudi Arabia?",
    min: 0,
    max: 0,
  },
  {
    key: "employmentType",
    stage: "employment",
    kind: "choice",
    short: "Employment type",
    ask: "Which of these describes your work?",
    options: employmentOptions,
    min: 0,
    max: 0,
  },
  {
    key: "industry",
    stage: "employment",
    kind: "choice",
    short: "Industry",
    ask: (applicant) =>
      applicant.employmentType === "pensioner"
        ? "Which industry should I record for your pension?"
        : "Which industry do you work in?",
    options: industries.map((value) => ({ value, label: value })),
    min: 0,
    max: 0,
  },
  {
    key: "employmentDurationMonths",
    stage: "employment",
    kind: "number",
    short: "Time in this work",
    unit: "years",
    ask: (applicant) => {
      if (applicant.employmentType === "pensioner") {
        return "How many years have you been receiving a pension?"
      }
      if (applicant.employmentType === "self_employed") {
        return "How many years has the business been operating?"
      }
      return "How many years have you been employed?"
    },
    min: 0,
    max: 60,
  },
  {
    key: "salaryMonthly",
    stage: "employment",
    kind: "number",
    short: "Monthly salary",
    unit: "sar",
    ask: "What is your monthly salary in SAR?",
    min: 0,
    max: 10000000,
    integer: true,
  },
  {
    key: "utilitiesOutstanding",
    stage: "obligations",
    kind: "number",
    short: "Utility bills",
    unit: "sar",
    ask: "How much do you currently owe on utility bills, in SAR? Enter 0 if nothing is outstanding.",
    min: 0,
    max: 10000000,
    integer: true,
  },
  {
    key: "bouncedCheque",
    stage: "obligations",
    kind: "choice",
    short: "Bounced cheques",
    ask: "What is your bounced-cheque status?",
    options: bounceOptions,
    min: 0,
    max: 0,
  },
  {
    key: "courtJudgement",
    stage: "obligations",
    kind: "choice",
    short: "Court judgement",
    ask: "What is your court-judgement status?",
    options: judgementOptions,
    min: 0,
    max: 0,
  },
  {
    key: "creditHistory12m",
    stage: "bureau",
    kind: "choice",
    short: "Credit history",
    ask: "How would you describe your credit history over the last 12 months?",
    options: creditOptions,
    min: 0,
    max: 0,
  },
  {
    key: "currentCredit",
    stage: "bureau",
    kind: "choice",
    short: "Current credit",
    ask: "How would you describe your current credit position?",
    options: currentOptions,
    min: 0,
    max: 0,
  },
  {
    key: "existingMonthlyObligations",
    stage: "bureau",
    kind: "number",
    short: "Monthly debt payments",
    unit: "sar",
    ask: "What do you pay each month toward existing debts, in SAR? Enter 0 if there are none.",
    min: 0,
    max: 10000000,
    integer: true,
  },
  {
    key: "samaScore",
    stage: "bureau",
    kind: "number",
    short: "SAMA score",
    unit: "score",
    ask: "What is your SAMA credit score?",
    min: 0,
    max: 1000,
    integer: true,
  },
]

export function questionAsk(question: Question, applicant: Applicant) {
  return typeof question.ask === "function" ? question.ask(applicant) : question.ask
}

export function fieldLabel(field: keyof Applicant) {
  if (field === "electricBillName") return "Electric bill"
  if (field === "bankStatementName") return "Bank statement"
  return questions.find((question) => question.key === field)?.short ?? field
}

export const addressDocumentAsk =
  "Please upload an electric bill and a bank statement so I can confirm your address."

export const samaFetchMessage = "Your record is being fetched from SAMA."

export const reviewMessage = "Your application is in review."

export const customerQuestionKeys = [
  "age",
  "nationality",
  "insideKsa",
  "employmentType",
  "industry",
  "employmentDurationMonths",
  "salaryMonthly",
  "utilitiesOutstanding",
] as const

export const fetchedQuestionKeys = [
  "bouncedCheque",
  "courtJudgement",
  "creditHistory12m",
  "currentCredit",
  "existingMonthlyObligations",
  "samaScore",
] as const

export const introMessage =
  "I'll take this application one question at a time. If an early answer fails a hard rule, I stop and skip the later paid checks."

export const examples: { id: string; label: string; applicant: Applicant }[] = [
  {
    id: "low",
    label: "Low-risk approval",
    applicant: {
      age: 35,
      nationality: "Saudi",
      insideKsa: true,
      employmentType: "employed",
      industry: "Banking",
      employmentDurationMonths: 48,
      salaryMonthly: 12000,
      utilitiesOutstanding: 200,
      bouncedCheque: "none",
      courtJudgement: "none",
      creditHistory12m: "none",
      currentCredit: "clean",
      existingMonthlyObligations: 1000,
      samaScore: 780,
    },
  },
  {
    id: "age",
    label: "Under-age decline",
    applicant: { age: 17 },
  },
  {
    id: "medium",
    label: "Medium risk",
    applicant: {
      age: 32,
      nationality: "Indian",
      insideKsa: true,
      employmentType: "self_employed",
      industry: "Retail",
      employmentDurationMonths: 18,
      salaryMonthly: 7000,
      utilitiesOutstanding: 400,
      bouncedCheque: "settled",
      courtJudgement: "settled",
      creditHistory12m: "dpd30",
      currentCredit: "acceptable",
      existingMonthlyObligations: 500,
      samaScore: 640,
    },
  },
  {
    id: "high",
    label: "High risk",
    applicant: {
      age: 29,
      nationality: "Egyptian",
      insideKsa: false,
      employmentType: "self_employed",
      industry: "Construction",
      employmentDurationMonths: 8,
      salaryMonthly: 4200,
      utilitiesOutstanding: 900,
      bouncedCheque: "unpaid",
      courtJudgement: "unsettled",
      creditHistory12m: "dpd60",
      currentCredit: "restricted",
      existingMonthlyObligations: 300,
      samaScore: 470,
    },
  },
  {
    id: "pension",
    label: "Pensioner",
    applicant: {
      age: 60,
      nationality: "Saudi",
      insideKsa: true,
      employmentType: "pensioner",
      industry: "Pension",
      employmentDurationMonths: 24,
      salaryMonthly: 8000,
      utilitiesOutstanding: 100,
      bouncedCheque: "none",
      courtJudgement: "none",
      creditHistory12m: "none",
      currentCredit: "clean",
      existingMonthlyObligations: 0,
      samaScore: 700,
    },
  },
]

export function liveLookups(applicant: Applicant): ApiCall[] {
  return stages.map((stage) => {
    const fields = stageFields[stage.id]
    const answered = fields.filter((field) => applicant[field] !== undefined).length
    return {
      id: stage.id,
      label: stage.label,
      cost: stage.cost,
      status: answered > 0 ? "called" : "waiting",
      reason: answered === 0 ? "Not started" : answered === fields.length ? "Completed" : "In progress",
    }
  })
}

export function sar(amount: number) {
  return `SAR ${Math.round(amount).toLocaleString("en-US")}`
}

export function percent(rate: number, digits = 1) {
  return `${(rate * 100).toFixed(digits)}%`
}
