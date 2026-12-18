import type { Metadata } from "next"
import { ReportsView } from "@/components/decision/reports-view"

export const metadata: Metadata = {
  title: "Credit reports · Manageaze",
}

export default function ReportsPage() {
  return <ReportsView />
}
