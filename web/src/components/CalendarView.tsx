import { Calendar, dateFnsLocalizer, type Event } from "react-big-calendar";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import type { Activity } from "@shared-tasks/shared";
import "react-big-calendar/lib/css/react-big-calendar.css";

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 0 }),
  getDay,
  locales: { "en-US": enUS },
});

interface Props {
  activities: Activity[];
  onSelectEvent?: (activity: Activity) => void;
}

interface CalendarEvent extends Event {
  activity: Activity;
}

export default function CalendarView({ activities, onSelectEvent }: Props) {
  const events: CalendarEvent[] = activities
    .filter((a) => a.date)
    .map((a) => ({
      title: a.completed ? `✓ ${a.title}` : a.title,
      start: new Date(a.date!),
      end: new Date(a.date!),
      allDay: true,
      activity: a,
    }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 min-h-[500px]">
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        style={{ height: 500 }}
        onSelectEvent={(event) => onSelectEvent?.(event.activity)}
        eventPropGetter={(event) => ({
          style: {
            backgroundColor: event.activity.completed ? "#16a34a" : "#6366f1",
            borderRadius: "6px",
            border: "none",
            fontSize: "12px",
            padding: "2px 6px",
          },
        })}
      />
    </div>
  );
}
