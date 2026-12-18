import { cookies } from "next/headers"
import { readSessionValue, sessionCookie, type AccountRole } from "@/lib/auth/accounts"

export async function currentRole(): Promise<AccountRole | null> {
  const value = (await cookies()).get(sessionCookie)?.value
  return readSessionValue(value)
}
