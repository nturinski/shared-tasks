import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { clearSessionCookie } from "../middleware/auth.js";

async function authLogout(_req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  return {
    status: 200,
    headers: {
      "Set-Cookie": clearSessionCookie(),
      "Content-Type": "application/json",
    },
    jsonBody: { success: true },
  };
}

app.http("auth-logout", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "auth/logout",
  handler: authLogout,
});
