import { AppError } from "../errors.js";

/** Turns thrown errors into a consistent JSON error body. */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) },
    });
    return;
  }

  // body-parser marks bad JSON with type "entity.parse.failed".
  if (typeof err === "object" && err !== null && err.type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "BAD_JSON", message: "The request body is not valid JSON" } });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong on our side" } });
}

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "No such API route" } });
}
