import {
  businessDate,
  plus,
  slots,
  capacity,
  stage,
  end,
  metrics,
} from "./operations.mjs";

export const types = {
  contact: "Advertiser",
  partner: "Venue partner",
  support: "Creative support",
  enquiries: "Marketplace",
};
export const count = (rows, test) => rows?.filter(test).length;
const newest = (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at);
export function snapshot({ market, requests, posts }, today) {
  const properties = market?.properties.filter((p) => p.status !== "archived");
  const screens = properties?.flatMap((p) => p.data.screens);
  const campaigns = market?.orders.filter(
    (o) => o.kind === "booking" && o.status === "Confirmed",
  );
  const groups = properties
    ?.filter((p) => p.status === "active")
    .map((p) => slots(p, campaigns, today, today, today));
  const cells = groups?.flatMap((rows) => rows.flatMap((r) => r.cells));
  const limits = groups?.map(capacity);
  const available =
    limits && !limits.includes(null) ? limits.reduce((a, b) => a + b, 0) : null;
  const enquiries = [
    ...(requests || []).map((r) => ({ ...r, page: r.request_type })),
    ...(market?.orders || [])
      .filter((o) => o.kind === "enquiry")
      .map((o) => ({ ...o, name: o.customer.name, page: "enquiries" })),
  ].sort(newest);
  const events = enquiries
    .slice(0, 6)
    .map((r) => ({ ...r, title: types[r.page] + " enquiry · " + r.name }));
  for (const post of posts || [])
    if (post.published_at)
      events.push({
        title: "Published · " + post.title,
        created_at: post.published_at,
        page: "blog",
      });
  const prior = new Map();
  for (const a of [...(market?.activity || [])].reverse()) {
    let title,
      page = "bookings";
    if (a.action === "save") {
      const before = prior.get(a.target);
      const changed = a.event.screens?.some((s) =>
        before?.some((old) => old.code === s.code && old.status !== s.status),
      );
      prior.set(a.target, a.event.screens);
      title = changed ? "Screen status updated" : "Property saved";
      page = changed ? "property-screens" : "properties";
      const p = market.properties.find((p) => p.id === a.target);
      if (p) title += " · " + p.data.name;
    } else if (["book", "confirm", "cancel"].includes(a.action)) {
      title = {
        Confirmed: "Booking confirmed",
        Cancelled: "Booking cancelled",
        Pending: "Booking created",
      }[a.event.status];
      const order = market.orders.find((o) => o.id === a.target);
      if (title && order) title += " · " + order.customer.name;
    }
    if (title) events.push({ ...a, title, page });
  }
  const byStage = (name) => count(campaigns, (o) => stage(o, today) === name);
  return {
    properties,
    screens,
    enquiries,
    events: events.sort(newest).slice(0, 6),
    campaigns,
    active: byStage("Active"),
    upcoming: byStage("Scheduled"),
    completed: byStage("Completed"),
    expiring: count(
      campaigns,
      (o) => stage(o, today) === "Active" && end(o) < plus(today, 7),
    ),
    total: cells?.length,
    occupied: count(cells, (c) => c.status === "Booked"),
    available,
    unverified: count(screens, (s) => s.status === "unverified"),
  };
}

export function report(data, s, from, to, today) {
  const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
  const previous = plus(from, -days);
  const width = Math.ceil(days / 8);
  const tick = new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", timeZone: "UTC",
    ...(from.slice(0,4) !== to.slice(0,4) && {year:"numeric"})
  });
  const labelFor = date => tick.format(new Date(date));
  const buckets = Array.from({ length: Math.ceil(days / width) }, (_, i) => ({
    date: plus(from, i * width),
    income: 0,
    enquiries: 0,
  }));
  const income = [],
    inquiries = [];
  function collect(rows, key, value) {
    let current = 0,
      prior = 0,
      history = false;
    for (const row of rows) {
      const date = businessDate(row.created_at);
      if (date <= to && date >= from) {
        const amount = value(row);
        buckets[
          Math.floor((Date.parse(date) - Date.parse(from)) / 86400000 / width)
        ][key] += amount;
        current += amount;
      } else if (date >= previous && date < from) {
        prior += value(row);
        history = true;
      }
    }
    return { current, delta: history ? current - prior : null };
  }
  const leads =
    data.requests && data.market
      ? collect(s.enquiries, "enquiries", () => 1)
      : null;
  if (!data.market) return {};
  const payments = data.market.orders
    .filter((o) => o.kind === "booking")
    .flatMap((o) => o.payments);
  const revenue = collect(payments, "income", (p) =>
    Math.round(Number(p.amount) * 100),
  );
  const stats = metrics(
    {
      ...data.market,
      orders: data.market.orders.filter((o) => o.kind === "booking"),
    },
    from,
    to,
    today,
  );
  for (const b of buckets) {
    const last = plus(b.date, width - 1);
    const label = labelFor(b.date) + (width > 1 && b.date !== to ? " – " + labelFor(last > to ? to : last) : "");
    income.push([label, b.income / 100]);
    inquiries.push([label, b.enquiries]);
  }
  return {
    leads,
    revenue,
    income,
    inquiries,
    occupancy: stats.occupancy,
    performance: ["Active", "Scheduled", "Completed"].map((name) => [
      name,
      count(stats.bookings, (o) => stage(o, today) === name),
    ]),
  };
}
