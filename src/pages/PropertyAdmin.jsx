import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { admin, imageLinks, today } from "../lib/marketApi";
import { money } from "../lib/market.mjs";
import { slots, capacity, plus, stage } from "../lib/operations.mjs";
import PropertyEditor from "./PropertyEditor";
import { Orders, Analytics } from "./CampaignOperations";
import "../styles/property-admin.css";

export default function PropertyAdmin({
  section,
  title,
  Skeleton,
  ErrorPanel,
}) {
  const [params, set] = useSearchParams();
  const [data, load] = useState(null),
    [error, fail] = useState(null),
    [busy, wait] = useState(false),
    [notice, say] = useState("");
  const dirty = useRef(false);
  const date = today();
  const [from, start] = useState(date),
    [to, finish] = useState(plus(date, 14));
  async function refresh() {
    fail(null);
    const next = await admin("read");
    const links = await imageLinks(
      next.properties.flatMap((p) => p.data.photos),
    );
    load({ ...next, links });
  }
  useEffect(() => {
    refresh().catch(fail);
  }, []);
  useEffect(() => {
    const warn = (e) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const leave = (e) => {
      if (
        dirty.current &&
        e.target.closest(
          ".admin-sidebar button.admin-nav-item,.admin-sidebar a,.admin-mobile-logout",
        ) &&
        !confirm("Discard unsaved changes?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, []);
  function go(page, extra = {}) {
    if (dirty.current && !confirm("Discard unsaved changes?")) return;
    dirty.current = false;
    set({ page, ...extra });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function run(action, body, done) {
    if (busy) return;
    wait(true);
    say("");
    fail(null);
    try {
      const id = await admin(action, body);
      dirty.current = false;
      say("Changes saved");
      done?.(id);
      await refresh();
    } catch (e) {
      fail(e);
    } finally {
      wait(false);
    }
  }
  const edit = params.get("edit");
  const id = params.get("id");
  const props = data?.properties || [];
  const p = props.find((x) => x.id === id) || props[0];
  const range = (
    <div className="pm-tools">
      <label>
        From
        <input
          type="date"
          value={from}
          onChange={(e) => {
            if (e.target.value) {
              start(e.target.value);
              if (e.target.value > to) finish(plus(e.target.value, 14));
            }
          }}
        />
      </label>
      <label>
        Through
        <input
          type="date"
          value={to}
          min={from}
          onChange={(e) => {
            if (e.target.value >= from) finish(e.target.value);
          }}
        />
      </label>
    </div>
  );
  const ctx = { data, date, run, go, params, dirty, from, to, range };
  const selected = props.find((x) => x.id === edit);
  return (
    <div className="pm">
      <div className="admin-page-head">
        <div>
          <h1>
            {edit ? (edit === "new" ? "Add property" : "Edit property") : title}
          </h1>
          <p>{date} · Asia/Kolkata</p>
        </div>
        {!edit && (
          <div className="pm-tools">
            <button
              onClick={() =>
                refresh()
                  .then(() => say("Updated"))
                  .catch(fail)
              }
            >
              Refresh
            </button>
            {section === "properties" && (
              <button
                className="primary"
                onClick={() => go("properties", { edit: "new" })}
              >
                Add property
              </button>
            )}
          </div>
        )}
      </div>
      {error && (
        <ErrorPanel
          error={error}
          onRetry={!data ? () => refresh().catch(fail) : undefined}
        />
      )}
      {notice && (
        <p className="pm-success" role="status">
          {notice}
        </p>
      )}
      {busy && <p role="status">Saving…</p>}
      {!data ? (
        !error && <Skeleton />
      ) : (
        <fieldset disabled={busy}>
          {section === "properties" &&
            (edit ? (
              selected || edit === "new" ? (
                <PropertyEditor key={edit} {...ctx} property={selected} />
              ) : (
                <p>Property not found</p>
              )
            ) : (
              <PropertyTable {...ctx} />
            ))}
          {["property-screens", "slots"].includes(section) && (
            <>
              <div className="pm-tools">
                <label>
                  Property
                  <select
                    value={p?.id || ""}
                    onChange={(e) => go(section, { id: e.target.value })}
                  >
                    {props.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.data.name}
                      </option>
                    ))}
                  </select>
                </label>
                {range}
              </div>
              {p ? (
                <Inventory
                  screenMode={section === "property-screens"}
                  key={p.id}
                  {...ctx}
                  p={p}
                />
              ) : (
                <p>Add a property first.</p>
              )}
            </>
          )}
          {["enquiries", "bookings"].includes(section) && (
            <Orders {...ctx} section={section} />
          )}
          {section === "analytics" && <Analytics {...ctx} />}
        </fieldset>
      )}
    </div>
  );
}

function PropertyTable({ data, go, run, date, range, from, to }) {
  const [filters, set] = useState({}),
    [page, jump] = useState(0),
    [preview, show] = useState(null);
  const { q = "", category, location, status, sort = "Name" } = filters;
  const update = (k) => (e) => {
    set({ ...filters, [k]: e.target.value });
    jump(0);
  };
  const rank = (p) =>
    ({
      "15-day price": p.data.prices[15],
      "30-day price": p.data.prices[30],
      Screens: p.data.screens.length,
      Reach: p.data.dailyReach,
    })[sort];
  const list = data.properties
    .filter(
      ({ data: x, status: s }) =>
        (!status || status === s) &&
        (!category || x.category === category) &&
        (!location || x.locality === location) &&
        (x.name + " " + x.locality + " " + x.city)
          .toLowerCase()
          .includes(q.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === "Name"
        ? a.data.name.localeCompare(b.data.name)
        : rank(b) - rank(a),
    );
  const current = Math.min(page, Math.max(0, Math.ceil(list.length / 8) - 1));
  const options = {
    category: ["Residential", "Commercial"],
    location: [
      ...new Set(data.properties.map((p) => p.data.locality).filter(Boolean)),
    ],
    status: ["active", "inactive", "draft", "archived"],
    sort: ["Name", "Reach", "Screens", "15-day price", "30-day price"],
  };
  return (
    <>
      <div className="pm-tools">
        <label>
          Search
          <input
            type="search"
            value={q}
            onChange={update("q")}
            placeholder="Name or locality"
          />
        </label>
        {Object.entries(options).map(([key, opts]) => (
          <label key={key}>
            {key}
            <select value={filters[key] || ""} onChange={update(key)}>
              {key !== "sort" && <option value="">All</option>}
              {opts.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        {range}
      </div>
      {preview && (
        <section className="admin-panel">
          <button onClick={() => show(null)}>Close preview</button>
          <Preview d={preview} links={data.links} />
        </section>
      )}
      <div className="admin-tablewrap">
        <table className="admin-table">
          <thead>
            <tr>
              {[
                "Property",
                "Location",
                "Screens",
                "Reach / day",
                "15 days",
                "30 days",
                "Free slots",
                "Status",
                "Actions",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.slice(current * 8, current * 8 + 8).map((p) => {
              const { id, data: d, status } = p;
              function change(next) {
                if (!confirm(next + " · " + d.name + "?")) return;
                run(next === "Delete" ? "delete" : "save", {
                  id,
                  data: d,
                  status: next,
                  version: p.updated_at,
                });
              }
              return (
                <tr key={id}>
                  <td data-label="Property">
                    <div className="pm-name">
                      <img
                        alt=""
                        src={
                          data.links[d.photos[0]?.url] ||
                          "/brand/adsrow-logo-primary.png"
                        }
                      />
                      <div>
                        <b>{d.name}</b>
                        <br />
                        {d.category}
                      </div>
                    </div>
                  </td>
                  <td data-label="Location">
                    {d.locality}
                    <br />
                    {d.city}
                  </td>
                  <td data-label="Screens">{d.screens.length}</td>
                  <td data-label="Reach / day">{d.dailyReach}</td>
                  <td data-label="15 days">{money(d.prices[15] || 0)}</td>
                  <td data-label="30 days">{money(d.prices[30] || 0)}</td>
                  <td data-label="Free slots">
                    {status === "active"
                      ? (capacity(slots(p, data.orders, from, to, date)) ??
                        "Unverified")
                      : "—"}
                  </td>
                  <td data-label="Status">{status}</td>
                  <td data-label="Actions">
                    <div className="pm-tools">
                      <button onClick={() => go("properties", { edit: id })}>
                        Edit
                      </button>
                      <select
                        aria-label={"Actions for " + d.name}
                        value=""
                        onChange={(e) => {
                          const a = e.target.value;
                          if (a === "preview") {
                            show(d);
                            window.scrollTo(0, 0);
                          } else if (["slots", "property-screens"].includes(a))
                            go(a, { id });
                          else change(a);
                        }}
                      >
                        <option value="">Actions</option>
                        <option value="preview">Preview</option>
                        <option value="property-screens">Screens</option>
                        <option value="slots">Slots</option>
                        {status === "active" ? (
                          <option value="inactive">Deactivate</option>
                        ) : (
                          <option value="active">Activate</option>
                        )}
                        {status === "archived" ? (
                          <option>Delete</option>
                        ) : (
                          <option value="archived">Archive</option>
                        )}
                      </select>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="pm-tools">
        <span>
          {list.length} properties · Page {current + 1}
        </span>
        <button disabled={!current} onClick={() => jump(current - 1)}>
          Previous
        </button>
        <button
          disabled={(current + 1) * 8 >= list.length}
          onClick={() => jump(current + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}
export function Preview({ d, links }) {
  return (
    <div className="pm-preview">
      {links[d.photos[0]?.url] && (
        <img alt={d.photos[0].alt} src={links[d.photos[0].url]} />
      )}
      <div>
        <h2>{d.name}</h2>
        <p>
          {d.category} · {d.locality}, {d.city}
        </p>
        <p>{d.description}</p>
        <p>
          {d.screens.length} screens · {d.dailyReach} daily reach
        </p>
        <b>
          15 days {money(d.prices[15] || 0)} · 30 days{" "}
          {money(d.prices[30] || 0)}
        </b>
      </div>
    </div>
  );
}

function Inventory({ screenMode, data, p, go, run, date, from, to }) {
  const rows = slots(p, data.orders, from, to, date);
  const [selected, pick] = useState(null);
  const row = rows.find((x) => x.s.code === selected?.code),
    cell = row?.cells[selected?.n - 1];
  if (screenMode)
    return (
      <>
        <div className="pm-tools">
          <b>
            {rows.length} screens ·{" "}
            {rows.filter((x) => x.s.status === "operational").length}{" "}
            operational
          </b>
          <button
            className="primary"
            onClick={() => go("properties", { edit: p.id })}
          >
            Manage screens
          </button>
          <button onClick={() => go("slots", { id: p.id })}>
            Open slot grid
          </button>
        </div>
        <div className="pm-roster">
          {rows.map(({ s, cells }) => (
            <section key={s.code} className="admin-panel">
              <h2>{s.name || s.code}</h2>
              <p>Identifier · {s.code}</p>
              <p>
                {s.placement || "Placement not recorded"} ·{" "}
                {s.hours || "Hours not recorded"}
              </p>
              <p>
                {s.status === "operational"
                  ? cells.filter((c) => c.status === "Available").length +
                    " of 12 slots available"
                  : "Availability unconfirmed or blocked"}
              </p>
              <label>
                Screen status
                <select
                  value={s.status}
                  onChange={(e) => {
                    const status = e.target.value;
                    if (!confirm("Change " + s.code + " to " + status + "?"))
                      return;
                    run("save", {
                      id: p.id,
                      version: p.updated_at,
                      status: p.status,
                      data: {
                        ...p.data,
                        screens: p.data.screens.map((x) =>
                          x === s ? { ...x, status } : x,
                        ),
                      },
                    });
                  }}
                >
                  {["unverified", "operational", "maintenance", "inactive"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              </label>
            </section>
          ))}
        </div>
      </>
    );
  function block() {
    if (!confirm("Change this slot for all dates?")) return;
    const screens = p.data.screens.map((s) =>
      s !== row.s
        ? s
        : {
            ...s,
            blocked:
              cell.status === "Blocked"
                ? s.blocked.filter((x) => x !== cell.n)
                : [...(s.blocked || []), cell.n],
          },
    );
    run("save", {
      id: p.id,
      version: p.updated_at,
      status: p.status,
      data: { ...p.data, screens },
    });
  }
  return (
    <>
      <div className="pm-tools">
        <b>
          {capacity(rows) ?? "Unverified"} / 12 compatible slots · {p.status}
        </b>
        <button onClick={() => go("properties", { edit: p.id })}>
          Manage screens
        </button>
        <button
          className="primary"
          disabled={p.status !== "active"}
          onClick={() =>
            go("bookings", { create: "manual", id: p.id, start: from })
          }
        >
          New booking
        </button>
      </div>
      {cell && (
        <section className="admin-panel">
          <h2>
            {row.s.code} · Slot {cell.n} · {cell.status}
          </h2>
          {row.s.status === "operational" && !cell.bookings.length && (
            <button onClick={block}>
              {cell.status === "Blocked" ? "Unblock" : "Block"} slot
            </button>
          )}
          {cell.bookings.map((o) => (
            <div key={o.id}>
              {o.customer.company || o.customer.name} · {o.start_date} –{" "}
              {o.slots.find((r) => r.property_id === p.id)?.lastDay}{" "}
              <button onClick={() => go("bookings", { id: o.id })}>
                View booking
              </button>
              {o.status === "Confirmed" && stage(o, date) !== "Completed" && (
                <button
                  onClick={() =>
                    confirm(
                      "Cancel the entire booking across all properties?",
                    ) && run("cancel", { id: o.id })
                  }
                >
                  Cancel booking
                </button>
              )}
            </div>
          ))}
        </section>
      )}
      <div className="pm-roster">
        {rows.map(({ s, cells }) => (
          <section className="admin-panel" key={s.code}>
            <h2>
              {s.name || s.code} · {s.status}
            </h2>
            <p>
              {s.code} {s.placement} {s.hours}
            </p>
            <div className="pm-slots">
              {cells.map((c) => (
                <button
                  key={c.n}
                  data-state={c.status}
                  onClick={() => {
                    pick({ code: s.code, n: c.n });
                    window.scrollTo(0, 0);
                  }}
                >
                  <b>{String(c.n).padStart(2, "0")}</b>
                  {c.status}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
