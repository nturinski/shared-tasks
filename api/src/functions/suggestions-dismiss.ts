import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { idParamSchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError, NotFoundError } from "../errors/index.js";

async function suggestionsDismiss(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const id = req.params.id;
    const idParsed = idParamSchema.safeParse({ id });
    if (!idParsed.success) {
      throw new ValidationError("Invalid suggestion ID", idParsed.error.flatten());
    }

    const db = await getDatabase();
    const suggestion = await db.updateSuggestionStatus(id!, "dismissed");
    if (!suggestion) throw new NotFoundError("Suggestion not found");

    return {
      status: 200,
      jsonBody: { success: true },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("suggestions-dismiss", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "suggestions/{id}/dismiss",
  handler: suggestionsDismiss,
});
