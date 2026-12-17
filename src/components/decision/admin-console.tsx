"use client"

import { useCallback, useEffect, useState, type ReactNode } from "react"
import { describeCondition, parameterMeta, questions } from "@/lib/decision/catalog"
import { decisionApi, staffRole } from "@/lib/decision/client"
import type {
  Applicant,
  AuditEntry,
  Cohort,
  Condition,
  CreditPolicy,
  Decision,
  EligibilityRule,
  EngineConfig,
  ParameterKey,
  PendingConfig,
  Role,
  StageId,
} from "@/lib/decision/types"
import { DecisionCard } from "@/components/decision/decision-card"
import { RoleBar } from "@/components/decision/role-bar"
import { btnPrimary, btnSecondary, btnSmall, cardClass, fieldClass } from "@/components/decision/styles"

type AdminData = {
  cohorts: Cohort[]
  policies: CreditPolicy[]
  config: EngineConfig
  pendingConfig: PendingConfig | null
  audit: AuditEntry[]
}

type CohortForm = {
  id?: string
  name: string
  description: string
  priority: string
  overlap: "allow" | "refer"
  policyId: string
  effectiveFrom: string
  effectiveTo: string
  conditions: Condition[]
}

type PolicyForm = {
  id?: string
  name: string
  maxLoan: string
  minLoan: string
  profitPercent: string
  minTenure: string
  maxTenure: string
  dbrPercent: string
  maxMonthlyInstalment: string
  documents: string
  effectiveFrom: string
  effectiveTo: string
}

const tabs = ["Cohorts", "Policies", "Eligibility", "Simulation", "Audit"] as const

function nid() {
  return `c-${Math.random().toString(36).slice(2, 8)}`
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function blankCondition(group = 0): Condition {
  return {
    id: nid(),
    parameter: "age",
    operator: "between",
    effect: "include",
    min: 21,
    max: 65,
    mandatory: true,
    group,
  }
}

function toCohortForm(cohort: Cohort): CohortForm {
  const source = cohort.pending ?? cohort
  return {
    id: cohort.id,
    name: source.name,
    description: source.description,
    priority: String(source.priority),
    overlap: source.overlap,
    policyId: source.policyId,
    effectiveFrom: source.effectiveFrom,
    effectiveTo: source.effectiveTo ?? "",
    conditions: source.conditions.map((condition) => ({ ...condition, values: condition.values ? [...condition.values] : undefined })),
  }
}

function toPolicyForm(policy: CreditPolicy): PolicyForm {
  const source = policy.pending ?? policy
  return {
    id: policy.id,
    name: source.name,
    maxLoan: String(source.maxLoan),
    minLoan: String(source.minLoan),
    profitPercent: String(Math.round(source.profitRate * 10000) / 100),
    minTenure: String(source.minTenure),
    maxTenure: String(source.maxTenure),
    dbrPercent: String(Math.round(source.maxDbr * 10000) / 100),
    maxMonthlyInstalment: String(source.maxMonthlyInstalment),
    documents: source.requiredDocuments.join(", "),
    effectiveFrom: source.effectiveFrom,
    effectiveTo: source.effectiveTo ?? "",
  }
}

export function AdminConsole() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Cohorts")
  const [data, setData] = useState<AdminData | null>(null)
  const [error, setError] = useState("")
  const [role, setRole] = useState<Role>("maker")
  const [cohortForm, setCohortForm] = useState<CohortForm | null>(null)
  const [policyForm, setPolicyForm] = useState<PolicyForm | null>(null)

  const load = useCallback(async () => {
    const next = await decisionApi<AdminData>("read", {}, staffRole())
    setData(next)
    return next
  }, [])

  useEffect(() => {
    setRole(staffRole())
    void load().catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load configuration."))
    const onRole = () => {
      setRole(staffRole())
      void load().catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load configuration."))
    }
    window.addEventListener("decision-role", onRole)
    return () => window.removeEventListener("decision-role", onRole)
  }, [load])

  async function run(action: string, payload?: unknown) {
    setError("")
    try {
      await decisionApi(action, payload, staffRole())
      await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed.")
    }
  }

  const canDraft = role === "maker" || role === "admin"
  const canApprove = role === "checker" || role === "admin"
  const canLife = role === "checker" || role === "admin"

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-sortitt-orange">Credit decision</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Configuration</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-sortitt-muted">
          Eligibility, cohorts, and credit policies are separate. Several cohorts can share one policy. A change to a
          live rule waits for checker approval, and earlier applications keep the version they were assessed with.
        </p>
      </div>
      <RoleBar />
      {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${tab === item ? "bg-sortitt-dark text-white" : "bg-white text-sortitt-ink"}`}
          >
            {item}
          </button>
        ))}
      </div>
      {!data ? <p className="text-sm text-sortitt-muted">Loading configuration…</p> : null}
      {data && tab === "Cohorts" ? (
        <Cohorts
          data={data}
          form={cohortForm}
          setForm={setCohortForm}
          canDraft={canDraft}
          canApprove={canApprove}
          canLife={canLife}
          run={run}
        />
      ) : null}
      {data && tab === "Policies" ? (
        <Policies
          data={data}
          form={policyForm}
          setForm={setPolicyForm}
          canDraft={canDraft}
          canApprove={canApprove}
          canLife={canLife}
          run={run}
        />
      ) : null}
      {data && tab === "Eligibility" ? <Eligibility data={data} canDraft={canDraft} canApprove={canApprove} run={run} /> : null}
      {data && tab === "Simulation" ? <Simulation /> : null}
      {data && tab === "Audit" ? <AuditList entries={data.audit} onReset={() => void run("reset")} canReset={role === "admin"} /> : null}
    </div>
  )
}

function Cohorts({
  data,
  form,
  setForm,
  canDraft,
  canApprove,
  canLife,
  run,
}: {
  data: AdminData
  form: CohortForm | null
  setForm: (form: CohortForm | null) => void
  canDraft: boolean
  canApprove: boolean
  canLife: boolean
  run: (action: string, payload?: unknown) => Promise<void>
}) {
  function payload(current: CohortForm) {
    return {
      id: current.id,
      name: current.name,
      description: current.description,
      priority: Number(current.priority),
      overlap: current.overlap,
      policyId: current.policyId,
      effectiveFrom: current.effectiveFrom,
      effectiveTo: current.effectiveTo || null,
      conditions: current.conditions,
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Cohorts</h2>
          {canDraft ? (
            <button
              type="button"
              className={btnSmall}
              onClick={() =>
                setForm({
                  name: "",
                  description: "",
                  priority: "5",
                  overlap: "allow",
                  policyId: data.policies[0]?.id ?? "",
                  effectiveFrom: today(),
                  effectiveTo: "",
                  conditions: [blankCondition()],
                })
              }
            >
              New cohort
            </button>
          ) : null}
        </div>
        <div className="mt-4 space-y-3">
          {data.cohorts.map((cohort) => (
            <article key={cohort.id} className="rounded-2xl border border-sortitt-border p-3">
              <button type="button" className="w-full text-left" onClick={() => setForm(toCohortForm(cohort))}>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{cohort.name}</span>
                  <Status value={cohort.status} />
                  {cohort.pending ? <Status value="change pending" /> : null}
                </span>
                <span className="mt-1 block text-xs text-sortitt-muted">
                  Priority {cohort.priority} · version {cohort.version || "unpublished"} · {cohort.overlap === "refer" ? "Refer if overlapping" : "Allow overlap by priority"}
                </span>
              </button>
              <div className="mt-3 flex flex-wrap gap-2">
                {canDraft ? (
                  <button type="button" className={btnSmall} onClick={() => void run("cloneCohort", { id: cohort.id })}>
                    Clone
                  </button>
                ) : null}
                {canDraft && cohort.status === "draft" ? (
                  <button type="button" className={btnSmall} onClick={() => void run("submitCohort", { id: cohort.id })}>
                    Submit
                  </button>
                ) : null}
                {canApprove && (cohort.status === "pending_approval" || cohort.pending) ? (
                  <>
                    <button type="button" className={btnSmall} onClick={() => void run("approveCohort", { id: cohort.id })}>
                      Approve
                    </button>
                    <button type="button" className={btnSmall} onClick={() => void run("rejectCohort", { id: cohort.id })}>
                      Reject
                    </button>
                  </>
                ) : null}
                {canLife && cohort.status === "active" ? (
                  <button type="button" className={btnSmall} onClick={() => void run("setCohortStatus", { id: cohort.id, status: "inactive" })}>
                    Deactivate
                  </button>
                ) : null}
                {canLife && cohort.status === "inactive" ? (
                  <button type="button" className={btnSmall} onClick={() => void run("setCohortStatus", { id: cohort.id, status: "active" })}>
                    Activate
                  </button>
                ) : null}
                {canLife && cohort.status !== "archived" ? (
                  <button type="button" className={btnSmall} onClick={() => void run("setCohortStatus", { id: cohort.id, status: "archived" })}>
                    Archive
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
      {form ? (
        <form
          className={cardClass}
          onSubmit={(event) => {
            event.preventDefault()
            void run(form.id ? "updateCohort" : "createCohort", payload(form))
          }}
        >
          <h2 className="text-lg font-semibold">{form.id ? "Edit cohort" : "New cohort"}</h2>
          <p className="mt-1 text-xs leading-5 text-sortitt-muted">
            Saving a live cohort sends the change for approval. The current version keeps deciding applications until a checker approves.
          </p>
          <div className="mt-4 grid gap-3">
            <Label text="Cohort name">
              <input className={fieldClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} disabled={!canDraft} />
            </Label>
            <Label text="Description">
              <textarea className={`${fieldClass} h-20 py-2`} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} disabled={!canDraft} />
            </Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <Label text="Priority">
                <input className={fieldClass} value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} disabled={!canDraft} />
              </Label>
              <Label text="Overlap">
                <select className={fieldClass} value={form.overlap} onChange={(event) => setForm({ ...form, overlap: event.target.value as "allow" | "refer" })} disabled={!canDraft}>
                  <option value="allow">Use priority when several match</option>
                  <option value="refer">Refer if another cohort also matches</option>
                </select>
              </Label>
              <Label text="Credit policy">
                <select className={fieldClass} value={form.policyId} onChange={(event) => setForm({ ...form, policyId: event.target.value })} disabled={!canDraft}>
                  {data.policies.map((policy) => (
                    <option key={policy.id} value={policy.id}>
                      {policy.name}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Effective from">
                <input className={fieldClass} type="date" value={form.effectiveFrom} onChange={(event) => setForm({ ...form, effectiveFrom: event.target.value })} disabled={!canDraft} />
              </Label>
              <Label text="Effective to">
                <input className={fieldClass} type="date" value={form.effectiveTo} onChange={(event) => setForm({ ...form, effectiveTo: event.target.value })} disabled={!canDraft} />
              </Label>
            </div>
            <ConditionEditor
              conditions={form.conditions}
              disabled={!canDraft}
              basis={data.config.salaryBasis}
              onChange={(conditions) => setForm({ ...form, conditions })}
            />
          </div>
          {canDraft ? (
            <button type="submit" className={`${btnPrimary} mt-4`}>
              {form.id ? "Save cohort" : "Create draft"}
            </button>
          ) : null}
        </form>
      ) : (
        <p className="text-sm text-sortitt-muted">Select a cohort to see its conditions, or create a draft.</p>
      )}
    </div>
  )
}

function Policies({
  data,
  form,
  setForm,
  canDraft,
  canApprove,
  canLife,
  run,
}: {
  data: AdminData
  form: PolicyForm | null
  setForm: (form: PolicyForm | null) => void
  canDraft: boolean
  canApprove: boolean
  canLife: boolean
  run: (action: string, payload?: unknown) => Promise<void>
}) {
  function payload(current: PolicyForm) {
    return {
      id: current.id,
      name: current.name,
      maxLoan: Number(current.maxLoan),
      minLoan: Number(current.minLoan),
      profitRate: Number(current.profitPercent) / 100,
      minTenure: Number(current.minTenure),
      maxTenure: Number(current.maxTenure),
      maxDbr: Number(current.dbrPercent) / 100,
      maxMonthlyInstalment: Number(current.maxMonthlyInstalment),
      requiredDocuments: current.documents.split(",").map((item) => item.trim()).filter(Boolean),
      effectiveFrom: current.effectiveFrom,
      effectiveTo: current.effectiveTo || null,
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Credit policies</h2>
          {canDraft ? (
            <button
              type="button"
              className={btnSmall}
              onClick={() =>
                setForm({
                  name: "",
                  maxLoan: "50000",
                  minLoan: "5000",
                  profitPercent: "8",
                  minTenure: "12",
                  maxTenure: "48",
                  dbrPercent: "40",
                  maxMonthlyInstalment: "2500",
                  documents: "National ID",
                  effectiveFrom: today(),
                  effectiveTo: "",
                })
              }
            >
              New policy
            </button>
          ) : null}
        </div>
        <div className="mt-4 space-y-3">
          {data.policies.map((policy) => (
            <article key={policy.id} className="rounded-2xl border border-sortitt-border p-3">
              <button type="button" className="w-full text-left" onClick={() => setForm(toPolicyForm(policy))}>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{policy.name}</span>
                  <Status value={policy.status} />
                  {policy.pending ? <Status value="change pending" /> : null}
                </span>
                <span className="mt-1 block text-xs text-sortitt-muted">
                  {(policy.profitRate * 100).toFixed(2)}% · SAR {policy.minLoan.toLocaleString("en-US")}–{policy.maxLoan.toLocaleString("en-US")} · version {policy.version || "unpublished"}
                </span>
              </button>
              <div className="mt-3 flex flex-wrap gap-2">
                {canDraft ? <button type="button" className={btnSmall} onClick={() => void run("clonePolicy", { id: policy.id })}>Clone</button> : null}
                {canDraft && policy.status === "draft" ? (
                  <button type="button" className={btnSmall} onClick={() => void run("submitPolicy", { id: policy.id })}>Submit</button>
                ) : null}
                {canApprove && (policy.status === "pending_approval" || policy.pending) ? (
                  <>
                    <button type="button" className={btnSmall} onClick={() => void run("approvePolicy", { id: policy.id })}>Approve</button>
                    <button type="button" className={btnSmall} onClick={() => void run("rejectPolicy", { id: policy.id })}>Reject</button>
                  </>
                ) : null}
                {canLife && policy.status === "active" ? (
                  <button type="button" className={btnSmall} onClick={() => void run("setPolicyStatus", { id: policy.id, status: "inactive" })}>Deactivate</button>
                ) : null}
                {canLife && policy.status === "inactive" ? (
                  <button type="button" className={btnSmall} onClick={() => void run("setPolicyStatus", { id: policy.id, status: "active" })}>Activate</button>
                ) : null}
              </div>
              {policy.versions.length > 0 ? (
                <p className="mt-2 text-xs text-sortitt-muted">
                  History: {policy.versions.map((version) => `v${version.version}`).join(", ")}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      </div>
      {form ? (
        <form
          className={cardClass}
          onSubmit={(event) => {
            event.preventDefault()
            void run(form.id ? "updatePolicy" : "createPolicy", payload(form))
          }}
        >
          <h2 className="text-lg font-semibold">{form.id ? "Edit policy" : "New policy"}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Label text="Policy name" className="sm:col-span-2">
              <input className={fieldClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} disabled={!canDraft} />
            </Label>
            <Field label="Minimum loan" value={form.minLoan} onChange={(value) => setForm({ ...form, minLoan: value })} disabled={!canDraft} />
            <Field label="Maximum loan" value={form.maxLoan} onChange={(value) => setForm({ ...form, maxLoan: value })} disabled={!canDraft} />
            <Field label="Profit rate %" value={form.profitPercent} onChange={(value) => setForm({ ...form, profitPercent: value })} disabled={!canDraft} />
            <Field label="Max debt burden %" value={form.dbrPercent} onChange={(value) => setForm({ ...form, dbrPercent: value })} disabled={!canDraft} />
            <Field label="Minimum months" value={form.minTenure} onChange={(value) => setForm({ ...form, minTenure: value })} disabled={!canDraft} />
            <Field label="Maximum months" value={form.maxTenure} onChange={(value) => setForm({ ...form, maxTenure: value })} disabled={!canDraft} />
            <Field label="Max monthly instalment" value={form.maxMonthlyInstalment} onChange={(value) => setForm({ ...form, maxMonthlyInstalment: value })} disabled={!canDraft} />
            <Label text="Effective from">
              <input className={fieldClass} type="date" value={form.effectiveFrom} onChange={(event) => setForm({ ...form, effectiveFrom: event.target.value })} disabled={!canDraft} />
            </Label>
            <Label text="Effective to">
              <input className={fieldClass} type="date" value={form.effectiveTo} onChange={(event) => setForm({ ...form, effectiveTo: event.target.value })} disabled={!canDraft} />
            </Label>
            <Label text="Required documents" className="sm:col-span-2">
              <input className={fieldClass} value={form.documents} onChange={(event) => setForm({ ...form, documents: event.target.value })} placeholder="Separated by commas" disabled={!canDraft} />
            </Label>
          </div>
          <p className="mt-3 text-xs leading-5 text-sortitt-muted">
            The eligible amount is the lowest of the policy maximum, the instalment cap, and what the debt-burden ratio allows.
          </p>
          {canDraft ? <button type="submit" className={`${btnPrimary} mt-4`}>{form.id ? "Save policy" : "Create draft"}</button> : null}
        </form>
      ) : (
        <p className="text-sm text-sortitt-muted">Select a policy to edit its limits, rate, tenure, and documents.</p>
      )}
    </div>
  )
}

function Eligibility({
  data,
  canDraft,
  canApprove,
  run,
}: {
  data: AdminData
  canDraft: boolean
  canApprove: boolean
  run: (action: string, payload?: unknown) => Promise<void>
}) {
  const source = data.pendingConfig ?? data.config
  const [basis, setBasis] = useState(source.salaryBasis)
  const [borderline, setBorderline] = useState(String(Math.round(source.borderlineRatio * 100)))
  const [rules, setRules] = useState<EligibilityRule[]>(source.rules)

  useEffect(() => {
    const next = data.pendingConfig ?? data.config
    setBasis(next.salaryBasis)
    setBorderline(String(Math.round(next.borderlineRatio * 100)))
    setRules(next.rules)
  }, [data])

  return (
    <form
      className={cardClass}
      onSubmit={(event) => {
        event.preventDefault()
        void run("submitConfig", {
          salaryBasis: basis,
          borderlineRatio: Number(borderline) / 100,
          rules,
        })
      }}
    >
      <h2 className="text-lg font-semibold">Eligibility rules</h2>
      <p className="mt-1 text-sm leading-6 text-sortitt-muted">
        These run before cohort matching. A stopping rule, such as age, declines the application and skips later paid lookups.
      </p>
      {data.pendingConfig ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <span>Eligibility changes are waiting for approval. Live applications still use the approved rules.</span>
          {canApprove ? (
            <>
              <button type="button" className={btnSmall} onClick={() => void run("approveConfig")}>Approve</button>
              <button type="button" className={btnSmall} onClick={() => void run("rejectConfig")}>Reject</button>
            </>
          ) : null}
        </div>
      ) : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-sortitt-muted">Salary basis</span>
          <select className={fieldClass} value={basis} onChange={(event) => setBasis(event.target.value as "monthly" | "annual")} disabled={!canDraft}>
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-sortitt-muted">Borderline band (%)</span>
          <input className={fieldClass} value={borderline} onChange={(event) => setBorderline(event.target.value)} disabled={!canDraft} />
        </label>
      </div>
      <div className="mt-4 space-y-3">
        {rules.map((rule, index) => (
          <div key={rule.id} className="grid gap-3 rounded-2xl border border-sortitt-border p-3 sm:grid-cols-2">
            <Label text="Rule name">
              <input className={fieldClass} value={rule.name} disabled={!canDraft} onChange={(event) => setRules(rules.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} />
            </Label>
            <Label text="Stage">
              <select className={fieldClass} value={rule.stage} disabled={!canDraft} onChange={(event) => setRules(rules.map((item, itemIndex) => itemIndex === index ? { ...item, stage: event.target.value as StageId } : item))}>
                <option value="identity">Identity</option>
                <option value="employment">Employment</option>
                <option value="obligations">Obligations</option>
                <option value="bureau">Credit bureau</option>
              </select>
            </Label>
            <Label text="Parameter">
              <select className={fieldClass} value={rule.parameter} disabled={!canDraft} onChange={(event) => setRules(rules.map((item, itemIndex) => itemIndex === index ? { ...item, parameter: event.target.value as ParameterKey } : item))}>
                {Object.entries(parameterMeta).map(([key, meta]) => (
                  <option key={key} value={key}>{meta.label}</option>
                ))}
              </select>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <Label text="Minimum">
                <input className={fieldClass} value={rule.min ?? ""} disabled={!canDraft} onChange={(event) => setRules(rules.map((item, itemIndex) => itemIndex === index ? { ...item, min: event.target.value === "" ? undefined : Number(event.target.value) } : item))} />
              </Label>
              <Label text="Maximum">
                <input className={fieldClass} value={rule.max ?? ""} disabled={!canDraft} onChange={(event) => setRules(rules.map((item, itemIndex) => itemIndex === index ? { ...item, max: event.target.value === "" ? undefined : Number(event.target.value) } : item))} />
              </Label>
            </div>
            <Label text="When it fails">
              <select className={fieldClass} value={rule.onFail} disabled={!canDraft} onChange={(event) => setRules(rules.map((item, itemIndex) => itemIndex === index ? { ...item, onFail: event.target.value as "decline" | "refer" } : item))}>
                <option value="decline">Decline</option>
                <option value="refer">Refer</option>
              </select>
            </Label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={rule.stopProcessing} disabled={!canDraft} onChange={(event) => setRules(rules.map((item, itemIndex) => itemIndex === index ? { ...item, stopProcessing: event.target.checked } : item))} />
              Stop later lookups
            </label>
            {canDraft ? (
              <button type="button" className={btnSmall} onClick={() => setRules(rules.filter((_, itemIndex) => itemIndex !== index))}>
                Remove rule
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {canDraft ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className={btnSecondary}
            onClick={() =>
              setRules([
                ...rules,
                {
                  ...blankCondition(),
                  id: nid(),
                  name: "New rule",
                  stage: "identity",
                  onFail: "decline",
                  stopProcessing: true,
                },
              ])
            }
          >
            Add rule
          </button>
          <button type="submit" className={btnPrimary}>Submit for approval</button>
        </div>
      ) : null}
    </form>
  )
}

function Simulation() {
  const [values, setValues] = useState<Record<string, string>>({})
  const [includeDrafts, setIncludeDrafts] = useState(false)
  const [usePending, setUsePending] = useState(false)
  const [decision, setDecision] = useState<Decision | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function run() {
    const applicant: Applicant = {}
    for (const question of questions) {
      const raw = values[question.key]
      if (!raw) continue
      if (question.kind === "number") {
        const numeric = Number(raw)
        Object.assign(applicant, { [question.key]: question.unit === "years" ? Math.round(numeric * 12) : numeric })
      } else if (question.kind === "boolean") {
        Object.assign(applicant, { [question.key]: raw === "true" })
      } else {
        Object.assign(applicant, { [question.key]: raw })
      }
    }
    setBusy(true)
    setError("")
    try {
      const response = await decisionApi<{ decision: Decision }>("simulate", { applicant, includeDrafts, usePending }, staffRole())
      setDecision(response.decision)
    } catch (caught) {
      setDecision(null)
      setError(caught instanceof Error ? caught.message : "Simulation failed.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <form
        className={cardClass}
        onSubmit={(event) => {
          event.preventDefault()
          void run()
        }}
      >
        <h2 className="text-lg font-semibold">Simulate an applicant</h2>
        <p className="mt-1 text-sm text-sortitt-muted">This does not save an application. Use it before activating a draft.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {questions.map((question) => (
            <label key={question.key} className="text-sm">
              <span className="mb-1 block text-sortitt-muted">{question.short}</span>
              {question.kind === "choice" ? (
                <select className={fieldClass} value={values[question.key] ?? ""} onChange={(event) => setValues({ ...values, [question.key]: event.target.value })}>
                  <option value="">Leave blank</option>
                  {question.options?.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              ) : question.kind === "boolean" ? (
                <select className={fieldClass} value={values[question.key] ?? ""} onChange={(event) => setValues({ ...values, [question.key]: event.target.value })}>
                  <option value="">Leave blank</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              ) : (
                <input className={fieldClass} value={values[question.key] ?? ""} onChange={(event) => setValues({ ...values, [question.key]: event.target.value })} placeholder={question.unit === "years" ? "Years" : ""} />
              )}
            </label>
          ))}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeDrafts} onChange={(event) => setIncludeDrafts(event.target.checked)} />
          Include draft cohorts and policies
        </label>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={usePending} onChange={(event) => setUsePending(event.target.checked)} />
          Use changes that are waiting for approval
        </label>
        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        <button type="submit" className={`${btnPrimary} mt-4`} disabled={busy}>{busy ? "Running" : "Run simulation"}</button>
      </form>
      {decision ? <DecisionCard decision={decision} allowWhatIf={false} /> : null}
    </div>
  )
}

function AuditList({ entries, onReset, canReset }: { entries: AuditEntry[]; onReset: () => void; canReset: boolean }) {
  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Audit log</h2>
        {canReset ? (
          <button
            type="button"
            className={btnSecondary}
            onClick={() => {
              if (window.confirm("Restore the original cohorts, policies, and an empty application list?")) onReset()
            }}
          >
            Reset demo data
          </button>
        ) : null}
      </div>
      <ul className="mt-4 space-y-3">
        {entries.length === 0 ? <li className="text-sm text-sortitt-muted">No changes yet.</li> : null}
        {entries.map((entry) => (
          <li key={entry.id} className="border-b border-sortitt-border pb-3 text-sm">
            <p className="font-medium">{entry.summary}</p>
            <p className="text-xs text-sortitt-muted">
              {new Date(entry.at).toLocaleString()} · {entry.role} · {entry.action}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ConditionEditor({
  conditions,
  onChange,
  disabled,
  basis,
}: {
  conditions: Condition[]
  onChange: (conditions: Condition[]) => void
  disabled: boolean
  basis: "monthly" | "annual"
}) {
  const groups = [...new Set(conditions.map((condition) => condition.group))].sort((a, b) => a - b)
  function update(id: string, patch: Partial<Condition>) {
    onChange(conditions.map((condition) => (condition.id === id ? { ...condition, ...patch } : condition)))
  }
  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <div key={group} className="rounded-2xl border border-sortitt-border p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-sortitt-muted">
            {group === 0 ? "Match all of these" : `Or match alternative ${group + 1}`}
          </p>
          <div className="mt-3 space-y-3">
            {conditions.filter((condition) => condition.group === group).map((condition) => (
              <ConditionRow
                key={condition.id}
                condition={condition}
                disabled={disabled}
                basis={basis}
                onChange={(patch) => update(condition.id, patch)}
                onRemove={() => onChange(conditions.filter((item) => item.id !== condition.id))}
              />
            ))}
          </div>
          {!disabled ? (
            <button type="button" className={`${btnSmall} mt-3`} onClick={() => onChange([...conditions, blankCondition(group)])}>
              Add condition
            </button>
          ) : null}
        </div>
      ))}
      {!disabled ? (
        <button
          type="button"
          className={btnSecondary}
          onClick={() => onChange([...conditions, blankCondition((groups.at(-1) ?? 0) + 1)])}
        >
          Add alternative group
        </button>
      ) : null}
    </div>
  )
}

function ConditionRow({
  condition,
  onChange,
  onRemove,
  disabled,
  basis,
}: {
  condition: Condition
  onChange: (patch: Partial<Condition>) => void
  onRemove: () => void
  disabled: boolean
  basis: "monthly" | "annual"
}) {
  const meta = parameterMeta[condition.parameter]
  const [extra, setExtra] = useState("")
  return (
    <div className="grid gap-2 rounded-xl bg-sortitt-soft p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <Label text="Parameter">
          <select
            className={fieldClass}
            value={condition.parameter}
            disabled={disabled}
            onChange={(event) => {
              const parameter = event.target.value as ParameterKey
              const kind = parameterMeta[parameter].kind
              onChange({
                parameter,
                operator: kind === "number" ? "between" : kind === "boolean" ? "eq" : "in",
                value: kind === "boolean" ? true : undefined,
                values: [],
              })
            }}
          >
            {Object.entries(parameterMeta).map(([key, item]) => (
              <option key={key} value={key}>{item.label}</option>
            ))}
          </select>
        </Label>
        <Label text="Include or exclude">
          <select className={fieldClass} value={condition.effect} disabled={disabled} onChange={(event) => onChange({ effect: event.target.value as "include" | "exclude" })}>
            <option value="include">Include</option>
            <option value="exclude">Exclude</option>
          </select>
        </Label>
      </div>
      {meta.kind === "number" ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <Label text="Operator">
            <select className={fieldClass} value={condition.operator} disabled={disabled} onChange={(event) => onChange({ operator: event.target.value as Condition["operator"] })}>
              <option value="between">Between</option>
              <option value="gte">At least</option>
              <option value="lte">At most</option>
            </select>
          </Label>
          <Label text="Minimum">
            <input className={fieldClass} value={condition.min ?? ""} disabled={disabled} onChange={(event) => onChange({ min: event.target.value === "" ? undefined : Number(event.target.value) })} />
          </Label>
          <Label text="Maximum">
            <input className={fieldClass} value={condition.max ?? ""} disabled={disabled} onChange={(event) => onChange({ max: event.target.value === "" ? undefined : Number(event.target.value) })} />
          </Label>
        </div>
      ) : null}
      {meta.kind === "boolean" ? (
        <Label text="Value">
          <select className={fieldClass} value={String(condition.value ?? true)} disabled={disabled} onChange={(event) => onChange({ operator: "eq", value: event.target.value === "true" })}>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </Label>
      ) : null}
      {meta.kind === "choice" ? (
        <div className="grid gap-2">
          <Label text="Match">
            <select className={fieldClass} value={condition.operator === "any" ? "any" : condition.operator === "eq" ? "eq" : "in"} disabled={disabled} onChange={(event) => onChange({ operator: event.target.value as Condition["operator"] })}>
              <option value="in">Selected values</option>
              <option value="eq">One exact value</option>
              <option value="any">Any value</option>
            </select>
          </Label>
          {condition.operator === "eq" ? (
            <Label text="Value">
              <select className={fieldClass} value={String(condition.value ?? "")} disabled={disabled} onChange={(event) => onChange({ value: event.target.value })}>
                <option value="">Choose</option>
                {meta.options?.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </Label>
          ) : null}
          {condition.operator !== "any" && condition.operator !== "eq" ? (
            <div>
              <p className="mb-1 text-sm text-sortitt-muted">Values</p>
              <div className="flex flex-wrap gap-2">
                {meta.options?.map((option) => {
                  const selected = condition.values?.includes(option.value) ?? false
                  return (
                    <label key={option.value} className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={disabled}
                        onChange={() => {
                          const values = new Set(condition.values ?? [])
                          if (selected) values.delete(option.value)
                          else values.add(option.value)
                          onChange({ values: [...values] })
                        }}
                      />
                      {option.label}
                    </label>
                  )
                })}
              </div>
            </div>
          ) : null}
          {condition.operator !== "any" && condition.operator !== "eq" && !disabled ? (
            <div className="flex items-end gap-2">
              <Label text="Add a value" className="min-w-0 flex-1">
                <input className={fieldClass} value={extra} onChange={(event) => setExtra(event.target.value)} />
              </Label>
              <button
                type="button"
                className={btnSmall}
                onClick={() => {
                  if (!extra.trim()) return
                  onChange({ values: [...(condition.values ?? []), extra.trim()] })
                  setExtra("")
                }}
              >
                Add
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={condition.mandatory} disabled={disabled} onChange={(event) => onChange({ mandatory: event.target.checked })} />
          Mandatory
        </label>
        {!disabled ? (
          <button type="button" className={btnSmall} onClick={onRemove}>Remove</button>
        ) : null}
      </div>
      <p className="text-xs text-sortitt-muted">{describeCondition(condition, basis)}</p>
    </div>
  )
}

function Label({ text, children, className = "" }: { text: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block text-sortitt-muted">{text}</span>
      {children}
    </label>
  )
}

function Field({ label, value, onChange, disabled }: { label: string; value: string; onChange: (value: string) => void; disabled: boolean }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-sortitt-muted">{label}</span>
      <input className={fieldClass} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} />
    </label>
  )
}

function Status({ value }: { value: string }) {
  return <span className="rounded-full bg-sortitt-soft px-2 py-0.5 text-xs font-medium text-sortitt-muted">{value.replaceAll("_", " ")}</span>
}
