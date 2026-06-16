import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { createActivitySchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError } from "../errors/index.js";

async function activitiesCreate(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const body = await req.json();
    const parsed = createActivitySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid activity data", parsed.error.flatten());
    }

    const db = await getDatabase();
    const activity = await db.createActivity(parsed.data);
    return {
      status: 201,
      jsonBody: { activity },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("activities-create", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "activities",
  handler: activitiesCreate,
});
