import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { createCategorySchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError } from "../errors/index.js";

async function categoriesCreate(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const body = await req.json();
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid category", parsed.error.flatten());
    }

    const db = await getDatabase();
    const category = await db.createCategory(parsed.data.name, parsed.data.isOutdoor ?? false);
    return {
      status: 201,
      jsonBody: { category },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("categories-create", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "categories",
  handler: categoriesCreate,
});
