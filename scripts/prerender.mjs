import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { routes, service, serviceId, accountMeta, notFoundMeta } from "../src/lib/marketingRoutes.mjs";
import { canonicalUrl } from "../src/lib/canonicalUrl.mjs";

const startedAt = Date.now();
const mark = (message) =>
  console.log(`[prerender +${Date.now() - startedAt}ms] ${message}`);

const root = path.resolve("dist");

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function cleanHtmlTemplate(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi, "")
    .replace(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bproperty=["']og:title["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bproperty=["']og:description["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bproperty=["']og:type["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bname=["']twitter:card["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bname=["']twitter:title["'])[^>]*>/gi, "")
    .replace(
      /<meta\b(?=[^>]*\bname=["']twitter:description["'])[^>]*>/gi,
      ""
    );
}

function replaceHead(html, metadata) {
  if (!html.includes("</head>")) {
    throw new Error("Could not find </head> in the HTML template.");
  }

  return html.replace("</head>", `${metadata}</head>`);
}

function replaceRoot(html, content) {
  const rootPattern = /<div id="root">\s*<\/div>/;

  if (!rootPattern.test(html)) {
    throw new Error(
      'Could not find the empty <div id="root"></div> in the HTML template.'
    );
  }

  return html.replace(rootPattern, `<div id="root">${content}</div>`);
}

function createMetadata([title, description, robots], canonical, card = "summary_large_image") {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);

  const canonicalMetadata =
    canonical && robots !== "noindex, nofollow"
      ? `<link rel="canonical" href="${escapeHtml(canonical)}">`
      : "";

  const openGraphUrl =
    canonical && robots !== "noindex, nofollow"
      ? `<meta property="og:url" content="${escapeHtml(canonical)}">`
      : "";

  return `
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDescription}">
    <meta name="robots" content="${robots}">
    ${canonicalMetadata}
    <meta property="og:title" content="${safeTitle}">
    <meta property="og:description" content="${safeDescription}">
    ${openGraphUrl}
    <meta property="og:type" content="website">
    <meta name="twitter:card" content="${card}">
    <meta name="twitter:title" content="${safeTitle}">
    <meta name="twitter:description" content="${safeDescription}">
  `;
}

const template = await readFile(path.join(root, "index.html"), "utf8");
const cleanTemplate = cleanHtmlTemplate(template);

// Vite normally inserts these lazy chunks' styles only when JS runs.
const assets = await readdir(path.join(root, "assets"));
const styledRoutes = new Map([
  ["/", "HomePage"],
  ["/network", "NetworkPage"],
  ...Object.keys(routes).filter(route => route.startsWith("/properties") || route === "/cart").map(route => [route, "Marketplace"]),
]);

function routeStyles(route) {
  const chunk = styledRoutes.get(route);
  if (!chunk) return "";
  const css = assets.find((file) => file.startsWith(chunk + "-") && file.endsWith(".css"));
  if (!css) throw new Error("Missing route stylesheet for " + route);
  return '<link rel="stylesheet" crossorigin href="/assets/' + css + '">';
}

mark("Loaded and cleaned Vite HTML template");

// Components use browser APIs only in effects or event handlers.
// These minimal shims allow React SSR to render without a browser DOM.
globalThis.window = {
  scrollY: 0,
  matchMedia: () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }),
};

Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { userAgent: "Adsrow prerender" },
});

globalThis.document = {
  title: "",
  querySelector() {
    return null;
  },
  createElement() {
    return {};
  },
  head: {
    appendChild() {},
  },
};

let vite;

try {
  vite = await createServer({
    root: process.cwd(),
    server: {
      middlewareMode: true,
      hmr: false,
      watch: null,
    },
    optimizeDeps: {
      noDiscovery: true,
    },
    appType: "spa",
  });

  mark("Created Vite SSR server with file watching disabled");

  const { default: App, preloadAppRoutes } = await vite.ssrLoadModule("/src/App.jsx");

  mark("Loaded React SSR modules");

  await preloadAppRoutes();
  mark("Preloaded route modules");

  // Generate prerendered HTML for every configured route.
  for (const [route, metadataValues] of Object.entries(routes)) {
    const appHtml = renderToString(
      React.createElement(
        StaticRouter,
        { location: route },
        React.createElement(App)
      )
    );

    const canonical =
      metadataValues[2] === "noindex, nofollow" ? null : canonicalUrl(route);

    const metadata = createMetadata(metadataValues, canonical);

    const schema = route === "/"
      ? `<script type="application/ld+json" id="${serviceId}">${JSON.stringify(service)}</script>`
      : "";
    const html = replaceRoot(
      replaceHead(cleanTemplate, metadata + schema + routeStyles(route)),
      appHtml
    );

    const directory = path.join(
      root,
      route === "/" ? "" : route.slice(1)
    );

    await mkdir(directory, { recursive: true });

    await writeFile(
      path.join(directory, "index.html"),
      html,
      "utf8"
    );

    mark(`Wrote ${route === "/" ? "/" : route}`);
  }

  // SPA fallback document.
  // The root remains empty because React createRoot() renders on the client.
  // A static fallback for hosts without a configured HTTP redirect.
  await mkdir(path.join(root, "packages"), {recursive:true});
  await writeFile(path.join(root, "packages/index.html"),
    '<!doctype html><title>Adsrow Properties</title><link rel="canonical" href="'+canonicalUrl("/properties")+'"><meta http-equiv="refresh" content="0;url=/properties/"><a href="/properties/">Explore Properties</a>');
  const appMetadata = createMetadata(accountMeta);

  const appDocument = replaceRoot(
    replaceHead(cleanTemplate, appMetadata),
    ""
  );

  await writeFile(
    path.join(root, "app.html"),
    appDocument,
    "utf8"
  );

  mark("Wrote app.html (empty React root for SPA routes)");

  // Custom 404 document.
  const notFoundHtml = renderToString(
    React.createElement(
      StaticRouter,
      { location: "/__not-found__" },
      React.createElement(App)
    )
  );

  const notFoundMetadata = createMetadata(notFoundMeta, null, "summary");

  const notFoundDocument = replaceRoot(
    replaceHead(cleanTemplate, notFoundMetadata),
    notFoundHtml
  );

  await writeFile(
    path.join(root, "404.html"),
    notFoundDocument,
    "utf8"
  );

  mark(
    `Wrote 404.html; rendered ${Object.keys(routes).length} route documents`
  );
} finally {
  if (vite) {
    mark("Closing Vite SSR server");

    for (const environment of Object.values(vite.environments || {})) {
      await environment._pluginContainer?.close?.();
      await environment._runner?.close?.();
    }

    await vite.close();

    if (vite.watcher?.close) {
      await vite.watcher.close();
    }

    mark("Vite SSR server closed");
  }
}

const activeHandles =
  typeof process._getActiveHandles === "function"
    ? process
        ._getActiveHandles()
        .map((handle) => handle?.constructor?.name || "unknown")
    : [];

const activeRequests =
  typeof process._getActiveRequests === "function"
    ? process
        ._getActiveRequests()
        .map((request) => request?.constructor?.name || "unknown")
    : [];

mark(
  `Open handles after cleanup: ${
    activeHandles.length ? activeHandles.join(", ") : "none"
  }`
);

mark(
  `Open requests after cleanup: ${
    activeRequests.length ? activeRequests.join(", ") : "none"
  }`
);

// Unref residual handles so Node can exit naturally.
// This does not terminate pending work.
for (const handle of process._getActiveHandles?.() || []) {
  const name = handle?.constructor?.name;

  if (["FSWatcher", "MessagePort", "ChildProcess"].includes(name)) {
    handle.unref?.();
  }
}

mark("Prerender complete; allowing Node to exit naturally");
