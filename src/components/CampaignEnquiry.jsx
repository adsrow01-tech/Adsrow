import { useRef, useState } from "react";
import { call, live, today } from "../lib/marketApi";
import { enquiry, money, totals } from "../lib/market.mjs";
import { useCart } from "../context/CartContext";

export default function CampaignEnquiry({ items, children, className }) {
  const dialog = useRef();
  const [token] = useState(() => globalThis.crypto?.randomUUID?.());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(null);
  const { ready } = useCart();
  const href = enquiry(items);
  if (!live)
    return (
      <a className={className} href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const { start, ...customer } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    try {
      const id = await call("market_enquire", {
        body: {
          token,
          customer,
          start,
          items: items.map(({ p, days, price }) => ({ id: p.id, days, price })),
        },
      });
      setSaved({ id, href });
    } catch {
      setError(
        "Could not save. Check availability, contact details and current prices, then retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={className}
        disabled={!ready}
        onClick={() => dialog.current.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        className="campaign-contact"
        aria-label="Campaign enquiry"
      >
        {saved ? (
          <>
            <h2>Enquiry received</h2>
            <p>
              Reference {saved.id}. Adsrow will confirm availability separately.
            </p>
            <a
              className="button"
              target="_blank"
              rel="noreferrer"
              href={saved.href}
            >
              Continue to WhatsApp
            </a>
          </>
        ) : (
          <form onSubmit={submit}>
            <h2>Campaign enquiry</h2>
            <p>
              {items.length} selected · {money(totals(items).amount)} before
              taxes
            </p>
            <label>
              Name
              <input name="name" required maxLength={120} pattern=".*[^ ].*" />
            </label>
            <label>
              Mobile number (+91)
              <input
                type="tel"
                name="phone"
                pattern="[6-9][0-9]{9}"
                placeholder="10 digits"
                required
              />
            </label>
            <label>
              Email (optional)
              <input type="email" name="email" maxLength={254} />
            </label>
            <label>
              Company (optional)
              <input name="company" maxLength={120} />
            </label>
            <label>
              Preferred start date (optional)
              <input type="date" name="start" min={today()} />
            </label>
            <p>
              Adsrow will store your contact details and selection to respond to
              this enquiry. No slots are reserved.{" "}
              <a href="/privacy" target="_blank">
                Privacy policy
              </a>
            </p>
            {error && <p role="alert">{error}</p>}
            <button className="button" disabled={busy || !ready}>
              {busy ? "Submitting…" : "Submit enquiry"}
            </button>
          </form>
        )}
        <button className="text-link" onClick={() => dialog.current.close()}>
          Close
        </button>
      </dialog>
    </>
  );
}
