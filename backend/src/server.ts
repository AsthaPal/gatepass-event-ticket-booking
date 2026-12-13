import { createApp } from "./app.js";
import { systemClock } from "./clock.js";
import { config } from "./config.js";
import { openDatabase } from "./db/database.js";

const db = openDatabase(config.databaseFile);
const app = createApp({
  db,
  clock: systemClock,
  jwtSecret: config.jwtSecret,
  jwtExpiresIn: config.jwtExpiresIn,
  clientOrigin: config.clientOrigin,
});

app.listen(config.port, () => {
  console.log(`Gatepass API listening on http://localhost:${config.port}`);
});
