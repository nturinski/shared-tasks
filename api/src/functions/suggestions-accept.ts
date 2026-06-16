import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { idParamSchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError, NotFoundError } from "../errors/index.js";

interface AcceptBody {
  createdBy?: string | null;
}

async function suggestionsAccept(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const id = req.params.id;
    const idParsed = idParamSchema.safeParse({ id });
    if (!idParsed.success) {
      throw new ValidationError("Invalid suggestion ID", idParsed.error.flatten());
    }

    const body = (await req.json().catch(() => ({}))) as AcceptBody;

    const db = await getDatabase();
    const suggestion = await db.getSuggestion(id!);
    if (!suggestion || suggestion.status !== "pending") {
      throw new NotFoundError("Suggestion not found");
    }

    const activity = await db.createActivity({
      title: suggestion.title,
      notes: suggestion.notes,
      date: suggestion.suggestedDate,
      location: suggestion.location,
      windowStart: suggestion.windowStart,
      windowEnd: suggestion.windowEnd,
      categories: suggestion.categories,
      createdBy: body.createdBy ?? null,
    });
    await db.updateSuggestionStatus(id!, "accepted");

    return {
      status: 201,
      jsonBody: { activity },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("suggestions-accept", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "suggestions/{id}/accept",
  handler: suggestionsAccept,
});
