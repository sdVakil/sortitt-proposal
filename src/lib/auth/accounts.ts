export type AccountRole = "customer" | "admin"

export type Account = {
  email: string
  password: string
  role: AccountRole
  name: string
}

export const accounts: Account[] = [
  {
    email: "customer@manageaze.com",
    password: "Customer123",
    role: "customer",
    name: "Customer",
  },
  {
    email: "admin@manageaze.com",
    password: "Admin123",
    role: "admin",
    name: "Admin",
  },
]

export const sessionCookie = "manageaze_session"

const secret = "manageaze-demo-session"

export function findAccount(email: string, password: string) {
  const normalized = email.trim().toLowerCase()
  return accounts.find((account) => account.email === normalized && account.password === password) ?? null
}

export function homeFor(role: AccountRole) {
  return role === "admin" ? "/decision/admin" : "/decision"
}

export function canOpen(role: AccountRole, pathname: string) {
  if (role === "admin") {
    return (
      pathname === "/decision" ||
      pathname.startsWith("/decision/admin") ||
      pathname.startsWith("/decision/reports") ||
      pathname.startsWith("/decision/reviews") ||
      pathname.startsWith("/decision/applications/")
    )
  }
  return pathname === "/decision"
}

export async function createSessionValue(role: AccountRole) {
  return `${role}.${await sign(role)}`
}

export async function readSessionValue(value: string | undefined): Promise<AccountRole | null> {
  if (!value) return null
  const [role, signature] = value.split(".")
  if ((role !== "customer" && role !== "admin") || !signature) return null
  const expected = await sign(role)
  if (!safeEqual(signature, expected)) return null
  return role
}

async function sign(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))
  return toBase64Url(signature)
}

function toBase64Url(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")
}

function safeEqual(left: string, right: string) {
  if (left.length !== right.length) return false
  let mismatch = 0
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index)
  }
  return mismatch === 0
}
