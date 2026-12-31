import { useSyncExternalStore, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import {
  MapPin,
  LocateFixed,
  Search,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import {
  availability,
  compatibleSlots,
  includedScreens,
  adFormat,
  getPropertyPrice,
  money,
  discover,
  distance,
  durations,
  totals,
} from "../lib/market.mjs";
import CampaignEnquiry from "../components/CampaignEnquiry";
import { live } from "../lib/marketApi";
import "../styles/market.css";

function Photo({ p, eager = false }) {
  return p.images[0] ? (
    <img
      src={p.images[0]}
      alt={
        p.photos?.[0]?.alt ||
        p.name + " in " + p.locality + ", " + (p.city || "Vijayawada")
      }
      width="1200"
      height="900"
      loading={eager ? "eager" : "lazy"}
    />
  ) : (
    <div className="photo-empty">
      <img src="/brand/adsrow-logo-primary.png" alt="Adsrow" />
      Photo unavailable
    </div>
  );
}

function Add({ p, days }) {
  const { items, change, ready } = useCart();
  const selected = items.find((item) => item.p.id === p.id);
  return selected?.days === days ? (
    <Link className="button" to="/cart">
      Go to Cart
    </Link>
  ) : (
    <button
      className="button"
      disabled={!ready || compatibleSlots(p, null, days) === 0}
      onClick={() => change(p.id, days)}
    >
      {compatibleSlots(p, null, days) === 0
        ? "Fully booked"
        : selected
          ? "Update Cart"
          : "Add to Cart"}
    </button>
  );
}

function Facts({ p, days }) {
  return (
    <>
      <div className="market-stats">
        <div>
          <strong>{p.dailyReach}</strong>Est. daily reach
        </div>
        <div>
          <strong>{p.screenCount}</strong>Digital screens
        </div>
      </div>
      <div className="slots">
        Ad slots · {availability(p, null, days)}
        {p.capacity?.[days] != null ? " · starting today" : ""}
      </div>
    </>
  );
}

function PropertyCard({ p, origin, eager, days, onChange }) {
  const km = distance(p, origin);
  return (
    <article className="market-panel property-card">
      <Photo p={p} eager={eager} />
      <div className="card-body">
        <span className="market-type">{p.category}</span>
        <h2>{p.name}</h2>
        <div className="market-line">
          <MapPin size={16} />
          {p.locality}
          {Number.isFinite(km) && " · " + km.toFixed(1) + " km"}
        </div>
        <Facts days={days} p={p} />
        <Options
          values={durations}
          current={days}
          onChange={onChange}
          label={"Campaign duration for " + p.name}
        >
          {(d) => (
            <>
              {d} days
              <strong>{money(getPropertyPrice(p, d))}</strong>
            </>
          )}
        </Options>
        <div className="market-row card-actions">
          <Add p={p} days={days} />
        </div>
      </div>
    </article>
  );
}

function Options({ values, current, onChange, label, children }) {
  return (
    <div className="market-options" role="group" aria-label={label}>
      {values.map((value) => (
        <button
          key={value}
          aria-pressed={value === current}
          onClick={() => onChange(value)}
        >
          {children(value)}
        </button>
      ))}
    </div>
  );
}

// Static documents have no query string or history state during prerender.
const subscribe = () => () => {};
function useClientRender() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
function Listing() {
  const { catalog: properties, items } = useCart();
  const [search, setParams] = useSearchParams();
  const params = useClientRender() ? search : new URLSearchParams();
  const [origin, setOrigin] = useState(null);
  const [message, setMessage] = useState("");
  const {
    q = "",
    area = "",
    category = "",
    sort = "",
  } = Object.fromEntries(params);
  const days = params.get("days") === "30" ? 30 : 15;
  const [durationsById, setDurationsById] = useState({});
  const cartDays = new Map(items.map(({ p, days }) => [p.id, days]));
  const list = discover({ q, area, category, sort, days, origin }, properties);
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  }
  function near() {
    const fail = () =>
      setMessage("Location unavailable. Choose a locality instead.");
    if (!navigator.geolocation) return fail();
    setMessage("Checking location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!properties.some((p) => Number.isFinite(distance(p, coords))))
          return setMessage(
            "Distance sorting needs verified property coordinates. Choose a locality instead.",
          );
        setOrigin(coords);
        setMessage(
          "Nearest properties first. Locations without coordinates appear last.",
        );
      },
      fail,
      { timeout: 8000 },
    );
  }
  return (
    <>
      <div className="market-row">
        <h1>Advertising properties</h1>
        <span className="market-line">
          <MapPin size={18} />
          Vijayawada
        </span>
      </div>
      <div className="market-search">
        <label>
          <Search size={20} />
          <input
            type="search"
            aria-label="Search properties"
            placeholder="Property name or locality"
            value={q}
            onChange={(e) => update("q", e.target.value)}
          />
        </label>
        <select
          aria-label="Locality"
          value={area}
          onChange={(e) => {
            setMessage("");
            setOrigin(null);
            update("area", e.target.value);
          }}
        >
          <option value="">All localities</option>
          {[...new Set(properties.map((p) => p.locality))].sort().map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <button className="button button-outline" onClick={near}>
          <LocateFixed size={17} />
          Show Near Me
        </button>
      </div>
      <div role="status">{message}</div>
      <div className="market-row filters">
        <Options
          values={["", "Residential", "Commercial"]}
          current={category}
          onChange={(v) => update("category", v)}
          label="Category"
        >
          {(v) => v || "All properties"}
        </Options>
        <Options
          values={durations}
          current={days}
          onChange={(v) => {
            setDurationsById({});
            update("days", v);
          }}
          label="Campaign duration"
        >
          {(d) => d + " Days"}
        </Options>
        <select
          aria-label="Sort properties"
          value={origin ? "near" : sort}
          onChange={(e) => {
            setMessage("");
            setOrigin(null);
            update("sort", e.target.value);
          }}
        >
          {origin && <option value="near">Nearest first</option>}
          <option value="">Recommended</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
          <option value="reach">Highest Daily Reach</option>
          <option value="screens">Most Screens</option>
        </select>
      </div>
      <div className="market-row result-count">
        <span aria-live="polite">
          {list.length} {list.length === 1 ? "property" : "properties"}
        </span>
        <button
          className="text-link"
          onClick={() => {
            setOrigin(null);
            setMessage("");
            setDurationsById({});
            setParams({}, { replace: true });
          }}
        >
          Clear filters
        </button>
      </div>
      {list.length ? (
        <div className="market-grid property-listing-grid">
          {list.map((p, i) => (
            <PropertyCard
              key={p.id}
              p={p}
              eager={i < 3}
              origin={origin}
              days={durationsById[p.id] ?? (params.has("days") ? days : cartDays.get(p.id) ?? days)}
              onChange={(value) =>
                setDurationsById((prev) => ({ ...prev, [p.id]: value }))
              }
            />
          ))}
        </div>
      ) : (
        <p>No matching properties. Try another name or locality.</p>
      )}
    </>
  );
}

function CampaignCart() {
  const {
    items,
    change,
    clear,
    ready,
    changed,
    unavailable,
    acknowledge,
    status,
  } = useCart();
  const { reach, screens, amount } = totals(items);
  return (
    <>
      <div className="market-row">
        <h1>Campaign cart</h1>
        <Link className="text-link" to="/properties">
          Continue browsing →
        </Link>
      </div>
      {(changed || unavailable) && (
        <p role="status">
          {changed &&
            "Campaign prices have changed. Review the current amounts. "}
          {unavailable && "Unavailable properties were excluded. "}
          <button className="text-link" onClick={acknowledge}>
            Acknowledge
          </button>
        </p>
      )}
      {status === "error" ? (
        <p role="alert">Unable to verify prices. Please refresh.</p>
      ) : !ready ? (
        <p>Loading cart…</p>
      ) : !items.length ? (
        <p>
          Your cart is empty.{" "}
          <Link className="text-link" to="/properties">
            Explore Properties
          </Link>
        </p>
      ) : (
        <div className="market-split">
          <div>
            {items.map(({ p, days, price }) => (
              <article className="market-panel cart-item" key={p.id}>
                <Photo p={p} />
                <div>
                  <h2>{p.name}</h2>
                  {p.locality}
                  <p>
                    Included: {includedScreens(p)}
                    <br />
                    {adFormat(p)}· {p.dailyReach} est. daily reach
                  </p>
                  <div className="market-row">
                    <select
                      aria-label={"Duration for " + p.name}
                      value={days}
                      onChange={(e) => change(p.id, Number(e.target.value))}
                    >
                      {durations.map((d) => (
                        <option value={d} key={d}>
                          {d} Days
                        </option>
                      ))}
                    </select>
                    <strong>{money(price)}</strong>
                    <button className="text-link" onClick={() => change(p.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
            <button
              className="text-link"
              onClick={() => {
                if (window.confirm("Remove all properties from your cart?"))
                  clear();
              }}
            >
              Clear cart
            </button>
          </div>
          <aside className="market-panel market-buy summary">
            <h2>Campaign summary</h2>
            <p className="market-row">
              Properties <b>{items.length}</b>
            </p>
            <p className="market-row">
              Digital screens <b>{screens}</b>
            </p>
            <p className="market-row">
              Estimated daily reach <b>{reach.toLocaleString("en-IN")}</b>
            </p>
            <p>
              Audiences may overlap. Combined reach does not guarantee unique
              viewers.
            </p>
            <p className="market-row">
              Subtotal <b>{money(amount)}</b>
            </p>
            <p>
              GST and applicable taxes are extra. Adsrow will confirm them in
              your quote.
            </p>
            <div className="market-row">
              Estimated total before taxes <strong>{money(amount)}</strong>
            </div>
            <CampaignEnquiry
              className="button"
              key={JSON.stringify(items.map((x) => [x.p.id, x.days, x.price]))}
              items={items}
            >
              Proceed to Enquiry
            </CampaignEnquiry>
            <small>
              {live ? "WhatsApp is optional." : "Opens WhatsApp."} Your enquiry
              does not confirm a booking.
            </small>
          </aside>
        </div>
      )}
    </>
  );
}

export default function Marketplace() {
  const { status } = useCart();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const client = useClientRender();
  if (client && params.has("property") && /^\/properties\/?$/i.test(pathname)) {
    const next = new URLSearchParams(params);
    next.delete("property");
    return <Navigate replace to={{ pathname: "/properties/", search: next.toString() }} />;
  }
  if (status === "error" && !pathname.startsWith("/cart"))
    return (
      <p role="alert" className="container market">
        Unable to load the current catalog. Please refresh.
      </p>
    );
  return (
    <div className="container market">
      {/^\/cart\/?$/i.test(pathname) ? (
        <CampaignCart />
      ) : (
        <Listing />
      )}
    </div>
  );
}
