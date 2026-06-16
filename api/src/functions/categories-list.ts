import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { errorResponse, UnauthorizedError } from "../errors/index.js";

async function categoriesList(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const db = await getDatabase();
    const categories = await db.getCategories();
    return {
      status: 200,
      jsonBody: { categories },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("categories-list", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "categories",
  handler: categoriesList,
});
