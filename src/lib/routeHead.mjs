import { canonicalUrl } from "./canonicalUrl.mjs";
import { routes, accountMeta, notFoundMeta, service, serviceId } from "./marketingRoutes.mjs";

const accountRoutes = new Set([
  "/login", "/signup", "/forgot-password", "/reset-password", "/auth/callback",
  "/dashboard", "/partner-form", "/advertise", "/advertise/enquiry", "/locations",
  "/package-comparison",
]);

function metadataFor(path) {
  if (path === "/admin") return ["Adsrow Admin · Internal", accountMeta[1], accountMeta[2]];
  return routes[path] ?? (accountRoutes.has(path) ? accountMeta : notFoundMeta);
}

// Reconcile only the tags owned by Adsrow. Other scripts, icons and social images stay intact.
function sync(tag, attr, key, value) {
  const selector = attr ? `${tag}[${attr}="${key}" i]` : tag;
  const [first, ...duplicates] = document.head.querySelectorAll(selector);
  duplicates.forEach((node) => node.remove());
  if (value == null) {
    first?.remove();
    return;
  }
  const node = first ?? document.createElement(tag);
  if (attr) node.setAttribute(attr, key);
  if (tag === "meta") node.content = value;
  else if (tag === "link") node.href = value;
  else node.textContent = value;
  if (!first) document.head.append(node);
}

export function applyMetadata(pathname, override, type = "website") {
  const path = pathname.replace(/\/+$/, "").toLowerCase() || "/";
  const metadata = override ?? metadataFor(path);
  const [title, description, robots] = metadata;
  const url = robots === "index, follow" ? canonicalUrl(override ? pathname : path) : null;

  sync("title", null, null, title);
  sync("link", "rel", "canonical", url);
  sync("meta", "name", "description", description);
  sync("meta", "name", "robots", robots);
  sync("meta", "property", "og:title", title);
  sync("meta", "property", "og:description", description);
  sync("meta", "property", "og:url", url);
  sync("meta", "property", "og:type", type);
  sync("meta", "name", "twitter:card", metadata === notFoundMeta ? "summary" : "summary_large_image");
  sync("meta", "name", "twitter:title", title);
  sync("meta", "name", "twitter:description", description);

  const scripts = document.head.querySelectorAll(`script[id="${serviceId}"]`);
  scripts.forEach((node, index) => {
    if (path !== "/" || index > 0) node.remove();
  });
  if (path === "/") {
    const node = scripts[0] ?? document.createElement("script");
    node.id = serviceId;
    node.type = "application/ld+json";
    node.textContent = JSON.stringify(service);
    if (!scripts.length) document.head.append(node);
  }
}
