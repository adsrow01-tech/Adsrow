import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Monitor,
  Megaphone,
  IndianRupee,
  Inbox,
  ChartPie,
  RefreshCw,
  ArrowUpRight,
  CalendarDays,
  PenLine,
  ChevronRight,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { admin, today } from "../lib/marketApi";
import { money } from "../lib/market.mjs";
import { plus } from "../lib/operations.mjs";
import { snapshot, report, types, count } from "../lib/overview.mjs";
import "../styles/overview.css";

async function requests() {
  const rows = [];
  while (true) {
    const { data, error, count } = await supabase
      .from("requests")
      .select("id,name,request_type,created_at,status", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + 999);
    if (error || count == null || (!data.length && rows.length < count))
      throw Error();
    rows.push(...data);
    if (rows.length >= count) return rows;
  }
}
async function posts() {
  const { data, error } = await supabase
    .from("blog_posts")
    .select("title,published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(6);
  if (error) throw error;
  return data;
}
async function load() {
  const [market, leads, blog] = await Promise.allSettled([
    admin("read"),
    requests(),
    posts(),
  ]);
  return {
    market: market.value,
    requests: leads.value,
    posts: blog.value,
    date: today(),
    time: new Date().toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}
const show = (n) => (n == null ? "—" : n.toLocaleString("en-IN"));
const dateLabel = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
const url = (page) => "?page=" + page;
const shortcuts = [
  [Building2, "Add Property", "properties&edit=new"],
  [Monitor, "Add Screen", "property-screens"],
  [CalendarDays, "Manage Bookings", "bookings"],
  [Inbox, "View Enquiries", "enquiries"],
  [PenLine, "Create Blog Post", "blog"],
  [Megaphone, "Manage Campaigns", "bookings"],
];

function Panel({ title, note, children }) {
  return (
    <section className="ov-box">
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      {children}
    </section>
  );
}
function Kpi({ icon: Icon, title, value, note, page, delta, format = show }) {
  return (
    <Link className="ov-box ov-stat" to={url(page)}>
      <span>
        <Icon size={17} />
        {title}
        <ArrowUpRight size={14} />
      </span>
      <strong>{value == null ? "—" : format(value)}</strong>
      <small>{value == null ? "Unavailable" : note}</small>
      {delta != null && (
        <small>
          {delta > 0 ? "↑ +" : delta < 0 ? "↓ " : ""}
          {format(delta)} vs prior period
        </small>
      )}
    </Link>
  );
}
function Bars({
  rows,
  format = show,
  empty = "No records for this period",
  max,
}) {
  if (!rows) return <p className="ov-empty">Data unavailable</p>;
  const scale = max ?? Math.max(0, ...rows.map(([, n]) => Math.abs(n)));
  if (!scale) return <p className="ov-empty">{empty}</p>;
  return (
    <ul className="ov-bars">
      {rows.map(([label, n]) => (
        <li key={label}>
          <span>{label}</span>
          <i aria-hidden="true">
            <b
              style={{
                width: (Math.abs(n) * 100) / scale + "%",
                background: n < 0 ? "var(--ink)" : undefined,
              }}
            />
          </i>
          <strong>{format(n)}</strong>
        </li>
      ))}
    </ul>
  );
}
function Rows({ items }) {
  return items.map(([label, value, page]) => (
    <Link className="ov-row" key={label} to={url(page)}>
      {label}
      <strong>{show(value)}</strong>
      <ChevronRight size={14} />
    </Link>
  ));
}
function Body({ data, from, to }) {
  const { market, requests, date } = data;
  const s = useMemo(() => snapshot(data, date), [data, date]);
  const r = useMemo(
    () => report(data, s, from, to, date),
    [data, s, from, to, date],
  );
  const failed = [
    !market && "marketplace",
    !requests && "service requests",
    !data.posts && "blog",
  ].filter(Boolean);
  const complete = market && requests;
  const categories =
    s.properties &&
    ["Residential", "Commercial"].map((c) => [
      c,
      count(s.properties, (p) => p.data.category === c),
    ]);
  return (
    <>
      {failed.length > 0 && (
        <p className="ov-error" role="alert">
          Couldn’t load {failed.join(", ")}. Some results are unavailable.
          Refresh to retry.
        </p>
      )}
      <div className="ov-kpis">
        <Kpi
          title="Total Properties"
          icon={Building2}
          value={s.properties?.length}
          note="Excludes archived properties"
          page="properties"
        />
        <Kpi
          title="Total Screens"
          icon={Monitor}
          value={s.screens?.length}
          note={
            show(count(s.screens, (x) => x.status === "operational")) +
            " operational"
          }
          page="property-screens"
        />
        <Kpi
          title="Active Campaigns"
          icon={Megaphone}
          value={s.active}
          note="Running today"
          page="bookings"
        />
        <Kpi
          title="Total Revenue"
          icon={IndianRupee}
          value={r.revenue?.current}
          delta={r.revenue?.delta}
          format={(v) => money(v / 100)}
          note="Net receipts · selected period"
          page="analytics"
        />
        <Kpi
          title="New Enquiries"
          icon={Inbox}
          value={r.leads?.current}
          delta={r.leads?.delta}
          note="All channels · selected period"
          page="enquiries"
        />
        <Kpi
          title="Screen Occupancy"
          icon={ChartPie}
          value={r.occupancy}
          format={(n) => n + "%"}
          note="Slot-days · selected period"
          page="slots"
        />
      </div>
      <nav aria-label="Quick actions" className="ov-actions">
        {shortcuts.map(([Icon, label, page]) => (
          <Link key={label} to={url(page)}>
            <Icon size={15} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="ov-grid">
        <Panel
          title="Revenue overview"
          note="Booking payments less refunds · excludes estimates"
        >
          <Bars
            rows={r.income}
            format={money}
            empty="No net receipts in this period"
          />
        </Panel>
        <Panel
          title="Enquiry trends"
          note="Marketplace, advertisers, venues and creative support"
        >
          <Bars
            rows={complete ? r.inquiries : null}
            empty="No enquiries in this period"
          />
        </Panel>
        <Panel
          title="Campaign performance"
          note="Current stage of confirmed bookings overlapping the period"
        >
          <Bars
            rows={r.performance}
            empty="No confirmed campaigns in this period"
          />
        </Panel>
        <Panel
          title="Screen occupancy"
          note="Reserved slot-days on today’s operational screens"
        >
          <Bars
            rows={
              r.occupancy == null
                ? null
                : [
                    ["Reserved", r.occupancy],
                    ["Remaining", Number((100 - r.occupancy).toFixed(1))],
                  ]
            }
            format={(n) => n + "%"}
            max={100}
          />
        </Panel>
        <Panel
          title="Property distribution"
          note="Current portfolio · excludes archives"
        >
          <Bars rows={categories} empty="No properties yet" />
        </Panel>
        <Panel title="Action required" note="Pending requests and upcoming deadlines">
          <Rows
            items={[
              ...Object.keys(types)
                .filter((k) => k !== "enquiries")
                .map((k) => [
                  k === "contact" ? "Advertiser enquiries" : types[k] + " requests",
                  count(
                    requests,
                    (x) => x.request_type === k && x.status === "pending",
                  ),
                  k,
                ]),
              [
                "Marketplace enquiries",
                count(
                  market?.orders,
                  (o) =>
                    o.kind === "enquiry" && o.status === "New" && !o.archived,
                ),
                "enquiries",
              ],
              ["Ending within 7 days", s.expiring, "bookings"],
              ["Verify screens", s.unverified, "property-screens"],
            ]}
          />
        </Panel>
      </div>
      <Panel
        title="Recent enquiries"
        note="Latest submissions across all channels"
      >
        {s.enquiries.length ? (
          <div className="ov-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {[
                    "Customer",
                    "Enquiry type",
                    "Submitted",
                    "Status",
                    "Action",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.enquiries.slice(0, 5).map((x) => (
                  <tr key={x.page + x.id}>
                    <td>{x.name}</td>
                    <td>{types[x.page]}</td>
                    <td>{dateLabel(x.created_at)}</td>
                    <td>
                      <span className="ov-badge">
                        {x.status.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td>
                      <Link
                        aria-label={"View " + x.name + " in " + types[x.page]}
                        to={
                          url(x.page) +
                          (x.page === "enquiries" ? "&id=" + x.id : "")
                        }
                      >
                        View ↗
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>{complete ? "No enquiries yet" : "Enquiries unavailable"}</p>
        )}
      </Panel>
      <div className="ov-grid">
        <Panel
          title="Campaigns today"
          note="Expiring campaigns are included in active campaigns"
        >
          <Rows
            items={[
              ["Active", s.active],
              ["Upcoming", s.upcoming],
              ["Expiring within 7 days", s.expiring],
              ["Completed", s.completed],
            ].map((row) => [...row, "bookings"])}
          />
        </Panel>
        <Panel
          title="Inventory today"
          note="Active properties · availability requires compatible slots across screens"
        >
          <Rows
            items={[
              ["Total advertising slots", s.total, "slots"],
              ["Occupied screen slots", s.occupied, "slots"],
              [
                "Available property slots",
                market && s.available == null ? "Unverified" : s.available,
                "slots",
              ],
              [
                "Unverified screens · portfolio",
                s.unverified,
                "property-screens",
              ],
            ]}
          />
        </Panel>
      </div>
      <Panel title="Recent activity">
        {s.events.length ? (
          s.events.map((e, i) => (
            <Link className="ov-row" key={i} to={url(e.page)}>
              {e.title}
              <small>{dateLabel(e.created_at)}</small>
            </Link>
          ))
        ) : (
          <p>{failed.length ? "Activity unavailable" : "No activity yet"}</p>
        )}
      </Panel>
    </>
  );
}
export default function AdminOverview() {
  const [data, set] = useState(null),
    [revision, reload] = useState(0),
    [range, select] = useState("30");
  const date = data?.date ?? today();
  const [start, begin] = useState(() => plus(date, -29)),
    [finish, stop] = useState(date);
  const custom = range === "custom",
    from = custom ? start : plus(date, 1 - Number(range)),
    to = custom ? finish : date;
  useEffect(() => {
    let active = true;
    // Discard the first StrictMode mount before dispatching network reads.
    queueMicrotask(async () => {
      if (active) {
        const next = await load();
        if (active) set(next);
      }
    });
    return () => {
      active = false;
    };
  }, [revision]);
  return (
    <div className="ov">
      <header>
        <div>
          <h1>Dashboard Overview</h1>
          <p>Track sales, campaigns and advertising capacity.</p>
        </div>
        <div className="ov-tools">
          <select
            aria-label="Reporting period"
            value={range}
            onChange={(e) => select(e.target.value)}
          >
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                Last {n} days
              </option>
            ))}
            <option value="custom">Custom range</option>
          </select>
          <button
            disabled={!data}
            onClick={() => {
              set(null);
              reload((n) => n + 1);
            }}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </header>
      <div className="ov-meta">
        <span>
          {dateLabel(date)} ·{" "}
          {data ? "Last updated " + data.time + " IST" : "Updating…"}
        </span>
        {custom ? (
          <div className="ov-tools">
            <label>
              From{" "}
              <input
                type="date"
                min="0001-01-01"
                max={date}
                value={start}
                onChange={(e) => begin(e.target.value)}
              />
            </label>
            <label>
              Through{" "}
              <input
                type="date"
                max={date}
                min={start}
                value={finish}
                onChange={(e) => stop(e.target.value)}
              />
            </label>
          </div>
        ) : (
          <span>
            {dateLabel(from)} – {dateLabel(to)}
          </span>
        )}
      </div>
      {!data ? (
        <div className="ov-kpis" aria-busy="true" aria-label="Loading overview">
          {shortcuts.map(([, label]) => (
            <div key={label} className="ov-box ov-loading" />
          ))}
        </div>
      ) : !from || !to || from > to || to > date || from < "0001-01-01" ? (
        <p role="alert">Choose a valid date range ending today or earlier.</p>
      ) : (
        <Body data={data} from={from} to={to} />
      )}
    </div>
  );
}
