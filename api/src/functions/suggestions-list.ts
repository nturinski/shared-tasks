import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { errorResponse, UnauthorizedError } from "../errors/index.js";

async function suggestionsList(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const db = await getDatabase();
    const suggestions = await db.getSuggestions("pending");
    const unviewedCount = await db.countUnviewedPending();

    return {
      status: 200,
      jsonBody: { suggestions, unviewedCount },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("suggestions-list", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "suggestions",
  handler: suggestionsList,
});
