import { supabase } from "./supabase";
import { placement, properties } from "./market.mjs";

export const live = import.meta.env.VITE_MARKET_DATABASE === "true";
export async function call(name, params = {}) {
  if (!supabase) throw Error("Supabase is not configured.");
  const { data, error } = await supabase.rpc(name, params);
  if (error)
    throw Error(
      error.code === "23P01"
        ? "This advertiser or slot already has an overlapping campaign."
        : error.message,
    );
  return data;
}
export const admin = (action, body = {}) =>
  call("market_admin", { action, body });
export const bucket = () => supabase.storage.from("property-images");
const cache = new Map();
export async function imageLinks(photos) {
  const paths = [
    ...new Set(
      photos
        .map((x) => x.url)
        .filter(
          (x) => !x.startsWith("/") && !(cache.get(x)?.until > Date.now()),
        ),
    ),
  ];
  if (paths.length) {
    const { data, error } = await bucket().createSignedUrls(paths, 3600);
    if (error) throw error;
    for (const x of data)
      if (x.signedUrl)
        cache.set(x.path, { url: x.signedUrl, until: Date.now() + 3300000 });
  }
  return Object.fromEntries(
    photos.map(({ url }) => [
      url,
      url.startsWith("/") ? url : cache.get(url)?.url,
    ]),
  );
}
export async function fetchCatalog() {
  const rows = await call("market_catalog");
  const links = await imageLinks(rows.flatMap((p) => p.photos));
  return rows.map((p) => ({
    ...p,
    ...placement,
    images: p.photos.map((x) => links[x.url]),
    og: links[p.og],
    dynamic: !properties.some((x) => x.slug === p.slug),
  }));
}
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
