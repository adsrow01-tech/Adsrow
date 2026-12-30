import records from "./properties.json" with { type: "json" };
import { ADSROW_WHATSAPP_NUMBER } from "./contact.mjs";

export const placement = Object.freeze({
  slotsPerScreen: 12,
  adDurationSeconds: 10,
  maxSlotsPerCustomer: 1,
  allScreensIncluded: true,
});
export const rotationSeconds =
  placement.slotsPerScreen * placement.adDurationSeconds;
export const properties = records
  .filter((p) => p.isActive !== false)
  .map((p) => ({ ...p, ...placement }));
export const pathFor = (p) =>
  p.dynamic ? "/properties/?property=" + p.slug : "/properties/" + p.slug;
export const money = (value) =>
  "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const durations = [15, 30];
export function getPropertyPrice(property, duration) {
  if (!durations.includes(duration))
    throw new Error("Invalid campaign duration");
  return property.prices[duration];
}

export const includedScreens = (p) =>
  p.screenCount === 1 ? "1 screen" : "all " + p.screenCount + " screens";
export const adFormat = (p) => "1 slot · " + p.adDurationSeconds + "-second ad";

// A dated feed is keyed by ISO date, then stable screen ID. Require a verified
// booked count on each screen each day. The weakest day/screen limits capacity.
// An undated value is only valid as a separately verified property-wide status.
export function compatibleSlots(p, startDate, days) {
  const capacity = placement.slotsPerScreen;
  if (!startDate) {
    const count = p.capacity?.[days] ?? p.availableSlots;
    return Number.isInteger(count) && count >= 0 && count <= capacity
      ? count
      : null;
  }
  const date = new Date(startDate + "T00:00:00Z");
  if (
    !durations.includes(days) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== startDate ||
    !p.screenCount ||
    p.screenIds?.length !== p.screenCount ||
    new Set(p.screenIds).size !== p.screenCount
  )
    return null;
  let minimum = capacity;
  let complete = true;
  for (let day = 0; day < days; day++) {
    const counts = p.bookedSlotsByDate?.[date.toISOString().slice(0, 10)];
    for (const id of p.screenIds) {
      const booked = counts?.[id];
      if (!Number.isInteger(booked) || booked < 0 || booked > capacity)
        complete = false;
      else minimum = Math.min(minimum, capacity - booked);
    }
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return complete || minimum === 0 ? minimum : null;
}

export function availability(p, startDate, days) {
  const slots = compatibleSlots(p, startDate, days);
  if (slots === null) return "Availability on request";
  if (!slots) return "Fully booked";
  return slots + (slots === 1 ? " slot available" : " slots available");
}

export function cartItems(cart, catalog = properties) {
  return catalog
    .filter(
      (p) =>
        compatibleSlots(p, null, cart?.[p.id]) !== 0 &&
        durations.includes(cart?.[p.id]),
    )
    .map((p) => ({
      p,
      days: cart[p.id],
      price: getPropertyPrice(p, cart[p.id]),
    }));
}

export function totals(items) {
  return items.reduce(
    (sum, { p, price }) => ({
      reach: sum.reach + p.dailyReach,
      screens: sum.screens + p.screenCount,
      amount: sum.amount + price,
    }),
    { reach: 0, screens: 0, amount: 0 },
  );
}

export function enquiry(items) {
  const { reach, screens, amount } = totals(items);
  const message = [
    "Hello Adsrow, please confirm availability and quote for these locations:",
    ...items.map(({ p, days, price }) =>
      [
        p.name,
        p.locality,
        includedScreens(p),
        adFormat(p),
        days + " days",
        money(price),
      ].join(" · "),
    ),
    screens +
      " screens · Estimated daily reach: " +
      reach +
      " (audiences may overlap)",
    "Campaign estimate before taxes: " + money(amount),
  ].join("\n");
  return (
    "https://wa.me/" +
    ADSROW_WHATSAPP_NUMBER +
    "?text=" +
    encodeURIComponent(message)
  );
}

export function distance(p, origin) {
  if (!origin || !Number.isFinite(p.latitude) || !Number.isFinite(p.longitude))
    return Infinity;
  const rad = Math.PI / 180;
  const a =
    Math.sin(((p.latitude - origin.latitude) * rad) / 2) ** 2 +
    Math.cos(p.latitude * rad) *
      Math.cos(origin.latitude * rad) *
      Math.sin(((p.longitude - origin.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(a, 1)));
}

export function discover(
  { q = "", area, category, sort, days, origin },
  catalog = properties,
) {
  const score = (p) => {
    if (origin) return distance(p, origin);
    switch (sort) {
      case "low":
        return getPropertyPrice(p, days);
      case "high":
        return -getPropertyPrice(p, days);
      case "reach":
        return -p.dailyReach;
      case "screens":
        return -p.screenCount;
      default:
        return 0;
    }
  };
  return catalog
    .filter(
      (p) =>
        (!area || area === p.locality) &&
        (!category || category === p.category) &&
        (p.name + " " + p.locality)
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => score(a) - score(b));
}
