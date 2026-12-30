import { durations, getPropertyPrice } from "./market.mjs";

export function eligibleViewerPropertyIds(catalog, days) {
  const priced = (catalog || []).filter(
    (property) =>
      property?.isActive !== false &&
      durations.includes(days) &&
      Number.isFinite(getPropertyPrice(property, days)),
  );
  if (!priced.length) return new Set();
  const prices = priced.map((property) => getPropertyPrice(property, days));
  const lowest = Math.min(...prices);
  const highest = Math.max(...prices);
  return new Set(
    priced
      .filter((property) => {
        const price = getPropertyPrice(property, days);
        return price === lowest || price === highest;
      })
      .map((property) => property.id),
  );
}
