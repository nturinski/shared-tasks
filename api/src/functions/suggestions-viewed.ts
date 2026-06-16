import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { errorResponse, UnauthorizedError } from "../errors/index.js";

async function suggestionsViewed(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const db = await getDatabase();
    await db.markSuggestionsViewed();

    return {
      status: 200,
      jsonBody: { success: true },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("suggestions-viewed", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "suggestions/viewed",
  handler: suggestionsViewed,
});
