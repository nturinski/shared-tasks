import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { toggleActivitySchema, idParamSchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError, NotFoundError } from "../errors/index.js";

async function activitiesToggle(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const id = req.params.id;
    const idParsed = idParamSchema.safeParse({ id });
    if (!idParsed.success) {
      throw new ValidationError("Invalid activity ID", idParsed.error.flatten());
    }

    const body = await req.json().catch(() => ({}));
    const parsed = toggleActivitySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid toggle data", parsed.error.flatten());
    }

    const db = await getDatabase();
    const activity = await db.toggleActivity(id!, parsed.data.completedBy);
    if (!activity) throw new NotFoundError("Activity not found");

    return {
      status: 200,
      jsonBody: { activity },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("activities-toggle", {
  methods: ["PATCH"],
  authLevel: "anonymous",
  route: "activities/{id}/toggle",
  handler: activitiesToggle,
});
