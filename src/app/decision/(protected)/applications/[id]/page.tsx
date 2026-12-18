import { Suspense } from "react"
import type { Metadata } from "next"
import { ApplicationView } from "@/components/decision/application-view"

export const metadata: Metadata = {
  title: "Credit application · Manageaze",
}

export default function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-sortitt-muted">Loading application…</p>}>
      <ApplicationContent params={params} />
    </Suspense>
  )
}

async function ApplicationContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ApplicationView id={id} />
}
