import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { getDatabase } from "../services/registry.js";
import { loadConfig } from "../services/config.js";
import { errorResponse, UnauthorizedError } from "../errors/index.js";

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    // Try parsing as YYYY-MM-DD
    const parts = dateStr.split("-");
    return `${parts[0]}${parts[1]}${parts[2]}T000000Z`;
  }
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

async function calendarIcs(req: HttpRequest, _context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const token = req.query.get("token");
    const config = loadConfig();

    if (!token || token !== config.calendarFeedToken) {
      // Also check the DB token
      const db = await getDatabase();
      const dbToken = await db.getCalendarFeedToken();
      if (!token || token !== dbToken) {
        throw new UnauthorizedError("Invalid calendar feed token");
      }
    }

    const db = await getDatabase();
    const activities = await db.getDatedActivities();

    const events = activities.map((a) => {
      const title = a.completed ? `[Done] ${a.title}` : a.title;
      const dtStart = formatDate(a.date!);
      const description = [
        a.notes ? `Notes: ${a.notes}` : "",
        a.createdBy ? `Created by: ${a.createdBy}` : "",
        a.completed && a.completedBy ? `Completed by: ${a.completedBy}` : "",
      ]
        .filter(Boolean)
        .join("\\n");

      return [
        "BEGIN:VEVENT",
        `UID:${a.id}@shared-tasks`,
        `DTSTART;VALUE=DATE:${a.date!.replace(/-/g, "")}`,
        `SUMMARY:${escapeIcs(title)}`,
        description ? `DESCRIPTION:${escapeIcs(description)}` : "",
        `LAST-MODIFIED:${formatDate(a.updatedAt)}`,
        "END:VEVENT",
      ]
        .filter(Boolean)
        .join("\r\n");
    });

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Shared Tasks//Calendar Feed//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Shared Tasks",
      ...events,
      "END:VCALENDAR",
    ].join("\r\n");

    return {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": "attachment; filename=shared-tasks.ics",
      },
      body: icsContent,
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("calendar-ics", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "calendar.ics",
  handler: calendarIcs,
});
