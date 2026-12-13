import { z } from "zod";
import { EVENT_CATEGORIES } from "./domain.js";
import { ValidationError } from "./errors.js";

/**
 * Parses untrusted input with a zod schema. On failure throws a
 * ValidationError whose `details` maps each field to its messages, which the
 * frontend shows next to the matching form field.
 */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const details: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.length ? issue.path.join(".") : "_";
    (details[field] ??= []).push(issue.message);
  }
  throw new ValidationError("Some fields need attention", details);
}

const hasAtMostTwoDecimals = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

const isoDate = z.iso
  .datetime({ offset: true, message: "Use an ISO date and time, e.g. 2027-02-01T19:30:00+05:30" })
  .transform((value) => new Date(value));

const price = z
  .number({ message: "Price must be a number" })
  .min(0, "Price cannot be negative")
  .max(1_000_000, "Price looks too high")
  .refine(hasAtMostTwoDecimals, "Price can have at most two decimal places");

const wholeNumber = (label: string, min: number) =>
  z
    .number({ message: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`)
    .max(1_000_000, `${label} looks too high`);

const text = (label: string, max: number) =>
  z.string({ message: `${label} is required` }).trim().min(2, `${label} needs at least 2 characters`).max(max);

export const idParam = z.coerce
  .number({ message: "Id must be a number" })
  .int("Id must be a whole number")
  .positive("Id must be positive");

export const registerSchema = z.object({
  name: text("Name", 80),
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z
    .string({ message: "Password is required" })
    .min(8, "Password needs at least 8 characters")
    .max(72, "Password can be at most 72 characters"),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z.string({ message: "Password is required" }).min(1, "Password is required"),
});

const eventFields = {
  code: z
    .string({ message: "Event code is required" })
    .trim()
    .regex(/^[A-Za-z0-9-]{3,20}$/, "Use 3 to 20 letters, numbers or dashes")
    .transform((c) => c.toUpperCase()),
  name: text("Name", 120),
  venue: text("Venue", 160),
  category: z.enum(EVENT_CATEGORIES, { message: `Pick one of: ${EVENT_CATEGORIES.join(", ")}` }),
  startsAt: isoDate,
  price,
  seatsAvailable: wholeNumber("Seats", 0),
  description: z.string().trim().max(1000, "Keep the description under 1000 characters").optional(),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Send at least one field to update");

export const addSeatsSchema = z.object({ seats: wholeNumber("Seats", 1) });

export const bookSchema = z.object({ tickets: wholeNumber("Tickets", 1) });

const optionalText = z.string().trim().max(120).optional().transform((v) => v || undefined);
const optionalNumber = (label: string) =>
  z.coerce.number({ message: `${label} must be a number` }).min(0, `${label} cannot be negative`).optional();

export const searchSchema = z
  .object({
    q: optionalText,
    name: optionalText,
    venue: optionalText,
    category: z.enum(EVENT_CATEGORIES, { message: `Pick one of: ${EVENT_CATEGORIES.join(", ")}` }).optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    minPrice: optionalNumber("Minimum price"),
    maxPrice: optionalNumber("Maximum price"),
  })
  .superRefine((value, ctx) => {
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
      ctx.addIssue({ code: "custom", path: ["maxPrice"], message: "Maximum price must be at least the minimum" });
    }
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({ code: "custom", path: ["to"], message: "End date must be after the start date" });
    }
  });
