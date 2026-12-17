import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginScreen } from "@/components/login-screen";

export const metadata: Metadata = {
  title: "Log in · Manageaze",
  description: "Sign in to open a freelancer profile or job description.",
};

export default function LoginPage() {
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  );
}
