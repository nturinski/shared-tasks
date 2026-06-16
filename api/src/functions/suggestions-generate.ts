import { app, HttpRequest, HttpResponseInit, InvocationContext, Timer } from "@azure/functions";
import { verifySession } from "../middleware/auth.js";
import { runSuggestionGeneration } from "../services/suggestions.js";
import { errorResponse, UnauthorizedError } from "../errors/index.js";

// Daily timer trigger (07:00 UTC) that refreshes the suggestions inbox.
async function suggestionsGenerateTimer(_timer: Timer, context: InvocationContext): Promise<void> {
  try {
    await runSuggestionGeneration(context);
  } catch (error) {
    context.error("Scheduled suggestion generation failed", error);
  }
}

app.timer("suggestions-generate-timer", {
  schedule: "0 0 7 * * *",
  handler: suggestionsGenerateTimer,
});

// Manual trigger for testing / on-demand refresh.
async function suggestionsGenerate(req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const authenticated = await verifySession(req);
    if (!authenticated) throw new UnauthorizedError();

    const count = await runSuggestionGeneration(context);
    return {
      status: 200,
      jsonBody: { success: true, count },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("suggestions-generate", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "suggestions/generate",
  handler: suggestionsGenerate,
});
