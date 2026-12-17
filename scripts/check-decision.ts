import { examples } from "../src/lib/decision/catalog"
import { runEngine } from "../src/lib/decision/engine"
import { createSeed } from "../src/lib/decision/seed"
import { handleAction, resetDatabase } from "../src/lib/decision/store"
import type { Applicant, Cohort, Decision } from "../src/lib/decision/types"

let failed = 0

function expect(name: string, actual: unknown, wanted: unknown) {
  if (actual !== wanted) {
    console.error(`FAIL ${name}: expected ${JSON.stringify(wanted)} got ${JSON.stringify(actual)}`)
    failed += 1
    return
  }
  console.log(`ok ${name}`)
}

function decisionOf(applicant: Applicant, phase: "gate" | "final" = "final", cohorts?: Cohort[]) {
  const seed = createSeed()
  const result = runEngine({
    applicant,
    cohorts: cohorts ?? seed.cohorts,
    policies: seed.policies,
    config: seed.config,
    phase,
    today: "2026-12-17",
  })
  if (result.kind !== "decision") throw new Error(`${phase} did not return a decision`)
  return result.decision
}

function calls(decision: Decision, id: string) {
  return decision.apiCalls.find((call) => call.id === id)?.status
}

const low = examples.find((example) => example.id === "low")!.applicant
const medium = examples.find((example) => example.id === "medium")!.applicant
const high = examples.find((example) => example.id === "high")!.applicant
const pension = examples.find((example) => example.id === "pension")!.applicant

const young = decisionOf({ age: 17, salaryMonthly: 50000, samaScore: 800 }, "final")
expect("under-age decline", young.outcome, "decline")
expect("under-age stops at identity", young.stoppedAt, "identity")
expect("under-age cost", young.apiCost, 1)
expect("under-age saved", young.savedApiCost, 13)
expect("salary lookup skipped", calls(young, "employment"), "skipped")
expect("bureau lookup skipped", calls(young, "bureau"), "skipped")

expect("age 21 continues", runEngine({
  applicant: { age: 21 },
  cohorts: [],
  policies: [],
  config: createSeed().config,
  phase: "gate",
  today: "2026-12-17",
}).kind, "continue")
expect("age 70 continues", runEngine({
  applicant: { age: 70 },
  cohorts: [],
  policies: [],
  config: createSeed().config,
  phase: "gate",
  today: "2026-12-17",
}).kind, "continue")
expect("age 71 declines", decisionOf({ age: 71 }, "gate").outcome, "decline")

const approved = decisionOf(low)
expect("low risk cohort", approved.cohortId, "coh-low")
expect("low risk outcome", approved.outcome, "approve")
expect("low risk amount", approved.financing?.maxLoanAmount, 144979)
expect("low risk rate", approved.financing?.profitRate, 0.045)
expect("low risk binding", approved.financing?.bindingConstraint, "debt burden ratio")
expect("low risk all lookups", approved.apiCost, 14)

expect("medium cohort", decisionOf(medium).cohortId, "coh-medium")
expect("medium outcome", decisionOf(medium).outcome, "approve")
expect("high cohort", decisionOf(high).cohortId, "coh-high")
expect("high outcome", decisionOf(high).outcome, "approve")
expect("pension cohort", decisionOf(pension).cohortId, "coh-pension")
expect("pension outcome", decisionOf(pension).outcome, "approve")

const other = decisionOf({ ...medium, nationality: "Other" })
expect("excluded nationality declines", other.outcome, "decline")
expect("excluded nationality has no cohort", other.cohortId, null)

const thin = decisionOf({ ...low, salaryMonthly: 2000 })
expect("no cohort decline", thin.outcome, "decline")

const bounced = decisionOf({ ...low, bouncedCheque: "unpaid" })
expect("unpaid cheque misses low risk", bounced.cohortId, null)

const missingSalary = decisionOf({
  age: 35,
  nationality: "Saudi",
  insideKsa: true,
})
expect("missing salary refers", missingSalary.outcome, "refer")
expect("missing salary stops before bureau", calls(missingSalary, "bureau"), "skipped")

const seed = createSeed()
const orCohort: Cohort = {
  ...seed.cohorts[0],
  id: "or",
  name: "OR cohort",
  priority: 1,
  policyId: "pol-low",
  conditions: [
    { id: "1", group: 0, parameter: "nationality", operator: "eq", effect: "include", value: "Saudi", mandatory: true },
    { id: "2", group: 0, parameter: "age", operator: "between", effect: "include", min: 40, max: 50, mandatory: true },
    { id: "3", group: 1, parameter: "nationality", operator: "eq", effect: "include", value: "Indian", mandatory: true },
    { id: "4", group: 1, parameter: "age", operator: "between", effect: "include", min: 21, max: 30, mandatory: true },
  ],
}
expect("or group matches", decisionOf({ ...low, nationality: "Indian", age: 22 }, "final", [orCohort]).outcome, "approve")
expect("or group misses", decisionOf({ ...low, nationality: "Indian", age: 40 }, "final", [orCohort]).cohortId, null)

const wide = (id: string, priority: number, overlap: "allow" | "refer"): Cohort => ({
  ...seed.cohorts[0],
  id,
  name: id,
  priority,
  overlap,
  conditions: [{ id: `${id}-any`, group: 0, parameter: "nationality", operator: "any", effect: "include", mandatory: true }],
})
expect(
  "same priority refers",
  decisionOf(low, "final", [wide("one", 1, "allow"), wide("two", 1, "allow")]).outcome,
  "refer",
)
expect(
  "overlap refers",
  decisionOf(low, "final", [wide("one", 1, "refer"), wide("two", 2, "allow")]).outcome,
  "refer",
)

resetDatabase()
expect("maker cannot approve", handleAction("approveCohort", { id: "coh-low" }, "maker").status, 403)

const before = handleAction("assess", { applicant: low, phase: "final" }, "applicant")
const beforeBody = before.body as { applicationId: string; decision: Decision }
expect("saved low risk", beforeBody.decision.financing?.maxLoanAmount, 144979)

const policy = createSeed().policies[0]
handleAction("updatePolicy", { ...policy, id: "pol-low", maxLoan: 20000 }, "maker")
const during = handleAction("assess", { applicant: low, phase: "final" }, "applicant")
expect("pending policy does not change live amount", (during.body as { decision: Decision }).decision.financing?.maxLoanAmount, 144979)
expect("checker approves policy", handleAction("approvePolicy", { id: "pol-low" }, "checker").status, 200)
const after = handleAction("assess", { applicant: low, phase: "final" }, "applicant")
expect("approved policy changes new amount", (after.body as { decision: Decision }).decision.financing?.maxLoanAmount, 20000)
const stored = handleAction("application", { id: beforeBody.applicationId }, "viewer")
expect("old application keeps its amount", (stored.body as { decision: Decision }).decision.financing?.maxLoanAmount, 144979)

const created = handleAction(
  "createCohort",
  {
    name: "Testland",
    description: "",
    priority: 1,
    overlap: "allow",
    policyId: "pol-low",
    effectiveFrom: "2020-01-01",
    effectiveTo: null,
    conditions: [{ id: "t", group: 0, parameter: "nationality", operator: "eq", effect: "include", value: "Testland", mandatory: true }],
  },
  "maker",
)
const draftId = (created.body as { id: string }).id
const testland = { ...low, nationality: "Testland" }
expect("draft is not live", (handleAction("assess", { applicant: testland, phase: "final" }, "applicant").body as { decision: Decision }).decision.cohortId, null)
const simulated = handleAction("simulate", { applicant: testland, includeDrafts: true }, "maker")
expect("simulation sees the draft", (simulated.body as { decision: Decision }).decision.cohortId, draftId)
handleAction("submitCohort", { id: draftId }, "maker")
expect("submitted cohort is still not live", (handleAction("assess", { applicant: testland, phase: "final" }, "applicant").body as { decision: Decision }).decision.cohortId, null)
expect("checker activates it", handleAction("approveCohort", { id: draftId }, "checker").status, 200)
expect("approved cohort matches", (handleAction("assess", { applicant: testland, phase: "final" }, "applicant").body as { decision: Decision }).decision.cohortId, draftId)

if (failed > 0) {
  console.error(`${failed} failed`)
  process.exit(1)
}
console.log("all decision checks passed")
