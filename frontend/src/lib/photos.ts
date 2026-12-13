import type { Category } from "./types";

/**
 * Events don't carry their own images yet, so each category gets a stand-in
 * photograph from Unsplash. Swap these for the organisers' own pictures when
 * the API grows an image field.
 */
const PHOTOS: Record<Category, { id: string; alt: string }> = {
  concert: { id: "photo-1501281668745-f7f57925c3b4", alt: "A phone held up to film a concert stage lit pink and orange" },
  festival: { id: "photo-1533174072545-7a4b6ad7a6c3", alt: "Confetti falling over a festival crowd in front of a lit stage" },
  theatre: { id: "photo-1503095396549-807759245b35", alt: "Three performers in silhouette against a red stage curtain" },
  comedy: { id: "photo-1475721027785-f74eccf877e2", alt: "A microphone on a stand in a dim, busy bar" },
  conference: { id: "photo-1540575467063-178a50c2df87", alt: "An audience seated in rows listening to a talk" },
  sports: { id: "photo-1540747913346-19e32dc3e97e", alt: "A floodlit cricket stadium at dusk" },
  workshop: { id: "photo-1565193566173-7a0ee3dbe261", alt: "Three handmade ceramic vases on a grey shelf" },
  other: { id: "photo-1585699324551-f6c309eedeca", alt: "A small stage under blue light in front of a full audience" },
};

export const AUTH_PHOTO = {
  id: "photo-1459749411175-04bf5292ceea",
  alt: "A packed concert crowd with hands raised under amber stage lights",
};

export const photoUrl = (id: string, width: number) =>
  `https://images.unsplash.com/${id}?w=${width}&q=70&auto=format&fit=crop`;

export const categoryPhoto = (category: Category) => PHOTOS[category] ?? PHOTOS.other;
