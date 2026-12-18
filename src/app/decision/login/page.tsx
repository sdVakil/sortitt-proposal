import { Suspense } from "react"
import type { Metadata } from "next"
import { DecisionLoginForm } from "@/components/decision/login-form"

export const metadata: Metadata = {
  title: "Log in · Manageaze",
  description: "Sign in as a customer or an admin.",
}

export default function DecisionLoginPage() {
  return (
    <Suspense>
      <DecisionLoginForm />
    </Suspense>
  )
}
