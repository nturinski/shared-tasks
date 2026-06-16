import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { errorResponse, UnauthorizedError } from "../errors/index.js";

async function activitiesList(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const db = await getDatabase();
    const activities = await db.getActivities();
    return {
      status: 200,
      jsonBody: { activities },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("activities-list", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "activities",
  handler: activitiesList,
});
