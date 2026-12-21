/**
 * Source of "now". Business rules depend on the current time (past events,
 * cancellation cut-off), so services receive a clock instead of calling
 * `new Date()` directly.
 */
export const systemClock = {
  now: () => new Date(),
};
