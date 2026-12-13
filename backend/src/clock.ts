/**
 * Source of "now". Business rules depend on the current time (past events,
 * cancellation cut-off), so services receive a Clock instead of calling
 * `new Date()` directly. Tests pass a fake clock they can move.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
