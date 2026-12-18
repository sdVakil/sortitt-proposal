import type { Metadata } from "next"
import { AdminConsole } from "@/components/decision/admin-console"

export const metadata: Metadata = {
  title: "Credit configuration · Manageaze",
}

export default function AdminPage() {
  return <AdminConsole />
}
