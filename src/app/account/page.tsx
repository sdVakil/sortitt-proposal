import { Suspense } from "react";
import type { Metadata } from "next";
import { AccountProfile } from "@/components/account-profile";

export const metadata: Metadata = {
  title: "Your profile · Manageaze",
  description: "Your Manageaze profile.",
};

export default function AccountPage() {
  return (
    <Suspense>
      <AccountProfile />
    </Suspense>
  );
}
