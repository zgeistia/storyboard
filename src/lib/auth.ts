import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

const COOKIE = "zeep_admin";

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET ausente");
  return new TextEncoder().encode(value);
}

export async function signAdminToken() {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(secret());
}

export async function isAdminToken(token: string | undefined) {
  if (!token) return false;
  try {
    await jwtVerify(token, secret());
    return true;
  } catch {
    return false;
  }
}

export async function requireAdmin() {
  const jar = await cookies();
  const ok = await isAdminToken(jar.get(COOKIE)?.value);
  if (!ok) throw new Error("Não autorizado");
}

export async function isLoggedIn() {
  const jar = await cookies();
  return isAdminToken(jar.get(COOKIE)?.value);
}

export { COOKIE as ADMIN_COOKIE };
