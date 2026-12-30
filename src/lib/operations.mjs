export const plus = (date, n) =>
  new Date(Date.parse(date + "T00:00:00Z") + 86400000 * n)
    .toISOString()
    .slice(0, 10);
export const sum = (rows, fn) => rows.reduce((a, r) => a + Number(fn(r)), 0);
export const amount = (o) => sum(o.items, (i) => i.price);
export const paid = (o) => sum(o.payments, (y) => y.amount);
export const payment = (o) =>
  paid(o) === 0
    ? o.payments.length
      ? "Refunded"
      : "Unpaid"
    : paid(o) >= amount(o)
      ? "Paid"
      : "Partially paid";
export const end = (o) =>
  plus(o.start_date, Math.max(...o.items.map((i) => i.days)) - 1);
export function stage(o, date) {
  if (o.status !== "Confirmed") return o.status;
  return date > end(o)
    ? "Completed"
    : o.start_date > date
      ? "Scheduled"
      : "Active";
}
export function slots(p, orders, from, to, date) {
  const matches = orders
    .filter((o) => o.kind === "booking" && o.start_date <= to)
    .flatMap((o) =>
      o.slots
        .filter((r) => r.property_id === p.id && r.lastDay && r.lastDay >= from)
        .map((r) => ({ ...r, o })),
    );
  return p.data.screens.map((s) => ({
    s,
    cells: Array.from({ length: 12 }, (_, idx) => {
      const n = idx + 1,
        bookings = matches
          .filter((r) => r.screen === s.code && r.slot === n)
          .map((r) => r.o);
      const status = bookings.length
        ? bookings.every((o) => o.start_date > date)
          ? "Upcoming"
          : "Booked"
        : s.status === "maintenance"
          ? "Maintenance"
          : s.status === "unverified"
            ? "Unverified"
            : s.status === "inactive" || s.blocked?.includes(n)
              ? "Blocked"
              : "Available";
      return { n, bookings, status };
    }),
  }));
}
export function capacity(rows) {
  if (!rows.length) return null;
  const min = Math.min(
    ...rows.map((r) => r.cells.filter((x) => x.status === "Available").length),
  );
  if (
    rows.some(
      (r) =>
        r.s.status !== "unverified" &&
        r.cells.every((x) => x.status !== "Available"),
    )
  )
    return 0;
  return rows.some((r) => r.s.status === "unverified") ? null : min;
}
export const businessDate = (v) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(v),
  );
export function metrics({ properties, orders }, from, to, date) {
  const inside = (v) => businessDate(v) >= from && businessDate(v) <= to;
  const confirmed = orders.filter((o) => o.status === "Confirmed");
  const bookings = confirmed.filter(
    (o) => o.start_date <= to && end(o) >= from,
  );
  const enquiries = orders.filter(
    (o) => o.kind === "enquiry" && inside(o.created_at),
  );
  const active = properties.filter((p) => p.status === "active");
  const screens = properties
    .filter((p) => p.status !== "archived")
    .flatMap((p) => p.data.screens);
  const roll = active.map((p) => capacity(slots(p, orders, from, to, date)));
  const bars = properties
    .map((p) => [
      p.data.name,
      bookings.filter((o) =>
        o.items.some(
          (i) => i.property_id === p.id && plus(o.start_date, i.days) > from,
        ),
      ).length,
    ])
    .sort((a, b) => b[1] - a[1]);
  const months = {};
  for (const o of bookings)
    if (o.start_date >= from) {
      const key = o.start_date.slice(0, 7);
      months[key] = (months[key] || 0) + amount(o);
    }
  // Occupancy is reserved slot-days over selected days, using the current operational roster.
  const days = 1 + (Date.parse(to) - Date.parse(from)) / 86400000;
  const screenBars = [];
  let capacityDays = 0,
    used = 0;
  for (const p of active)
    for (const s of p.data.screens.filter((s) => s.status === "operational")) {
      const possible = (12 - new Set(s.blocked || []).size) * days;
      let count = 0;
      for (const o of orders) {
        const until = o.slots.find(
          (r) => r.property_id === p.id && r.screen === s.code,
        )?.lastDay;
        if (!until) continue;
        count += Math.max(
          0,
          1 +
            (Math.min(Date.parse(to), Date.parse(until)) -
              Math.max(Date.parse(from), Date.parse(o.start_date))) /
              86400000,
        );
      }
      capacityDays += possible;
      used += count;
      if (possible)
        screenBars.push([
          p.data.name + " · " + s.code,
          Math.round((100 * count) / possible),
        ]);
    }
  return {
    screens,
    active,
    bookings,
    enquiries,
    months,
    bars,
    screenBars,
    capacity: roll.includes(null) ? null : sum(roll, (x) => x),
    occupancy: capacityDays
      ? Math.round((1000 * used) / capacityDays) / 10
      : null,
    received: sum(orders, (o) =>
      sum(
        o.payments.filter((y) => inside(y.created_at)),
        (y) => y.amount,
      ),
    ),
    due: sum(bookings, (o) => amount(o) - paid(o)),
    value: sum(bookings, amount),
    running: bookings.filter((o) => stage(o, date) === "Active").length,
    upcoming: bookings.filter((o) => stage(o, date) === "Scheduled").length,
  };
}
