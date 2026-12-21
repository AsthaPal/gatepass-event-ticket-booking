/**
 * Creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD and, if the
 * events table is empty, a handful of sample events dated from today onwards.
 * Safe to run more than once.
 */
import bcrypt from "bcryptjs";
import { config } from "./config.js";
import { openDatabase } from "./db/database.js";
import { EventRepository } from "./repositories/eventRepository.js";
import { UserRepository } from "./repositories/userRepository.js";
import { toPaise } from "./money.js";

const db = openDatabase(config.databaseFile);
const users = new UserRepository(db);
const events = new EventRepository(db);
const now = new Date();

const existing = users.findByEmail(config.adminEmail);
if (existing) {
  users.setRole(existing.id, "admin");
  console.log(`Admin already exists: ${config.adminEmail}`);
} else {
  users.create({
    name: "Box Office",
    email: config.adminEmail,
    passwordHash: bcrypt.hashSync(config.adminPassword, 10),
    role: "admin",
    createdAt: now.toISOString(),
  });
  console.log(`Created admin: ${config.adminEmail} / ${config.adminPassword}`);
}

/** A date `days` from today at the given IST time (UTC+05:30). */
const inDays = (days, hour, minute = 0) => {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour - 5, minute - 30, 0, 0);
  return d;
};

const samples = [
  {
    code: "JAZZ-MUM",
    name: "Monsoon Jazz Night",
    venue: "Blue Frog, Lower Parel, Mumbai",
    category: "concert",
    startsAt: inDays(6, 20),
    price: 799,
    seatsAvailable: 180,
    description: "Two long sets from a Mumbai jazz quartet. Doors open at 7:30 pm.",
  },
  {
    code: "RCT-GOA",
    name: "React India Meetup",
    venue: "Goa Marriott Resort, Panaji",
    category: "conference",
    startsAt: inDays(14, 10),
    price: 2499,
    seatsAvailable: 320,
    description: "A day of talks on React, tooling and accessibility, with lunch included.",
  },
  {
    code: "TUGHLAQ",
    name: "Tughlaq",
    venue: "Prithvi Theatre, Juhu",
    category: "theatre",
    startsAt: inDays(3, 19, 30),
    price: 450,
    seatsAvailable: 6,
    description: "Girish Karnad's play about the sultan who moved his capital, in Hindi.",
  },
  {
    code: "KAB-PNQ",
    name: "Pro Kabaddi: Puneri Paltan home game",
    venue: "Shree Shiv Chhatrapati Sports Complex, Pune",
    category: "sports",
    startsAt: inDays(10, 20),
    price: 350,
    seatsAvailable: 900,
    description: "Evening league fixture. Gates open one hour before the raid starts.",
  },
  {
    code: "OPEN-MIC",
    name: "Late Night Open Mic",
    venue: "The Habitat, Khar West",
    category: "comedy",
    startsAt: inDays(1, 21),
    price: 299,
    seatsAvailable: 0,
    description: "Ten new comics, five minutes each.",
  },
  {
    code: "POT-WKS",
    name: "Wheel Pottery for Beginners",
    venue: "Clay Station, Indiranagar, Bengaluru",
    category: "workshop",
    startsAt: inDays(8, 11),
    price: 1800,
    seatsAvailable: 12,
    description: "Three hours on the wheel. Clay, tools and firing of two pieces included.",
  },
  {
    code: "HORN-OK",
    name: "Hornbill Weekend Pass",
    venue: "Naga Heritage Village, Kisama",
    category: "festival",
    startsAt: inDays(21, 9),
    price: 1200,
    seatsAvailable: 450,
    description: "Entry for both days of the weekend, music stage included.",
  },
];

if (events.listAll().length === 0) {
  for (const e of samples) {
    events.create(
      {
        code: e.code,
        name: e.name,
        venue: e.venue,
        category: e.category,
        startsAt: e.startsAt.toISOString(),
        pricePaise: toPaise(e.price),
        seatsAvailable: e.seatsAvailable,
        description: e.description ?? "",
      },
      now.toISOString(),
    );
  }
  console.log(`Added ${samples.length} sample events.`);
} else {
  console.log("Events already present, sample events skipped.");
}
