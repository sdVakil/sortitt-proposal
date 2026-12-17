import type { Metadata } from "next"
import { ApplicationView } from "@/components/decision/application-view"

export const metadata: Metadata = {
  title: "Credit application · Sortitt",
}

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ApplicationView id={id} />
}
