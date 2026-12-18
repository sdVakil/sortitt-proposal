import type { Metadata } from "next"
import { ReviewsView } from "@/components/decision/reviews-view"

export const metadata: Metadata = {
  title: "Credit reviews · Manageaze",
}

export default function ReviewsPage() {
  return <ReviewsView />
}
