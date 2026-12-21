import fs from "node:fs";

// Load backend/.env when present (Node 20.12+ has process.loadEnvFile built in).
if (fs.existsSync(".env")) process.loadEnvFile(".env");

const isProduction = process.env.NODE_ENV === "production";

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be set in production");
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  databaseFile: process.env.DATABASE_FILE ?? "./data/gatepass.db",
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  adminEmail: (process.env.ADMIN_EMAIL ?? "admin@gatepass.local").toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD ?? "Admin@12345",
};
