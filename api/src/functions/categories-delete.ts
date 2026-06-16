import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { idParamSchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError, NotFoundError } from "../errors/index.js";

async function categoriesDelete(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const id = req.params.id;
    const idParsed = idParamSchema.safeParse({ id });
    if (!idParsed.success) {
      throw new ValidationError("Invalid category ID", idParsed.error.flatten());
    }

    const db = await getDatabase();
    const deleted = await db.deleteCategory(id!);
    if (!deleted) throw new NotFoundError("Category not found");

    return {
      status: 200,
      jsonBody: { success: true },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("categories-delete", {
  methods: ["DELETE"],
  authLevel: "anonymous",
  route: "categories/{id}",
  handler: categoriesDelete,
});
