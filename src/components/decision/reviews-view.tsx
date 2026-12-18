"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { decisionApi } from "@/lib/decision/client"
import type { ApplicationRecord } from "@/lib/decision/types"
import { cardClass } from "@/components/decision/styles"

const statusLabel = {
  in_review: "In review",
  rejected: "Rejected",
  referred: "Referred",
  declined: "Declined",
}

export function ReviewsView() {
  const [applications, setApplications] = useState<ApplicationRecord[] | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    void decisionApi<ApplicationRecord[]>("applications")
      .then(setApplications)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load applications."))
  }, [])

  const waiting = applications?.filter((item) => item.reviewStatus === "in_review") ?? []
  const decided = applications?.filter((item) => item.reviewStatus !== "in_review") ?? []

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-sortitt-orange">Credit decision</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Reviews</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-sortitt-muted">
          Applications waiting after the SAMA record was fetched. A reviewer can reject or refer each one.
        </p>
      </div>
      {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {!applications ? <p className="text-sm text-sortitt-muted">Loading applications…</p> : null}
      {applications ? (
        <>
          <ReviewList title="Waiting for review" items={waiting} empty="No applications are waiting for review." />
          <ReviewList title="Already reviewed" items={decided} empty="No reviewed applications yet." />
        </>
      ) : null}
    </div>
  )
}

function ReviewList({
  title,
  items,
  empty,
}: {
  title: string
  items: ApplicationRecord[]
  empty: string
}) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {items.length === 0 ? <p className="mt-3 text-sm text-sortitt-muted">{empty}</p> : null}
      {items.length > 0 ? (
        <ul className="mt-3 divide-y divide-sortitt-border">
          {items.map((application) => (
            <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <Link href={`/decision/applications/${application.id}`} className="font-medium text-sortitt-orange">
                {application.id}
              </Link>
              <span>{statusLabel[application.reviewStatus]}</span>
              <span className="text-sortitt-muted">{new Date(application.createdAt).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
