import { useState } from "react";
import { money } from "../lib/market.mjs";
import {
  stage,
  end,
  paid,
  payment,
  amount,
  plus,
  sum,
  metrics,
  capacity,
  slots,
  businessDate,
} from "../lib/operations.mjs";

const statuses = [
  "New",
  "Contacted",
  "Negotiating",
  "Converted",
  "Rejected",
  "Closed",
];
const stages = [
  "Pending",
  "Confirmed",
  "Scheduled",
  "Active",
  "Completed",
  "Cancelled",
];
function BookingForm({ go, run, data, date, params, dirty, source }) {
  const [start, setStart] = useState(
    source?.start_date >= date
      ? source.start_date
      : params.get("start") >= date
        ? params.get("start")
        : date,
  );
  const [selection, set] = useState(
    source
      ? Object.fromEntries(source.items.map((i) => [i.property_id, i.days]))
      : params.get("id")
        ? { [params.get("id")]: 15 }
        : {},
  );
  const rows = data.properties.filter((p) => p.status === "active");
  const items = rows
    .filter((p) => selection[p.id])
    .map((p) => ({
      id: p.id,
      days: selection[p.id],
      price: p.data.prices[selection[p.id]],
    }));
  const missing = items.length !== Object.keys(selection).length;
  function submit(e) {
    e.preventDefault();
    const { notes, ...customer } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    const confirmNow = e.nativeEvent.submitter.value === "confirm";
    if (confirmNow && !confirm("Reserve one slot on every included screen?"))
      return;
    run(
      "book",
      {
        customer,
        items,
        start,
        source: source?.id,
        notes,
        confirm: confirmNow,
      },
      (id) => go("bookings", { id }),
    );
  }
  return (
    <form onChange={() => (dirty.current = true)} onSubmit={submit}>
      <section className="admin-panel">
        <h2>{source ? "Convert enquiry " + source.id : "New booking"}</h2>
        <div className="pm-form">
          {Object.entries({
            name: "Contact name",
            phone: "Mobile (+91)",
            email: "Email",
            company: "Advertiser / company",
          }).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                defaultValue={source?.customer[k] || ""}
                name={k}
                type={k === "email" ? "email" : "text"}
                required={["name", "phone"].includes(k)}
                pattern={k === "phone" ? "[6-9][0-9]{9}" : undefined}
              />
            </label>
          ))}
          <label>
            Start date
            <input
              type="date"
              min={date}
              required
              value={start}
              onChange={(e) => e.target.value && setStart(e.target.value)}
            />
          </label>
          <label>
            Internal notes
            <textarea name="notes" defaultValue={source?.notes || ""} />
          </label>
        </div>
      </section>
      <section className="admin-panel">
        <h2>Campaign properties</h2>
        {missing && (
          <p role="alert">
            An enquiry property is unavailable. Resolve its status first.
          </p>
        )}
        {rows.map((p) => {
          const days = selection[p.id],
            until = plus(start, (days || 15) - 1);
          return (
            <div className="pm-tools pm-screen" key={p.id}>
              <label>
                {p.data.name} · {p.data.screens.length} screens
                <select
                  value={days || ""}
                  onChange={(e) => {
                    const s = { ...selection };
                    if (e.target.value) s[p.id] = Number(e.target.value);
                    else delete s[p.id];
                    set(s);
                  }}
                >
                  <option value="">Not selected</option>
                  {[15, 30].map((d) => (
                    <option key={d} value={d}>
                      {d} days · {money(p.data.prices[d])}
                    </option>
                  ))}
                </select>
              </label>
              {days && (
                <span>
                  Ends {until} · Compatible slots:{" "}
                  {capacity(slots(p, data.orders, start, until, date)) ??
                    "Unverified"}
                </span>
              )}
            </div>
          );
        })}
        <div className="pm-tools">
          <b>{money(sum(items, (i) => i.price))}</b>
          <button type="button" onClick={() => go("bookings")}>
            Cancel
          </button>
          <button value="pending" disabled={missing || !items.length}>
            Save pending
          </button>
          <button
            className="primary"
            value="confirm"
            disabled={missing || !items.length}
          >
            Confirm booking
          </button>
        </div>
      </section>
    </form>
  );
}

function Record({ o, run, go, date, data }) {
  const enquiry = o.kind === "enquiry",
    id = o.id,
    phone = "+91" + o.customer.phone;
  const linked = data.orders.find((b) => b.source === id);
  const [notes, setNotes] = useState(o.notes),
    [status, select] = useState(o.status);
  const [value, set] = useState("");
  const state = stage(o, date);
  const history = data.activity.filter((a) => a.target === id);
  return (
    <section className="admin-panel pm-record">
      <div className="pm-tools">
        <h2>
          {o.customer.name} · {state}
        </h2>
        <button onClick={() => go(enquiry ? "enquiries" : "bookings")}>
          Close details
        </button>
      </div>
      <p>
        {id} · Submitted {businessDate(o.created_at)} · {o.customer.company}{" "}
        {o.customer.email}
      </p>
      <p>
        <a href={"tel:" + phone}>{phone}</a> ·{" "}
        <a
          href={"https://wa.me/91" + o.customer.phone}
          rel="noreferrer"
          target="_blank"
        >
          WhatsApp
        </a>
      </p>
      <p>
        {enquiry ? "Preferred start" : "Start"} {o.start_date || "On request"} ·{" "}
        {sum(o.items, (i) => i.screens)} screens · {money(amount(o))}
      </p>
      {o.items.map((i) => (
        <div className="pm-screen" key={i.property_id}>
          <b>{i.name}</b> · {i.locality} · {i.days} days · {i.screens} screens ·{" "}
          {money(i.price)}
          {o.start_date && " · Through " + plus(o.start_date, i.days - 1)}
          <p>
            {o.slots
              .filter((r) => r.property_id === i.property_id)
              .map((r) => r.screen + " / slot " + r.slot)
              .join(" · ")}
          </p>
        </div>
      ))}
      <label>
        Internal notes
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {enquiry ? (
        <div className="pm-tools">
          <label>
            Status
            <select
              value={status}
              disabled={o.status === "Converted"}
              onChange={(e) => select(e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s} disabled={s === "Converted"}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <button onClick={() => run("enquiry", { id, notes, status })}>
            Save enquiry
          </button>
          <button
            onClick={() =>
              confirm("Change enquiry archive status?") &&
              run("enquiry", { id, notes, status, archived: !o.archived }, () =>
                go("enquiries"),
              )
            }
          >
            {o.archived ? "Restore" : "Archive"}
          </button>
          {linked ? (
            <button onClick={() => go("bookings", { id: linked.id })}>
              View booking
            </button>
          ) : (
            !o.archived &&
            !["Closed", "Rejected", "Converted"].includes(o.status) && (
              <button
                className="primary"
                onClick={() => go("bookings", { create: id })}
              >
                Convert to booking
              </button>
            )
          )}
        </div>
      ) : (
        <>
          <div className="pm-tools">
            <button onClick={() => run("notes", { id, notes })}>
              Save notes
            </button>
            {o.status === "Pending" && (
              <button
                className="primary"
                onClick={() =>
                  confirm("Confirm and allocate slots?") &&
                  run("confirm", { id })
                }
              >
                Confirm booking
              </button>
            )}
            {!["Completed", "Cancelled"].includes(state) && (
              <button
                onClick={() =>
                  confirm(
                    "Cancel this entire booking and release remaining slots?",
                  ) && run("cancel", { id })
                }
              >
                Cancel booking
              </button>
            )}
          </div>
          <h2>Payments · {payment(o)}</h2>
          <p>
            Agreed {money(amount(o))} · Received {money(paid(o))} · Outstanding{" "}
            {money(o.status === "Cancelled" ? 0 : amount(o) - paid(o))}
          </p>
          {o.payments.map((y) => (
            <p key={y.id}>
              {businessDate(y.created_at)} · {money(y.amount)}
            </p>
          ))}
          {state !== "Pending" && (
            <div className="pm-tools">
              <label>
                Amount received or refunded
                <input
                  type="number"
                  min=".01"
                  step=".01"
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              </label>
              {[1, -1].map((sign) => (
                <button
                  key={sign}
                  disabled={
                    !(Number(value) > 0) ||
                    (sign === 1 && state === "Cancelled")
                  }
                  onClick={() =>
                    confirm(
                      "Record " + money(sign * value) + " in payment history?",
                    ) &&
                    run("payment", { id, amount: sign * value }, () => set(""))
                  }
                >
                  {sign === 1 ? "Record payment" : "Record refund"}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <details>
        <summary>Recent activity</summary>
        {history.map((a) => (
          <p key={a.id}>
            {new Date(a.created_at).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            })}{" "}
            · {a.action} {a.event.status} {a.event.change}
          </p>
        ))}
      </details>
    </section>
  );
}

export function Orders(ctx) {
  const { section, data, params, go, date } = ctx;
  const booking = section === "bookings";
  const [q, query] = useState(""),
    [filter, choose] = useState(""),
    [archived, toggle] = useState(false);
  const [month, change] = useState(date.slice(0, 7));
  const create = params.get("create"),
    id = params.get("id");
  const find = (key) => data.orders.find((o) => o.id === key);
  if (booking && create) return <BookingForm {...ctx} source={find(create)} />;
  const list = data.orders.filter(
    (o) =>
      (booking
        ? o.kind === "booking"
        : o.kind === "enquiry" && o.archived === archived) &&
      (!filter || o.status === filter || stage(o, date) === filter) &&
      [o.id, ...Object.values(o.customer), ...o.items.map((i) => i.name)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <>
      {find(id) && <Record key={id} {...ctx} o={find(id)} />}
      <div className="pm-tools">
        <label>
          Search
          <input
            type="search"
            value={q}
            placeholder="Customer, property or ID"
            onChange={(e) => query(e.target.value)}
          />
        </label>
        <label>
          Status
          <select value={filter} onChange={(e) => choose(e.target.value)}>
            <option value="">All</option>
            {(booking ? stages : statuses).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {booking ? (
          <button
            className="primary"
            onClick={() => go("bookings", { create: "manual" })}
          >
            New booking
          </button>
        ) : (
          <button onClick={() => toggle(!archived)}>
            {archived ? "Show current" : "Archived enquiries"}
          </button>
        )}
      </div>
      {booking && (
        <details className="admin-panel">
          <summary>Booking calendar</summary>
          <input
            aria-label="Calendar month"
            type="month"
            value={month}
            onChange={(e) => e.target.value && change(e.target.value)}
          />
          <div className="pm-calendar">
            {Array.from({ length: 31 }, (_, i) => plus(month + "-01", i))
              .filter((d) => d.startsWith(month))
              .map((d) => (
                <div key={d}>
                  <b>
                    {d.slice(-2)}{" "}
                    {new Date(d).toLocaleDateString("en-IN", {
                      weekday: "short",
                      timeZone: "UTC",
                    })}
                  </b>
                  {list
                    .filter(
                      (o) =>
                        o.status === "Confirmed" &&
                        o.start_date <= d &&
                        end(o) >= d,
                    )
                    .map((o) => (
                      <button
                        key={o.id}
                        onClick={() => go(section, { id: o.id })}
                      >
                        {o.customer.name}
                      </button>
                    ))}
                </div>
              ))}
          </div>
        </details>
      )}
      {!list.length ? (
        <div className="admin-empty">No matching records</div>
      ) : (
        <div className="admin-tablewrap">
          <table className="admin-table">
            <thead>
              <tr>
                {[
                  "Customer",
                  "Submitted",
                  "Start",
                  "Properties",
                  "Amount",
                  "Status",
                  booking ? "Payment" : "Phone",
                  "",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id}>
                  <td data-label="Customer">
                    {o.customer.name}
                    <br />
                    {o.customer.company}
                  </td>
                  <td data-label="Submitted">{businessDate(o.created_at)}</td>
                  <td data-label="Start">{o.start_date || "—"}</td>
                  <td data-label="Properties">
                    {o.items.map((i) => i.name).join(", ")}
                  </td>
                  <td data-label="Amount">{money(amount(o))}</td>
                  <td data-label="Status">{stage(o, date)}</td>
                  <td data-label="Contact / payment">
                    {booking ? payment(o) : o.customer.phone}
                  </td>
                  <td data-label="Actions">
                    <button onClick={() => go(section, { id: o.id })}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
function Bars({ title, rows, format = String }) {
  const max = Math.max(1, ...rows.map((x) => x[1]));
  return (
    <section className="admin-panel">
      <h2>{title}</h2>
      {!rows.length && <p>No records in this period</p>}
      {rows.map(([name, value], i) => (
        <div className="pm-bar" key={i}>
          <span>{name}</span>
          <progress aria-label={name} max={max} value={value} />
          <b>{format(value)}</b>
        </div>
      ))}
    </section>
  );
}
export function Analytics({ date, data }) {
  const [from, start] = useState(date.slice(0, 8) + "01"),
    [to, finish] = useState(date);
  const {
    active,
    screens,
    enquiries,
    months,
    bars,
    screenBars,
    capacity,
    occupancy,
    received,
    due,
    value,
    running,
    upcoming,
  } = metrics(data, from, to, date);
  const props = data.properties.filter((x) => x.status !== "archived");
  const cards = {
    Properties: props.length,
    "Active properties": active.length,
    Residential: props.filter((x) => x.data.category === "Residential").length,
    Commercial: props.filter((x) => x.data.category === "Commercial").length,
    Screens: screens.length,
    "Operational screens": screens.filter((s) => s.status === "operational")
      .length,
    "Active campaigns": running,
    "Upcoming campaigns": upcoming,
    "New enquiries": enquiries.filter((o) => o.status === "New").length,
    "Free campaign slots": capacity ?? "Unverified",
    Occupancy: occupancy == null ? "—" : occupancy + "%",
    "Confirmed value": money(value),
    "Payments less refunds": money(received),
    Outstanding: money(due),
  };
  return (
    <>
      <div className="pm-tools">
        {Object.entries({
          Today: date,
          "Last 7 days": plus(date, -6),
          "Last 30 days": plus(date, -29),
          "This month": date.slice(0, 8) + "01",
        }).map(([k, v]) => (
          <button
            key={k}
            onClick={() => {
              start(v);
              finish(date);
            }}
          >
            {k}
          </button>
        ))}
        <label>
          From
          <input
            type="date"
            max={to}
            value={from}
            onChange={(e) =>
              e.target.value && e.target.value <= to && start(e.target.value)
            }
          />
        </label>
        <label>
          Through
          <input
            type="date"
            min={from}
            value={to}
            onChange={(e) => e.target.value >= from && finish(e.target.value)}
          />
        </label>
      </div>
      <p>
        Campaign totals include confirmed bookings overlapping the period.
        Payments use transaction dates. Screen occupancy uses reserved slot-days
        and the current operational roster.
      </p>
      <div className="pm-kpis">
        {Object.entries(cards).map(([label, n]) => (
          <section className="admin-panel" key={label}>
            {label}
            <strong>{n}</strong>
          </section>
        ))}
      </div>
      <div className="pm-roster">
        <Bars
          title="Booking value by start month"
          rows={Object.entries(months).sort()}
          format={money}
        />
        <Bars title="Property bookings · most booked first" rows={bars} />
        <Bars
          title="Screen occupancy"
          rows={screenBars}
          format={(n) => n + "%"}
        />
        <Bars
          title="Enquiry conversion"
          rows={[
            ["Submitted", enquiries.length],
            [
              "Converted",
              enquiries.filter((o) => o.status === "Converted").length,
            ],
          ]}
        />
      </div>
    </>
  );
}
