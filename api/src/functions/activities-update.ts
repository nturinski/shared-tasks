import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { categorizeAndLocate } from "../services/ai.js";
import { updateActivitySchema, idParamSchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError, NotFoundError } from "../errors/index.js";

async function activitiesUpdate(req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const id = req.params.id;
    const idParsed = idParamSchema.safeParse({ id });
    if (!idParsed.success) {
      throw new ValidationError("Invalid activity ID", idParsed.error.flatten());
    }

    const body = await req.json();
    const parsed = updateActivitySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid update data", parsed.error.flatten());
    }

    const db = await getDatabase();
    const data = { ...parsed.data };

    // Re-derive a location from the edited text when the title or notes
    // changed and the caller didn't explicitly set one. Non-fatal on failure.
    const textChanged = data.title !== undefined || data.notes !== undefined;
    if (textChanged && data.location === undefined) {
      try {
        const existing = await db.getActivity(id!);
        if (existing && !existing.location) {
          const ai = await categorizeAndLocate(
            data.title ?? existing.title,
            data.notes ?? existing.notes,
            []
          );
          if (ai.location) data.location = ai.location;
        }
      } catch (err) {
        context.warn("AI location extraction failed, continuing without it", err);
      }
    }

    const activity = await db.updateActivity(id!, data);
    if (!activity) throw new NotFoundError("Activity not found");

    return {
      status: 200,
      jsonBody: { activity },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("activities-update", {
  methods: ["PUT"],
  authLevel: "anonymous",
  route: "activities/{id}",
  handler: activitiesUpdate,
});
