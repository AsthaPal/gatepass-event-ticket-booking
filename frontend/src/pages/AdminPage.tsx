import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EventForm } from "../components/EventForm";
import { Icon } from "../components/Icon";
import { Empty, ErrorNote, Loading } from "../components/States";
import { api, ApiError } from "../lib/api";
import { formatDateLong, formatPrice, formatTime, hasStarted } from "../lib/format";
import type { EventFormValues, EventItem } from "../lib/types";

type Panel = { kind: "closed" } | { kind: "new" } | { kind: "edit"; event: EventItem };

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>({ kind: "closed" });
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents((await api.listEvents(true)).events);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load events");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const upsert = (event: EventItem) =>
    setEvents((list) => {
      const rest = (list ?? []).filter((e) => e.id !== event.id);
      return [...rest, event].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    });

  async function save(values: EventFormValues) {
    if (panel.kind === "edit") {
      const { event } = await api.updateEvent(panel.event.id, values);
      upsert(event);
      setNotice(`Saved changes to ${event.name}.`);
    } else {
      const { event } = await api.createEvent(values);
      upsert(event);
      setNotice(`Added ${event.name}.`);
    }
    setPanel({ kind: "closed" });
  }

  return (
    <>
      <div className="enter flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono text-lime">Admin</p>
          <h1 className="mt-3 font-display text-[clamp(3.5rem,9vw,6.5rem)] font-extrabold uppercase leading-[0.85] tracking-tight">Manage events</h1>
        </div>
        {panel.kind === "closed" && (
          <button type="button" className="btn btn-primary" onClick={() => setPanel({ kind: "new" })}>
            <Icon name="plus" />
            Add an event
          </button>
        )}
      </div>

      {notice && (
        <p role="status" className="mt-6 rounded-[10px] border border-lime/30 bg-lime-wash px-4 py-3 text-sm text-lime">
          {notice}
        </p>
      )}

      {panel.kind !== "closed" && (
        <section aria-labelledby="panel-heading" className="mt-8 rounded-[var(--radius-card)] border border-line border-t-4 border-t-lime bg-surface p-5 sm:p-8">
          <h2 id="panel-heading" className="mb-6 font-display text-4xl font-bold uppercase leading-none">
            {panel.kind === "edit" ? `Edit ${panel.event.name}` : "New event"}
          </h2>
          <EventForm
            key={panel.kind === "edit" ? panel.event.id : "new"}
            initial={panel.kind === "edit" ? panel.event : undefined}
            onSubmit={save}
            onCancel={() => setPanel({ kind: "closed" })}
          />
        </section>
      )}

      <section aria-label="All events" className="mt-10">
        {error ? (
          <ErrorNote message={error} onRetry={load} />
        ) : events === null ? (
          <Loading label="Loading events" />
        ) : events.length === 0 ? (
          <Empty title="No events yet">Use “Add an event” to put the first one on sale.</Empty>
        ) : (
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            <div aria-hidden="true" className="label-mono hidden grid-cols-[1fr_7rem_7rem_15rem] gap-6 border-b border-line px-5 py-3 text-ink-faint md:grid">
              <span>Event</span>
              <span>Seats left</span>
              <span>Price</span>
              <span>Actions</span>
            </div>
          <ul>
            {events.map((event) => (
              <AdminRow
                key={event.id}
                event={event}
                onEdit={() => {
                  setNotice(null);
                  setPanel({ kind: "edit", event });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onChanged={(e) => {
                  upsert(e);
                  setNotice(`${e.name} now has ${e.seatsAvailable} seats.`);
                }}
                onDeleted={() => {
                  setEvents((list) => list?.filter((e) => e.id !== event.id) ?? null);
                  setNotice(`Deleted ${event.name}.`);
                }}
              />
            ))}
          </ul>
          </div>
        )}
      </section>
    </>
  );
}

function AdminRow({
  event,
  onEdit,
  onChanged,
  onDeleted,
}: {
  event: EventItem;
  onEdit: () => void;
  onChanged: (e: EventItem) => void;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<"idle" | "seats" | "delete">("idle");
  const [seats, setSeats] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const past = hasStarted(event);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setMode("idle");
      setSeats("");
    } catch (err) {
      setError(err instanceof ApiError ? Object.values(err.details).flat()[0] ?? err.message : "That didn't work");
    } finally {
      setBusy(false);
    }
  }

  const submitSeats = (e: FormEvent) => {
    e.preventDefault();
    run(async () => onChanged((await api.addSeats(event.id, Number(seats))).event));
  };

  return (
    <li className="grid gap-3 border-b border-line px-5 py-4 transition-colors last:border-b-0 hover:bg-raised/50 md:grid-cols-[1fr_7rem_7rem_15rem] md:items-center md:gap-6">
      <div className="min-w-0">
        <p className="label-mono text-ink-faint">
          {event.code} · {event.category}
          {past && <span className="ml-2 rounded-full border border-line-strong px-2 py-0.5">past</span>}
        </p>
        <p className="mt-1 font-semibold tracking-tight">{event.name}</p>
        <p className="text-sm text-ink-soft">
          {formatDateLong(event.startsAt)}, {formatTime(event.startsAt)} · {event.venue}
        </p>
      </div>
      <p className="text-sm">
        <span className={`font-display text-2xl font-bold ${event.seatsAvailable === 0 ? "text-coral" : ""}`}>{event.seatsAvailable}</span>
        <span className="text-ink-faint md:hidden"> seats</span>
      </p>
      <p className="font-mono text-sm">{formatPrice(event.price)}</p>

      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" className="btn btn-ghost min-h-10 px-3 text-sm" onClick={onEdit} disabled={past} aria-label={`Edit ${event.name}`}>
          Edit
        </button>
        <button type="button" className="btn btn-ghost min-h-10 px-3 text-sm" onClick={() => setMode("seats")} aria-label={`Add seats to ${event.name}`}>
          Add seats
        </button>
        <button type="button" className="btn btn-danger min-h-10 px-3 text-sm" onClick={() => setMode("delete")} aria-label={`Delete ${event.name}`}>
          Delete
        </button>
      </div>

      {mode === "seats" && (
        <form onSubmit={submitSeats} className="flex flex-wrap items-end gap-3 md:col-span-4">
          <div>
            <label htmlFor={`seats-${event.id}`} className="mb-1.5 block text-sm text-ink-soft">
              Seats to add
            </label>
            <input
              id={`seats-${event.id}`}
              type="number"
              min={1}
              step={1}
              className="field w-32"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              autoFocus
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy || !seats}>
            {busy ? "Adding…" : "Add seats"}
          </button>
          <button type="button" className="link min-h-11 text-sm text-ink-soft" onClick={() => setMode("idle")}>
            Never mind
          </button>
        </form>
      )}

      {mode === "delete" && (
        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-coral/40 bg-coral-wash p-3 md:col-span-4">
          <p className="text-sm">Delete {event.name}? Its bookings are removed too. This can't be undone.</p>
          <button type="button" className="btn btn-danger min-h-10" disabled={busy} onClick={() => run(async () => { await api.deleteEvent(event.id); onDeleted(); })}>
            {busy ? "Deleting…" : "Delete event"}
          </button>
          <button type="button" className="link min-h-11 text-sm text-ink-soft" onClick={() => setMode("idle")}>
            Keep it
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-coral md:col-span-4">
          {error}
        </p>
      )}
    </li>
  );
}
