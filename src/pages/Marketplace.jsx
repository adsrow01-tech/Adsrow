import { useSyncExternalStore, useEffect, useRef, useState } from "react";
import {
  Link,
  useParams,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import {
  MapPin,
  LocateFixed,
  Maximize2,
  ZoomIn,
  ZoomOut,
  X,
  Search,
} from "lucide-react";
import { useCart, useStored } from "../context/CartContext";
import {
  pathFor,
  availability,
  compatibleSlots,
  includedScreens,
  adFormat,
  rotationSeconds,
  getPropertyPrice,
  money,
  discover,
  distance,
  durations,
  totals,
} from "../lib/market.mjs";
import { canonicalUrl } from "../lib/canonicalUrl.mjs";
import CampaignEnquiry from "../components/CampaignEnquiry";
import PropertyViewerCount from "../components/PropertyViewerCount";
import { eligibleViewerPropertyIds } from "../lib/viewerEligibility";
import { live } from "../lib/marketApi";
import { applyMetadata } from "../lib/routeHead.mjs";
import NotFoundPage from "./NotFoundPage";
import "../styles/market.css";

function Photo({ p, index = 0, eager = false }) {
  return p.images[index] ? (
    <img
      src={p.images[index]}
      alt={
        p.photos?.[index]?.alt ||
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

function Cards({ list, days, origin, title, viewerEligibleIds }) {
  const location = useLocation();
  const Heading = title ? "h3" : "h2";
  if (!list.length) return null;
  return (
    <section>
      {title && <h2>{title}</h2>}
      <div className="market-grid">
        {list.map((p, i) => {
          const km = distance(p, origin);
          const destination = {
            to: pathFor(p),
            state: {
              days,
              back: title
                ? location.state?.back
                : location.pathname + location.search,
            },
          };
          return (
            <article key={p.id} className="market-panel property-card">
              <Photo p={p} eager={!title && i < 3} />
              <div className="card-body">
                <span className="market-type">{p.category}</span>
                <Heading>
                  <Link {...destination}>{p.name}</Link>
                </Heading>
                <div className="market-line">
                  <MapPin size={16} />
                  {p.locality}
                  {Number.isFinite(km) && " · " + km.toFixed(1) + " km"}
                </div>
                <PropertyViewerCount
                  propertyId={p.id}
                  eligible={viewerEligibleIds?.has(p.id)}
                  isLowest={viewerEligibleIds?.lowestId === p.id}
                />
                <Facts days={days} p={p} />
                <div className="market-row purchase">
                  <div>
                    <strong>{money(getPropertyPrice(p, days))}</strong>for{" "}
                    {days} days · {includedScreens(p)}
                  </div>
                </div>
                <div className="market-row card-actions">
                  <Link className="button button-outline" {...destination}>
                    View Property
                  </Link>
                  <Add p={p} days={days} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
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
  const { catalog: properties } = useCart();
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
  const list = discover({ q, area, category, sort, days, origin }, properties);
  const viewerEligibleIds = eligibleViewerPropertyIds(properties, days);
  const activeProperties = properties.filter((property) => property.isActive !== false);
  const lowestPrice = activeProperties.length
    ? Math.min(...activeProperties.map((property) => getPropertyPrice(property, days)))
    : null;
  viewerEligibleIds.lowestId = activeProperties.find(
    (property) => getPropertyPrice(property, days) === lowestPrice,
  )?.id;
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
          onChange={(v) => update("days", v)}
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
            setParams({}, { replace: true });
          }}
        >
          Clear filters
        </button>
      </div>
      {list.length ? (
        <Cards list={list} days={days} origin={origin} viewerEligibleIds={viewerEligibleIds} />
      ) : (
        <p>No matching properties. Try another name or locality.</p>
      )}
    </>
  );
}

function Gallery({ p }) {
  const [index, show] = useState(0);
  const [zoom, setZoom] = useState(false);
  const viewer = useRef();
  const touch = useRef();
  if (!p.images.length) return <Photo p={p} />;
  const swipe = {
    onTouchStart: (e) => (touch.current = e.touches[0].clientX),
    onTouchEnd: (e) => {
      const delta = touch.current - e.changedTouches[0].clientX;
      if (Math.abs(delta) > 50 && !zoom)
        show(
          (index + (delta > 0 ? 1 : -1) + p.images.length) % p.images.length,
        );
    },
  };
  const photo = <Photo key={index} p={p} index={index} eager />;
  return (
    <div className="gallery" {...swipe}>
      <button
        className="preview-photo"
        aria-label="View fullscreen"
        onClick={() => viewer.current.showModal()}
      >
        {photo}
        <Maximize2 />
      </button>
      {p.images.length > 1 &&
        p.images.map((url, i) => (
          <button key={url} aria-pressed={index === i} onClick={() => show(i)}>
            <Photo p={p} index={i} />
          </button>
        ))}
      <dialog ref={viewer} aria-label={p.name} onClose={() => setZoom(false)}>
        <div className="viewer-tools">
          <button aria-label="Toggle zoom" onClick={() => setZoom(!zoom)}>
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
          <button
            aria-label="Close viewer"
            onClick={() => viewer.current.close()}
          >
            <X />
          </button>
        </div>
        <div className={zoom ? "zoomed" : ""} onClick={() => setZoom(!zoom)}>
          {photo}
        </div>
      </dialog>
    </div>
  );
}

function Schema({ p }) {
  const links = [
    ["Home", "/"],
    ["Properties", "/properties"],
    [p.name, pathFor(p)],
  ];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: links.map(([name, path], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item: path.includes("?")
            ? new URL(path, canonicalUrl("/")).href
            : canonicalUrl(path),
        })),
      },
      {
        "@type": "Service",
        name: "Digital screen advertising at " + p.name,
        url:
          new URL(pathFor(p), canonicalUrl("/")).href + (p.dynamic ? "" : "/"),
        areaServed: p.locality + ", " + (p.city || "Vijayawada"),
        provider: { "@type": "Organization", name: "Adsrow" },
        offers: durations.map((d) => ({
          "@type": "Offer",
          name: d + " days · " + includedScreens(p) + " · " + adFormat(p),
          price: getPropertyPrice(p, d),
          priceCurrency: "INR",
          url:
            new URL(pathFor(p), canonicalUrl("/")).href +
            (p.dynamic ? "" : "/"),
        })),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replaceAll("<", "\\u003c"),
      }}
    />
  );
}

function Detail({ p }) {
  const { catalog: properties } = useCart();
  const { state } = useLocation();
  const client = useClientRender();
  const [picked, select] = useState(null);
  const days = picked ?? (client && state?.days === 30 ? 30 : 15);
  const viewerEligibleIds = eligibleViewerPropertyIds(properties, days);
  const activeProperties = properties.filter((property) => property.isActive !== false);
  const lowestPrice = activeProperties.length
    ? Math.min(...activeProperties.map((property) => getPropertyPrice(property, days)))
    : null;
  viewerEligibleIds.lowestId = activeProperties.find(
    (property) => getPropertyPrice(property, days) === lowestPrice,
  )?.id;
  const [history, setHistory, ready] = useStored("adsrow.recent.v1", []);
  const recent = Array.isArray(history)
    ? history.filter((id) => id !== p.id)
    : [];
  useEffect(() => {
    if (ready) setHistory([p.id, ...recent.slice(0, 3)]);
  }, [ready, p.id]);
  const similar = properties
    .filter(
      (x) =>
        x !== p && (x.locality === p.locality || x.category === p.category),
    )
    .sort(
      (a, b) =>
        Number(b.locality === p.locality) - Number(a.locality === p.locality),
    )
    .slice(0, 3);
  const savings = getPropertyPrice(p, 15) * 2 - getPropertyPrice(p, 30);
  const price = getPropertyPrice(p, days);
  const back = (client && state?.back) || "/properties";
  return (
    <div className="market-detail">
      <Schema p={p} />
      <div className="market-split">
        <div>
          <Gallery p={p} />
          <h1>{p.name}</h1>
          <div className="market-line">
            <MapPin size={18} />
            {p.locality}, {p.city || "Vijayawada"}
          </div>
          <PropertyViewerCount
            propertyId={p.id}
            eligible={viewerEligibleIds.has(p.id)}
            isLowest={viewerEligibleIds.lowestId === p.id}
            track
          />
        </div>
        <div className="market-buy">
          <nav aria-label="Breadcrumb">
            <Link to="/">Home</Link> /{" "}
            <Link to={back} state={{ restoreListing: true }}>
              Properties
            </Link>{" "}
            / {p.name}
          </nav>
          <span className="market-type">{p.category}</span>
          <Facts days={days} p={p} />
          <p>
            <b>{adFormat(p)}</b> per {rotationSeconds}-second rotation
          </p>
          <h2>Campaign duration</h2>
          <Options
            values={durations}
            current={days}
            onChange={select}
            label="Campaign duration"
          >
            {(d) => (
              <>
                {d} Days<strong>{money(getPropertyPrice(p, d))}</strong>
              </>
            )}
          </Options>
          <p>
            Your advertisement will play on {includedScreens(p)} at this
            property.
          </p>
          {savings > 0 && (
            <p>
              Save {money(savings)} with 30 days compared with two 15-day
              campaigns.
            </p>
          )}
          <div aria-live="polite">
            <strong>{money(price)}</strong>
            {money(price / days)} per day · Taxes extra
          </div>
          <div className="market-row actions">
            <Add p={p} days={days} />
            <CampaignEnquiry
              key={p.id + days + price}
              className="button button-outline"
              items={[{ p, days, price }]}
            >
              Enquire Now
            </CampaignEnquiry>
          </div>
        </div>
        <div className="market-about">
          <h2>About the property</h2>
          <p>
            {p.description || (
              <>
                {p.name} is a {p.category.toLowerCase()} advertising location in{" "}
                {p.locality}, {p.city || "Vijayawada"}.
              </>
            )}
          </p>
          <h3>Advertising details</h3>
          <p>
            Each screen has {p.slotsPerScreen} slots. Your {p.adDurationSeconds}
            -second advertisement plays once per {rotationSeconds}-second
            rotation. Adsrow confirms dates and availability across every
            screen.
          </p>
          <Link
            className="text-link"
            to={back}
            state={{ restoreListing: true }}
          >
            ← Back to Properties
          </Link>
        </div>
      </div>
      <Cards title="Similar properties" list={similar} days={days} viewerEligibleIds={viewerEligibleIds} />
      <Cards
        title="Recently viewed"
        list={recent
          .map((id) => properties.find((x) => x.id === id))
          .filter(Boolean)
          .slice(0, 3)}
        days={days}
        viewerEligibleIds={viewerEligibleIds}
      />
      <div className="market-dock">
        <div>
          <strong>{money(price)}</strong>
          {days} days
        </div>
        <Add p={p} days={days} />
      </div>
    </div>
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
                <Link to={pathFor(p)} state={{ days }}>
                  <Photo p={p} />
                </Link>
                <div>
                  <h2>
                    <Link to={pathFor(p)} state={{ days }}>
                      {p.name}
                    </Link>
                  </h2>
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
  const { catalog: properties, status } = useCart();
  const [params] = useSearchParams();
  const { slug: routeSlug } = useParams();
  const client = useClientRender();
  const slug =
    routeSlug ||
    (client && live && /^\/properties\/?$/.test(window.location.pathname)
      ? params.get("property")
      : null);
  const { pathname } = useLocation();
  const p = properties.find((x) => x.slug === slug?.toLowerCase());
  useEffect(() => {
    if (!live || status !== "ready") return;
    if (!p) {
      applyMetadata(slug ? "/__not-found__" : pathname);
      return;
    }
    const tags = [
      ...document.querySelectorAll(
        'meta[property="og:image"],meta[name="twitter:image"]',
      ),
    ];
    const original = tags.map((t) => t.content);
    applyMetadata("/properties/" + p.slug, [
      p.metaTitle || p.name + " Advertising | Adsrow",
      p.metaDescription ||
        "Digital advertising at " +
          p.name +
          " in " +
          p.locality +
          ", " +
          p.city,
      "index, follow",
    ]);
    if (p.dynamic) {
      const url = "https://adsrow.com" + pathFor(p);
      document.querySelector('link[rel="canonical"]').href = url;
      document.querySelector('meta[property="og:url"]').content = url;
    }
    if (p.og || p.images[0])
      tags.forEach(
        (t) => (t.content = new URL(p.og || p.images[0], location.origin).href),
      );
    return () => tags.forEach((t, i) => (t.content = original[i]));
  }, [p, status, pathname, slug]);
  if (status === "error" && !pathname.startsWith("/cart"))
    return (
      <p role="alert" className="container market">
        Unable to load the current catalog. Please refresh.
      </p>
    );
  if (slug && !p && status === "loading") return <p>Loading property…</p>;
  if (slug && !p) return <NotFoundPage />;
  return (
    <div className="container market">
      {p ? (
        <Detail key={slug} p={p} />
      ) : /^\/cart\/?$/i.test(pathname) ? (
        <CampaignCart />
      ) : (
        <Listing />
      )}
    </div>
  );
}
