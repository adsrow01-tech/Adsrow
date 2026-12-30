import { useEffect, useRef, useState } from "react";
import { bucket } from "../lib/marketApi";
import { money } from "../lib/market.mjs";
import { Preview } from "./PropertyAdmin";

const blank = {
  name: "",
  category: "Residential",
  city: "Vijayawada",
  locality: "",
  slug: "",
  photos: [],
  screens: [],
  prices: { 15: 0, 30: 0 },
};
const mimetypes = ["image/webp", "image/jpeg", "image/png"];
async function optimize(file) {
  const a = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const kind =
    a[0] === 255 && a[1] === 216 && a[2] === 255
      ? "image/jpeg"
      : a[0] === 137 && a[1] === 80 && a[2] === 78 && a[3] === 71
        ? "image/png"
        : String.fromCharCode(...a.slice(0, 4)) === "RIFF" &&
            String.fromCharCode(...a.slice(8)) === "WEBP"
          ? "image/webp"
          : null;
  if (!kind || kind !== file.type || file.size > 10 * 1024 * 1024)
    throw Error("Choose a real WebP, JPEG or PNG up to 10 MB.");
  const img = await createImageBitmap(file);
  try {
    if (img.width * img.height > 40000000)
      throw Error("Image exceeds 40 megapixels.");
    const canvas = document.createElement("canvas"),
      scale = Math.min(1, 1800 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.86),
    );
    if (!blob || blob.type !== "image/webp" || blob.size > 3145728)
      throw Error("Unable to compress to WebP under 3 MB.");
    const url = crypto.randomUUID() + ".webp";
    const { error } = await bucket().upload(url, blob, {
      contentType: "image/webp",
      upsert: false,
    });
    if (error) throw error;
    return url;
  } finally {
    img.close();
  }
}
export default function PropertyEditor({ property: p, data, dirty, run, go }) {
  const urls = useRef([]);
  useEffect(
    () => () => {
      for (const url of urls.current) URL.revokeObjectURL(url);
    },
    [],
  );
  const [d, set] = useState(p?.data || blank),
    [preview, show] = useState(false),
    [links, link] = useState(data.links);
  const [progress, report] = useState(null),
    [error, fail] = useState(""),
    [status, state] = useState(p?.status || "draft");
  const save = (partial) => {
    dirty.current = true;
    set((old) => ({ ...old, ...partial }));
  };
  const fallback = {
    slug: d.name
      .toLowerCase()
      .trim()
      .replaceAll("'", "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    metaTitle: d.name + " Advertising | Adsrow",
    metaDescription:
      "Digital advertising at " +
      d.name +
      " in " +
      d.locality +
      ", " +
      d.city +
      ". Compare 15 and 30 day campaigns.",
  };
  const field = (k, label, opts = {}) => (
    <label key={k}>
      {label}
      <input
        value={d[k] || d[k] === 0 ? d[k] : fallback[k] || ""}
        onChange={(e) =>
          save({
            [k]:
              opts.type === "number"
                ? e.target.value === ""
                  ? null
                  : Number(e.target.value)
                : e.target.value,
          })
        }
        {...opts}
      />
    </label>
  );
  const screens = d.screens;
  function screen(i, patch) {
    save({
      screens: screens.map((s, n) => (i === n ? { ...s, ...patch } : s)),
    });
  }
  const photos = d.photos;
  function move(i, j) {
    const next = [...photos];
    next.splice(j, 0, ...next.splice(i, 1));
    save({ photos: next });
  }
  async function upload(files, index) {
    if (progress || !files.length) return;
    fail("");
    try {
      if (index == null && photos.length + files.length > 20)
        throw Error("Maximum 20 images");
      const next = [...photos];
      for (const [i, file] of Array.from(files).entries()) {
        report({ value: i, total: files.length });
        const url = await optimize(file);
        const photo = { url, alt: d.name + " in " + d.locality };
        if (index == null) next.push(photo);
        else next[index] = photo;
        const objectUrl = URL.createObjectURL(file);
        urls.current.push(objectUrl);
        link((old) => ({ ...old, [url]: objectUrl }));
        report({ value: i + 1, total: files.length });
      }
      save({ photos: next });
    } catch (e) {
      fail(e.message);
    } finally {
      report(null);
    }
  }
  const price15 = d.prices[15],
    price30 = d.prices[30],
    saved = price15 * 2 - price30;
  function submit(e) {
    e.preventDefault();
    const next = e.nativeEvent.submitter?.value || status;
    if (
      next === "active" &&
      (!screens.length ||
        !d.locality.trim() ||
        !d.city.trim() ||
        !(price15 > 0 && price30 > 0) ||
        d.dailyReach == null)
    )
      return fail(
        "Publishing requires screens, locality, city, daily reach and both positive prices.",
      );
    if (
      p?.status === "active" &&
      next !== "active" &&
      !confirm("Remove this property from the public catalog?")
    )
      return;
    fail("");
    const payload = {
      ...d,
      ...Object.fromEntries(
        Object.keys(fallback).map((k) => [k, d[k] || fallback[k]]),
      ),
      og: photos.some((x) => x.url === d.og) ? d.og : photos[0]?.url,
    };
    run(
      "save",
      { id: p?.id, version: p?.updated_at, status: next, data: payload },
      () => go("properties"),
    );
  }
  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target.tagName === "INPUT")
          e.preventDefault();
      }}
    >
      <fieldset disabled={!!progress}>
        <section className="admin-panel">
          <h2>Basic information</h2>
          <div className="pm-form">
            {field("name", "Property name", { required: true, maxLength: 150 })}
            {field("slug", "URL slug", {
              required: true,
              pattern: "[a-z0-9]+(-[a-z0-9]+)*",
              maxLength: 120,
            })}
            <label>
              Category
              <select
                value={d.category}
                onChange={(e) => save({ category: e.target.value })}
              >
                <option>Residential</option>
                <option>Commercial</option>
              </select>
            </label>
            <label>
              Status
              <select
                value={status}
                onChange={(e) => {
                  state(e.target.value);
                  dirty.current = true;
                }}
              >
                {["active", "inactive", "draft", "archived"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="wide">
              Description
              <textarea
                value={d.description || ""}
                onChange={(e) => save({ description: e.target.value })}
              />
            </label>
          </div>
        </section>
        <section className="admin-panel">
          <h2>Location</h2>
          <div className="pm-form">
            {field("address", "Full address")}
            {field("locality", "Locality")}
            {field("city", "City")}
            {field("district", "District")}
            {field("state", "State")}
            {field("pin", "PIN code", { pattern: "[0-9]{6}" })}
            {field("latitude", "Latitude", {
              type: "number",
              step: "any",
              min: -90,
              max: 90,
            })}
            {field("longitude", "Longitude", {
              type: "number",
              step: "any",
              min: -180,
              max: 180,
            })}
            {field("maps", "Google Maps link", { type: "url" })}
          </div>
        </section>
        <section className="admin-panel">
          <h2>Photographs</h2>
          <label
            className="pm-drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              upload(e.dataTransfer.files);
            }}
          >
            Drop photos or choose files · WebP, JPEG, PNG · 10 MB each
            <input
              type="file"
              multiple
              accept={mimetypes.join(",")}
              onChange={(e) => upload(e.target.files)}
            />
          </label>
          {progress && (
            <progress
              aria-label="Uploading photos"
              value={progress.value}
              max={progress.total}
            />
          )}
          {photos.map((photo, i) => (
            <div className="pm-tools" key={photo.url}>
              <img
                className="pm-thumb"
                src={links[photo.url]}
                alt={photo.alt}
              />
              <label>
                Alt text
                <input
                  maxLength={240}
                  value={photo.alt}
                  onChange={(e) =>
                    save({
                      photos: photos.map((x, j) =>
                        j === i ? { ...x, alt: e.target.value } : x,
                      ),
                    })
                  }
                />
              </label>
              <label>
                Replace
                <input
                  type="file"
                  accept={mimetypes.join(",")}
                  onChange={(e) => upload(e.target.files, i)}
                />
              </label>
              <button type="button" disabled={!i} onClick={() => move(i, 0)}>
                {i ? "Make primary" : "Primary"}
              </button>
              <button
                type="button"
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                Earlier
              </button>
              <button
                type="button"
                disabled={i === photos.length - 1}
                onClick={() => move(i, i + 1)}
              >
                Later
              </button>
              <button
                type="button"
                onClick={() =>
                  confirm("Remove photo?") &&
                  save({ photos: photos.filter((x) => x !== photo) })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </section>
        <section className="admin-panel">
          <h2>Screens ({screens.length})</h2>
          <p>
            Mark operational only after verifying the identifier, playback and
            existing reservations. All listed screens are required for
            confirmation.
          </p>
          {screens.map((s, i) => (
            <div className="pm-form pm-screen" key={i}>
              {Object.entries({
                code: "Identifier",
                name: "Display name",
                placement: "Placement",
                hours: "Operating hours",
              }).map(([k, v]) => (
                <label key={k}>
                  {v}
                  <input
                    required={k === "code"}
                    pattern={k === "code" ? "[A-Za-z0-9_\\-]{1,60}" : undefined}
                    value={s[k] || ""}
                    onChange={(e) => screen(i, { [k]: e.target.value })}
                  />
                </label>
              ))}
              <label>
                Screen status
                <select
                  value={s.status}
                  onChange={(e) => screen(i, { status: e.target.value })}
                >
                  {["unverified", "operational", "inactive", "maintenance"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              </label>
              <button
                type="button"
                onClick={() =>
                  confirm("Remove screen from this property?") &&
                  save({ screens: screens.filter((x) => x !== s) })
                }
              >
                Remove screen
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              save({
                screens: [
                  ...screens,
                  { code: "", status: "unverified", blocked: [] },
                ],
              })
            }
          >
            Add screen
          </button>
        </section>
        <section className="admin-panel">
          <h2>Audience</h2>
          <div className="pm-form">
            {field("dailyReach", "Estimated daily reach", {
              type: "number",
              min: 0,
              max: 999999999,
            })}
            {field("audience", "Audience description")}
            {field("reachDate", "Last verified", { type: "date" })}
          </div>
        </section>
        <section className="admin-panel">
          <h2>Property pricing</h2>
          <div className="pm-form">
            {[15, 30].map((days) => (
              <label key={days}>
                {days} days · {money((d.prices[days] || 0) / days)} per day
                <input
                  type="number"
                  min="0"
                  step=".01"
                  value={d.prices[days] ?? ""}
                  onChange={(e) =>
                    save({
                      prices: { ...d.prices, [days]: Number(e.target.value) },
                    })
                  }
                />
              </label>
            ))}
          </div>
          {saved > 0 && price30 > 0 && (
            <p>
              30-day savings {money(saved)} (
              {((100 * saved) / (2 * price15)).toFixed(1)}%)
            </p>
          )}
        </section>
        <section className="admin-panel">
          <h2>Search and sharing</h2>
          <div className="pm-form">
            {field("metaTitle", "Meta title")}
            {field("metaDescription", "Meta description")}
            <label>
              Open Graph image
              <select
                value={d.og || ""}
                onChange={(e) => save({ og: e.target.value })}
              >
                <option value="">Primary photograph</option>
                {photos.map((x, i) => (
                  <option key={i} value={x.url}>
                    {i + 1} · {x.alt}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>
        {preview && (
          <section className="admin-panel">
            <Preview d={d} links={links} />
          </section>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="pm-tools pm-save">
          <button type="button" onClick={() => go("properties")}>
            Cancel
          </button>
          <button type="button" onClick={() => show(!preview)}>
            Preview
          </button>
          <button value="draft">Save draft</button>
          {p && <button value={status}>Update property</button>}
          <button className="primary" value="active">
            Publish property
          </button>
        </div>
      </fieldset>
    </form>
  );
}
