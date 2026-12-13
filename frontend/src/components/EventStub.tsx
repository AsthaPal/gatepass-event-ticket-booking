import { bookingBlocker, categoryLabel, dateParts, formatPrice, formatTime, seatsLabel } from "../lib/format";
import { categoryPhoto, photoUrl } from "../lib/photos";
import type { EventItem } from "../lib/types";
import { Icon } from "./Icon";

interface EventStubProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  now?: Date;
}

const BLOCKED_LABEL = { "sold-out": "Sold out", started: "Already started" } as const;

/** One event as a poster card: photo with a date tab, details, then price and Book. */
export function EventStub({ event, onBook, now }: EventStubProps) {
  const { day, month, weekday } = dateParts(event.startsAt);
  const blocker = bookingBlocker(event, now);
  const fewLeft = event.seatsAvailable > 0 && event.seatsAvailable <= 10;
  const photo = categoryPhoto(event.category);

  return (
    <article
      aria-labelledby={`event-${event.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-line-strong motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-raised">
        <img
          src={photoUrl(photo.id, 720)}
          alt={photo.alt}
          loading="lazy"
          width={720}
          height={405}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100 ${
            blocker ? "grayscale" : ""
          }`}
        />
        <span className="label-mono absolute left-3 top-3 rounded-full bg-night/80 px-2.5 py-1 text-ink backdrop-blur-sm">
          {categoryLabel(event.category)}
        </span>
        <div className="absolute right-3 top-3 flex min-w-14 flex-col items-center rounded-[10px] bg-lime px-2 py-1.5 text-night">
          <span className="label-mono text-[0.62rem]">{weekday}</span>
          <span className="font-display text-3xl font-bold leading-none">{day}</span>
          <span className="label-mono text-[0.62rem]">{month}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="label-mono text-ink-faint">{event.code}</p>
        <h3 id={`event-${event.id}`} className="mt-1.5 text-xl font-semibold leading-snug tracking-tight">
          {event.name}
        </h3>
        <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
          <li className="flex items-start gap-2">
            <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
            {event.venue}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="clock" className="h-4 w-4 shrink-0 text-ink-faint" />
            {formatTime(event.startsAt)}
          </li>
        </ul>
        {event.description && <p className="mt-3 line-clamp-2 text-sm text-ink-faint">{event.description}</p>}

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-dashed border-line pt-4 [margin-top:max(1.25rem,auto)]">
          <div>
            <p className="font-display text-3xl font-bold leading-none">{formatPrice(event.price)}</p>
            <p className={`mt-1 flex items-center gap-1.5 text-sm ${fewLeft ? "font-medium text-coral" : "text-ink-faint"}`}>
              {fewLeft && <span className="inline-block h-1.5 w-1.5 rounded-full bg-coral" aria-hidden="true" />}
              {seatsLabel(event.seatsAvailable)}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={blocker !== null}
            onClick={() => onBook(event)}
            aria-label={blocker ? `${event.name}: ${BLOCKED_LABEL[blocker]}` : `Book tickets for ${event.name}`}
          >
            {blocker ? BLOCKED_LABEL[blocker] : "Book"}
            {!blocker && <Icon name="arrow" className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
