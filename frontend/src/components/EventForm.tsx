import { useState, type FormEvent } from "react";
import { ApiError } from "../lib/api";
import { categoryLabel, toLocalInput } from "../lib/format";
import { CATEGORIES, type Category, type EventFormValues, type EventItem } from "../lib/types";
import { Field } from "./Field";

interface EventFormProps {
  /** When given, the form edits this event; otherwise it creates a new one. */
  initial?: EventItem;
  onSubmit: (values: EventFormValues) => Promise<void>;
  onCancel: () => void;
}

interface Draft {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: string;
  seatsAvailable: string;
  description: string;
}

const blank: Draft = {
  code: "",
  name: "",
  venue: "",
  category: "concert",
  startsAt: "",
  price: "",
  seatsAvailable: "",
  description: "",
};

const fromEvent = (e: EventItem): Draft => ({
  code: e.code,
  name: e.name,
  venue: e.venue,
  category: e.category,
  startsAt: toLocalInput(e.startsAt),
  price: String(e.price),
  seatsAvailable: String(e.seatsAvailable),
  description: e.description,
});

export function EventForm({ initial, onSubmit, onCancel }: EventFormProps) {
  const [draft, setDraft] = useState<Draft>(initial ? fromEvent(initial) : blank);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof Draft) => (e: { target: { value: string } }) => {
    setDraft((d) => ({ ...d, [key]: e.target.value }));
    setErrors((errs) => ({ ...errs, [key]: [] }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const missing: Record<string, string[]> = {};
    (["code", "name", "venue", "startsAt", "price", "seatsAvailable"] as const).forEach((key) => {
      if (!draft[key].trim()) missing[key] = ["Required"];
    });
    if (Object.keys(missing).length) {
      setErrors(missing);
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        code: draft.code.trim(),
        name: draft.name.trim(),
        venue: draft.venue.trim(),
        category: draft.category,
        // datetime-local is local time without a zone; toISOString adds it.
        startsAt: new Date(draft.startsAt).toISOString(),
        price: Number(draft.price),
        seatsAvailable: Number(draft.seatsAvailable),
        description: draft.description.trim(),
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.details);
        setFormError(err.message);
      } else {
        setFormError("Could not save the event");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label={initial ? `Edit ${initial.name}` : "New event"} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <Field label="Code" value={draft.code} onChange={set("code")} errors={errors.code} hint="e.g. JAZZ-MUM"  />
        <Field label="Event name" value={draft.name} onChange={set("name")} errors={errors.name} />
      </div>
      <Field label="Venue" value={draft.venue} onChange={set("venue")} errors={errors.venue} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-ink-soft">
            Category
          </label>
          <select id="category" className="field" value={draft.category} onChange={set("category")}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </div>
        <Field label="Date and time" type="datetime-local" value={draft.startsAt} onChange={set("startsAt")} errors={errors.startsAt} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ticket price (₹)" type="number" min={0} step="0.01" value={draft.price} onChange={set("price")} errors={errors.price} />
        <Field label="Seats available" type="number" min={0} step={1} value={draft.seatsAvailable} onChange={set("seatsAvailable")} errors={errors.seatsAvailable} />
      </div>
      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-ink-soft">
          Description <span className="font-normal text-ink-faint">(optional)</span>
        </label>
        <textarea id="description" rows={3} className="field" value={draft.description} onChange={set("description")} />
      </div>

      {formError && (
        <p role="alert" className="rounded-[10px] border border-coral/40 bg-coral-wash px-3 py-2 text-sm">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap gap-3 pt-2">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : initial ? "Save changes" : "Add event"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Discard
        </button>
      </div>
    </form>
  );
}
