import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { errorResponse } from "../errors/index.js";

async function authSession(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    return {
      status: 200,
      jsonBody: { authenticated },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("auth-session", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "auth/session",
  handler: authSession,
});
