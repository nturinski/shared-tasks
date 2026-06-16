// Aggregated entry point for the Azure Functions app.
// Importing each module registers its HTTP function via `app.http(...)`.
// This single entry is bundled by esbuild into `dist/index.js` for a
// self-contained deployment (no node_modules required at runtime).
import "./functions/health.js";
import "./functions/auth-login.js";
import "./functions/auth-logout.js";
import "./functions/auth-session.js";
import "./functions/activities-list.js";
import "./functions/activities-create.js";
import "./functions/activities-update.js";
import "./functions/activities-delete.js";
import "./functions/activities-toggle.js";
import "./functions/activities-rate.js";
import "./functions/activities-categories.js";
import "./functions/activities-attachments-add.js";
import "./functions/activities-attachments-delete.js";
import "./functions/activities-parse.js";
import "./functions/categories-list.js";
import "./functions/categories-create.js";
import "./functions/categories-delete.js";
import "./functions/suggestions-list.js";
import "./functions/suggestions-viewed.js";
import "./functions/suggestions-accept.js";
import "./functions/suggestions-dismiss.js";
import "./functions/suggestions-generate.js";
import "./functions/calendar-ics.js";
