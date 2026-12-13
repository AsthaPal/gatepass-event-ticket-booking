import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
} from "react";

import { BookingDialog } from "../components/BookingDialog";
import { EventStub } from "../components/EventStub";
import { Icon } from "../components/Icon";
import { Empty, ErrorNote, Loading } from "../components/States";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import {
  bookingBlocker,
  categoryLabel,
  formatDateLong,
  formatPrice,
  formatTime,
} from "../lib/format";
import { categoryPhoto, photoUrl } from "../lib/photos";
import { CATEGORIES, type EventItem, type SearchFilters } from "../lib/types";

const EMPTY_FILTERS: SearchFilters = {
  q: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};

export function EventsPage() {
  const { user } = useAuth();

  const [draft, setDraft] = useState<SearchFilters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<SearchFilters>(EMPTY_FILTERS);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const load = useCallback(async (filters: SearchFilters) => {
    setError(null);

    try {
      const res = await api.searchEvents(filters);
      setEvents(res.events);
      setFieldErrors({});
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setFieldErrors(err.details);
        setFiltersOpen(true);
      } else {
        setError(
          err instanceof ApiError ? err.message : "Could not load events",
        );
      }
    }
  }, []);

  useEffect(() => {
    load(applied);
  }, [applied, load]);

  const set = (key: keyof SearchFilters) =>
    (e: { target: { value: string } }) => {
      setDraft((d) => ({ ...d, [key]: e.target.value }));
    };

  // Validate the price fields before applying filters.
  const submit = (e: FormEvent) => {
    e.preventDefault();

    const minPrice = draft.minPrice.trim();
    const maxPrice = draft.maxPrice.trim();

    // If one price is entered, the other price is compulsory.
    if ((minPrice && !maxPrice) || (!minPrice && maxPrice)) {
      window.alert(
        "Please fill in both Minimum Price and Maximum Price.",
      );
      return;
    }

    // Apply filters only after the required price fields are filled.
    setFieldErrors({});
    setApplied(draft);
  };

  const pickCategory = (category: SearchFilters["category"]) => {
    const next = { ...draft, category };

    setDraft(next);
    setApplied(next);
  };

  const clear = () => {
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setFieldErrors({});
  };

  const filtered = Object.values(applied).some(Boolean);

  const hasPriceFilter = Boolean(
    applied.minPrice && applied.maxPrice,
  );

  const nextUp = !filtered
    ? events?.find((e) => bookingBlocker(e) === null)
    : undefined;

  return (
    <>
      {/* Hero: greeting, page title and the next event you can still book. */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-end">
        <div className="enter">
          <p className="label-mono text-lime">
            Namaste, {user?.name.split(" ")[0]}
          </p>

          <h1 className="mt-3 font-display text-[clamp(4.5rem,13vw,9.5rem)] font-extrabold uppercase leading-[0.82] tracking-tight">
            What's on
          </h1>

          <p className="mt-5 max-w-md text-lg text-ink-soft">
            Gigs, plays, matches and meetups coming up. Pick your seats in
            two taps and cancel any time before the doors open.
          </p>
        </div>

        {nextUp && <NextUp event={nextUp} onBook={setSelected} />}
      </section>

      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
        {/* Filters: sidebar on desktop and expandable panel on phones. */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <form
            onSubmit={submit}
            role="search"
            aria-label="Search events"
            className="space-y-6"
          >
            <div>
              <label
                htmlFor="q"
                className="label-mono mb-2 block text-ink-faint"
              >
                Search
              </label>

              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
                />

                <input
                  id="q"
                  type="search"
                  className="field pl-10"
                  placeholder="Event, venue or code"
                  value={draft.q}
                  onChange={set("q")}
                />
              </div>

              <div className="mt-3 flex gap-2">
                <button type="submit" className="btn btn-primary flex-1">
                  Search
                </button>

                <button
                  type="button"
                  className="btn btn-ghost lg:hidden"
                  aria-expanded={filtersOpen}
                  aria-controls="more-filters"
                  onClick={() => setFiltersOpen((o) => !o)}
                >
                  <Icon name="sliders" /> Filters
                </button>
              </div>
            </div>

            {/* Category filters */}
            <fieldset className="min-w-0">
              <legend className="label-mono mb-2 text-ink-faint">
                Category
              </legend>

              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:overflow-visible">
                {(["", ...CATEGORIES] as const).map((c) => {
                  const active = (draft.category ?? "") === c;

                  return (
                    <button
                      key={c || "all"}
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickCategory(c)}
                      className={`min-h-10 shrink-0 rounded-full border px-3.5 text-sm transition-colors ${
                        active
                          ? "border-lime bg-lime font-medium text-night"
                          : "border-line text-ink-soft hover:border-line-strong hover:text-ink"
                      }`}
                    >
                      {c ? categoryLabel(c) : "Everything"}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Additional filters */}
            <div
              id="more-filters"
              className={`${filtersOpen ? "block" : "hidden"} space-y-6 lg:block`}
            >
              {/* Date filters */}
              <fieldset className="min-w-0">
                <legend className="label-mono mb-2 text-ink-faint">
                  Dates
                </legend>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
                  <FilterInput
                    label="From"
                    type="date"
                    value={draft.from}
                    onChange={set("from")}
                    errors={fieldErrors.from}
                  />

                  <FilterInput
                    label="To"
                    type="date"
                    value={draft.to}
                    onChange={set("to")}
                    errors={fieldErrors.to}
                  />
                </div>
              </fieldset>

              {/* Price filters */}
              <fieldset className="min-w-0">
                <legend className="label-mono mb-2 text-ink-faint">
                  Price
                </legend>

                <div className="grid grid-cols-2 gap-3">
                  <FilterInput
                    label="Min price (₹)"
                    type="number"
                    min={0}
                    value={draft.minPrice}
                    onChange={set("minPrice")}
                    errors={fieldErrors.minPrice}
                  />

                  <FilterInput
                    label="Max price (₹)"
                    type="number"
                    min={0}
                    value={draft.maxPrice}
                    onChange={set("maxPrice")}
                    errors={fieldErrors.maxPrice}
                  />
                </div>
              </fieldset>

              <button type="submit" className="btn btn-ghost w-full">
                Apply
              </button>
            </div>

            {filtered && (
              <button
                type="button"
                onClick={clear}
                className="link min-h-11 text-sm text-ink-soft"
              >
                Clear filters
              </button>
            )}
          </form>
        </aside>

        {/* Events list and empty states */}
        <section aria-label="Events" aria-live="polite">
          {error ? (
            <ErrorNote message={error} onRetry={() => load(applied)} />
          ) : events === null ? (
            <Loading label="Finding events" />
          ) : events.length === 0 ? (
            <Empty
              title={
                hasPriceFilter
                  ? "No events found in this price range"
                  : filtered
                    ? "Nothing matches those filters"
                    : "No upcoming events yet"
              }
            >
              {filtered ? (
                <button
                  type="button"
                  onClick={clear}
                  className="link text-ink"
                >
                  Show every upcoming event
                </button>
              ) : (
                "When an organiser adds an event it will show up here."
              )}
            </Empty>
          ) : (
            <>
              <p className="label-mono mb-4 text-ink-faint">
                {events.length} {events.length === 1 ? "event" : "events"}
                {filtered ? " match" : " coming up"}
              </p>

              <ol className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                {events.map((event) => (
                  <li key={event.id}>
                    <EventStub event={event} onBook={setSelected} />
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>

      {/* Booking dialog */}
      {selected && (
        <BookingDialog
          event={selected}
          onClose={() => setSelected(null)}
          onBooked={(booking) =>
            setEvents(
              (list) =>
                list?.map((e) =>
                  e.id === booking.eventId
                    ? {
                        ...e,
                        seatsAvailable: e.seatsAvailable - booking.tickets,
                      }
                    : e,
                ) ?? null,
            )
          }
        />
      )}
    </>
  );
}

/** The soonest event that can still be booked, shown large in the hero. */
function NextUp({
  event,
  onBook,
}: {
  event: EventItem;
  onBook: (e: EventItem) => void;
}) {
  const photo = categoryPhoto(event.category);

  return (
    <div className="enter-2 group relative isolate overflow-hidden rounded-[var(--radius-card)] border border-line">
      <img
        src={photoUrl(photo.id, 1000)}
        alt={photo.alt}
        width={1000}
        height={640}
        className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
      />

      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/70 to-night/10" />

      <div className="flex min-h-72 flex-col justify-end p-6">
        <p className="label-mono w-fit rounded-full bg-lime px-2.5 py-1 text-night">
          Next up
        </p>

        <p className="mt-3 font-display text-4xl font-bold uppercase leading-[0.95]">
          {event.name}
        </p>

        <p className="mt-1 text-sm text-ink-soft">
          {formatDateLong(event.startsAt)}, {formatTime(event.startsAt)} ·{" "}
          {event.venue}
        </p>

        <div className="mt-4 flex items-center gap-4">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onBook(event)}
            aria-label={`Next up: book ${event.name}`}
          >
            Book · {formatPrice(event.price)}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Reusable input component for date and price filters. */
function FilterInput({
  label,
  errors,
  ...input
}: {
  label: string;
  errors?: string[];
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = `filter-${label.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs text-ink-soft"
      >
        {label}
      </label>

      <input
        id={id}
        className="field px-2.5"
        aria-invalid={errors ? true : undefined}
        {...input}
      />

      {errors && (
        <p className="mt-1.5 text-xs text-coral">
          {errors.join(". ")}
        </p>
      )}
    </div>
  );
}