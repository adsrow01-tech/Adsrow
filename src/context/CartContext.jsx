import { createContext, useContext, useState, useEffect } from "react";
import { fetchCatalog, live } from "../lib/marketApi";
import { properties, cartItems } from "../lib/market.mjs";

const Cart = createContext(null);
export const useCart = () => useContext(Cart);

export function useStored(key, initial) {
  // Keep the first client render identical to the prerendered document.
  const [value, set] = useState(initial);
  const [ready, restore] = useState(false);
  useEffect(() => {
    try {
      set(JSON.parse(localStorage.getItem(key)) ?? initial);
    } catch {
      /* Private browsing */
    }
    restore(true);
  }, [key]);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* Continue in memory */
      }
  }, [key, value, ready]);
  return [value, set, ready];
}

export function CartProvider({ children }) {
  const [cart, set, restored] = useStored("adsrow.cart.v1", {});
  const [catalog, setCatalog] = useState(properties);
  const [status, setStatus] = useState(live ? "loading" : "ready");
  const [baseline, savePrices, loaded] = useStored("adsrow.prices.v1", {});
  const ready = restored && loaded && status === "ready";
  useEffect(() => {
    if (!live) return;
    let active = true,
      pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const rows = await fetchCatalog();
        if (active) {
          setCatalog(rows);
          setStatus("ready");
        }
      } catch {
        if (active) setStatus("error");
      } finally {
        pending = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const items = cartItems(cart, catalog);
  const changed =
    ready &&
    items.some(({ p, price, days }) =>
      baseline[p.id]?.days === days
        ? baseline[p.id].price !== price
        : live &&
          properties.some((x) => x.id === p.id && x.prices[days] !== price),
    );
  const unavailable = ready && Object.keys(cart).length > items.length;
  function acknowledge() {
    savePrices(
      Object.fromEntries(
        items.map(({ p, price, days }) => [p.id, { price, days }]),
      ),
    );
    set(Object.fromEntries(items.map(({ p, days }) => [p.id, days])));
  }
  function change(id, days) {
    if (!ready) return;
    savePrices((prev) => ({
      ...prev,
      [id]: days
        ? { days, price: catalog.find((p) => p.id === id)?.prices[days] }
        : null,
    }));
    set((previous) => {
      const next = Object.fromEntries(
        cartItems(previous, catalog).map(({ p, days }) => [p.id, days]),
      );
      if (days) next[id] = days;
      else delete next[id];
      return next;
    });
  }
  return (
    <Cart.Provider
      value={{
        items,
        change,
        ready,
        catalog,
        status,
        changed,
        unavailable,
        acknowledge,
        clear: () => set({}),
      }}
    >
      {children}
    </Cart.Provider>
  );
}
