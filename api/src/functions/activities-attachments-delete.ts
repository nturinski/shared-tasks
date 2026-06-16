import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { getDatabase } from "../services/registry.js";
import { attachmentIdParamSchema } from "@shared-tasks/shared";
import { errorResponse, UnauthorizedError, ValidationError, NotFoundError } from "../errors/index.js";

async function activitiesAttachmentsDelete(
  req: HttpRequest,
  _context: InvocationContext
): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const parsed = attachmentIdParamSchema.safeParse({
      id: req.params.id,
      attachmentId: req.params.attachmentId,
    });
    if (!parsed.success) {
      throw new ValidationError("Invalid identifiers", parsed.error.flatten());
    }

    const db = await getDatabase();
    const activity = await db.deleteAttachment(parsed.data.id, parsed.data.attachmentId);
    if (!activity) throw new NotFoundError("Activity not found");

    return {
      status: 200,
      jsonBody: { activity },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("activities-attachments-delete", {
  methods: ["DELETE"],
  authLevel: "anonymous",
  route: "activities/{id}/attachments/{attachmentId}",
  handler: activitiesAttachmentsDelete,
});
