// After npm run build, run: node scripts/test-route-head.mjs
// Requires external playwright-core + Chromium. PLAYWRIGHT_CORE may point to
// the installed module directory, CHROMIUM_PATH to the browser executable.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { routes, marketingRoutes, accountMeta, service } from "../src/lib/marketingRoutes.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright-core");
const port = process.env.TEST_PORT || "4198";
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/preview-hostinger.mjs", "--port", port],
  { stdio: ["ignore", "pipe", "inherit"] });
let browser;
try {
  const [ready] = await once(server.stdout, "data", { signal: AbortSignal.timeout(5000) });
  assert.match(String(ready), /preview-hostinger/);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  await page.route("**/*", r => r.request().url().startsWith(base + "/") ? r.continue() : r.abort());
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (/hydrat|Minified React error/i.test(message.text())) errors.push(message.text());
  });

  let count = 0;
  async function verify(path) {
    const [title, description, robots] = routes[path] ?? accountMeta;
    const indexable = Object.hasOwn(marketingRoutes, path);
    const canonical = indexable ? ["https://adsrow.com" + path + (path === "/" ? "" : "/")] : [];
    await page.waitForFunction(([path, title]) =>
      (location.pathname.replace(/\/+$/, "") || "/") === path && document.title === title &&
      document.querySelector("#root a") && !document.querySelector(".loading-screen"), [path, title]);
    // Sample after effects and paint, including any late metadata cleanups.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const { tags, schemas } = await page.evaluate(() => {
      const all = selector => [...document.head.querySelectorAll(selector)];
      const tags = {
        title: all("title").map(el => el.textContent),
        canonical: all('link[rel="canonical" i]').map(el => el.getAttribute("href")),
      };
      for (const key of ["description", "robots", "og:title", "og:description", "og:url",
        "og:type", "twitter:card", "twitter:title", "twitter:description"]) {
        const attr = key.startsWith("og:") ? "property" : "name";
        tags[key] = all(`meta[${attr}="${key}" i]`).map(el => el.content);
      }
      return { tags, schemas: all('script[type="application/ld+json"]').map(el => JSON.parse(el.textContent)) };
    });
    assert.deepEqual(tags, {
      title: [title], description: [description], robots: [indexable ? "index, follow" : "noindex, nofollow"],
      canonical, "og:title": [title], "og:description": [description], "og:url": canonical,
      "og:type": ["website"], "twitter:card": ["summary_large_image"],
      "twitter:title": [title], "twitter:description": [description],
    }, path + " head mismatch: " + JSON.stringify(tags));
    assert.equal(tags.robots[0], robots);
    const byType = type => schemas.filter(item => item["@type"] === type);
    assert.deepEqual(byType("Service"), path === "/" ? [service] : [], path + " Service");
    assert.deepEqual(byType("Organization").map(item => item["@id"]), ["https://adsrow.com/#organization"]);
    assert.deepEqual(byType("WebSite").map(item => item["@id"]), ["https://adsrow.com/#website"]);
    assert.deepEqual(errors, []);
    count++;
  }

  async function open(path) {
    const response = await page.goto(base + path);
    assert.equal(response.status(), 200);
    await verify(path === "/locations" ? "/network" : path);
    await page.evaluate(() => { window.__sameDocument = true; });
  }
  async function go(path) {
    await page.locator(`a[href="${path}"]`).first().evaluate(el => el.click());
    await verify(path);
    assert.ok(await page.evaluate(() => window.__sameDocument), "full reload navigating to " + path);
  }

  await open("/");
  for (const path of ["/terms", "/", "/terms", "/network", "/", "/login", "/"]) await go(path);
  for (const path of ["/terms", "/login", "/locations", "/about"]) {
    await open(path);
    await go("/");
  }
  for (const path of Object.keys(marketingRoutes).filter(path => path !== "/")) {
    if (path.startsWith("/properties/")) await go("/properties");
    await go(path);
  }
  await go("/");
  await go("/network");
  await go("/");
  await page.goBack();
  await verify("/network");
  await page.goForward();
  await verify("/");

  // Simulate a missing robots tag and accidental duplicate managed tags.
  await page.evaluate(() => {
    document.querySelector('meta[name="robots"]').remove();
    for (const el of document.head.querySelectorAll('title,link[rel="canonical"],meta[name="description"],script[id="adsrow-screen-service"]'))
      document.head.append(el.cloneNode(true));
  });
  await go("/privacy");
  await go("/");
  await go("/refund-policy");
  await go("/");
  // Queue competing transitions in one task before lazy route effects settle.
  for (const last of ["/terms", "/about", "/"]) {
    await page.evaluate(last => {
      for (const path of ["/network", "/privacy", "/properties", "/login", last])
        document.querySelector(`a[href="${path}"]`).click();
    }, last);
    await verify(last);
  }
  for (const path of [...Object.keys(routes), "/signup", "/forgot-password", "/reset-password"]) {
    await open(path);
  }
  console.log(count + " browser metadata checks passed; no hydration errors");
} finally {
  server.kill();
  await browser?.close();
}
