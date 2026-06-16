import { HttpRequest } from "@azure/functions";
import { SignJWT, jwtVerify } from "jose";
import { loadConfig } from "../services/config.js";

const COOKIE_NAME = "session_token";

export async function createSessionToken(): Promise<string> {
  const config = loadConfig();
  const secret = new TextEncoder().encode(config.sessionSecret);
  return new SignJWT({ authenticated: true })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d")
    .sign(secret);
}

export async function verifySession(req: HttpRequest): Promise<boolean> {
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [key, ...val] = c.trim().split("=");
      return [key, val.join("=")];
    })
  );

  const token = cookies[COOKIE_NAME];
  if (!token) return false;

  try {
    const config = loadConfig();
    const secret = new TextEncoder().encode(config.sessionSecret);
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

export function sessionCookie(token: string): string {
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${30 * 24 * 60 * 60}`;
}

export function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}
