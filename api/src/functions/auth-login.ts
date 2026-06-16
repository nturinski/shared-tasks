import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { loadConfig } from "../services/config.js";
import { loginSchema } from "@shared-tasks/shared";
import { createSessionToken, sessionCookie } from "../middleware/auth.js";
import { errorResponse, ValidationError, UnauthorizedError } from "../errors/index.js";

async function authLogin(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid request", parsed.error.flatten());
    }

    const config = loadConfig();
    if (parsed.data.password !== config.appPassword) {
      throw new UnauthorizedError("Invalid password");
    }

    const token = await createSessionToken();
    return {
      status: 200,
      headers: {
        "Set-Cookie": sessionCookie(token),
        "Content-Type": "application/json",
      },
      jsonBody: { success: true, token },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("auth-login", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "auth/login",
  handler: authLogin,
});
