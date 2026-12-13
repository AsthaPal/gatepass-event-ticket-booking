/**
 * Prices travel through the API in rupees (e.g. 799.5) but are stored as
 * whole paise so totals never suffer from floating-point drift.
 */
export const toPaise = (rupees: number): number => Math.round(rupees * 100);

export const fromPaise = (paise: number): number => paise / 100;
