import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { categorizeAndLocate } from "../services/ai.js";
import { createActivitySchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError } from "../errors/index.js";

async function activitiesCreate(req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const body = await req.json();
    const parsed = createActivitySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid activity data", parsed.error.flatten());
    }

    const db = await getDatabase();
    const data = { ...parsed.data };

    // AI enrichment: derive categories and location when the user didn't
    // supply them. Failures are non-fatal so creation always succeeds.
    const needsCategories = !data.categories || data.categories.length === 0;
    const needsLocation = data.location == null;
    if (needsCategories || needsLocation) {
      try {
        const buckets = (await db.getCategories()).map((c) => c.name);
        const ai = await categorizeAndLocate(data.title, data.notes ?? null, buckets);
        if (needsCategories && ai.categories.length > 0) data.categories = ai.categories;
        if (needsLocation && ai.location) data.location = ai.location;
      } catch (err) {
        context.warn("AI categorization failed, continuing without it", err);
      }
    }

    const activity = await db.createActivity(data);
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
