import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { parseNaturalLanguage } from "../services/ai.js";
import { parseActivitySchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError } from "../errors/index.js";

async function activitiesParse(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const body = await req.json();
    const parsed = parseActivitySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid text", parsed.error.flatten());
    }

    const db = await getDatabase();
    const buckets = (await db.getCategories()).map((c) => c.name);
    const result = await parseNaturalLanguage(parsed.data.text, buckets, new Date().toISOString());

    // Fall back to the raw text as the title when AI is unavailable.
    const responseBody = result ?? { title: parsed.data.text };

    return {
      status: 200,
      jsonBody: responseBody,
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("activities-parse", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "activities/parse",
  handler: activitiesParse,
});
