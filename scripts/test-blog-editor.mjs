import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import fs from "node:fs";
import { transformSync } from "esbuild";
import { registerHooks } from "node:module";
const { window: w } = new JSDOM('<form><div id="root"></div></form>', {
  pretendToBeVisual: true,
  url: "https://example.org/",
});
for (const k of [
  "window",
  "document",
  "Node",
  "HTMLElement",
  "Element",
  "MutationObserver",
  "DOMParser",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "ShadowRoot",
  "Range",
  "KeyboardEvent",
])
  globalThis[k] = w[k];
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
w.Range.prototype.getClientRects = () => [];
w.Range.prototype.getBoundingClientRect = () => ({ top: 0, left: 0, bottom: 0, right: 0 });
registerHooks({
  resolve(spec, ctx, next) {
    return next(spec.endsWith("/blogContent") ? spec + ".js" : spec, ctx);
  },
  load(url, ctx, next) {
    if (url.endsWith(".css")) return { shortCircuit: true, format: "module", source: "" };
    if (url.endsWith(".jsx"))
      return {
        shortCircuit: true,
        format: "module",
        source: transformSync(fs.readFileSync(new URL(url), "utf8"), {
          loader: "jsx",
          jsx: "automatic",
          format: "esm",
        }).code,
      };
    return next(url, ctx);
  },
});
const { default: Editor } = await import("../src/components/BlogRichTextEditor.jsx");
const { normalizeBlogContent: s, isSafeBlogUrl: safe } = await import("../src/lib/blogContent.js");
const React = await import("react");
const root = (await import("react-dom/client")).createRoot(document.querySelector("#root"));
let value = "<p>Visit Adsrow today</p>",
  submits = 0;
document.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  submits++;
};
const render = (key) =>
  root.render(React.createElement(Editor, { key, value, onChange: (v) => (value = v), labelId: "test" }));
const wait = () => new Promise((r) => setTimeout(r, 80));
const q = (sel) => document.querySelector(sel);
function click(label) {
  const b = [...document.querySelectorAll("button")].find(
    (b) => b.title === label || b.textContent === label,
  );
  assert.ok(b && !b.disabled, label);
  b.click();
}
render(1);
await wait();
const pm = q(".ProseMirror").editor;
pm.commands.setTextSelection({ from: 7, to: 13 });
await wait();
click("Add or edit link (Ctrl+K)");
await wait();
assert.equal(q("dialog input").value, "Adsrow");
const input = q("dialog input[inputmode=url]");
Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(input, "/network/");
input.dispatchEvent(new w.Event("input", { bubbles: true }));
q("dialog input[type=checkbox]").click();
await wait();
click("Apply");
await wait();

value = s(value);
render(2);
await wait();
assert.equal(q(".ProseMirror a").target, "_blank");
assert.equal(q(".ProseMirror a").textContent, "Adsrow");
const e = q(".ProseMirror").editor;
e.commands.setTextSelection(9);
q(".ProseMirror").dispatchEvent(
  new w.KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true, cancelable: true }),
);
await wait();
assert.equal(q("dialog input").value, "Adsrow");
click("Cancel");
await wait();
click("Remove link");
await wait();
assert.ok(!q(".ProseMirror a"));
e.commands.setTextSelection({ from: 1, to: 6 });
for (const [key, mark] of [
  ["b", "bold"],
  ["i", "italic"],
  ["u", "underline"],
]) {
  q(".ProseMirror").dispatchEvent(
    new w.KeyboardEvent("keydown", { key, ctrlKey: true, bubbles: true, cancelable: true }),
  );
  assert.ok(e.isActive(mark), mark);
}
for (const key of ["z", "y"]) {
  q(".ProseMirror").dispatchEvent(
    new w.KeyboardEvent("keydown", { key, ctrlKey: true, bubbles: true, cancelable: true }),
  );
  assert.equal(e.isActive("underline"), key === "y");
}
e.chain()
  .setFontFamily("Times New Roman")
  .setFontSize("24px")
  .setBackgroundColor("#ffff00")
  .setColor("#112233")
  .updateAttributes("paragraph", { indent: "24px", leading: "1.5", after: "18px" })
  .run();
const styled = s(e.getHTML());
for (const style of [
  "font-family",
  "font-size",
  "background-color",
  "margin-left",
  "margin-bottom",
  "line-height",
])
  assert.ok(styled.includes(style), style);
click("Insert");
await wait();
click("Insert table");
await wait();
click("Add row");
await wait();
assert.equal(q(".ProseMirror table").rows.length, 4);
assert.equal(submits, 0);
for (const url of [
  "javascript:alert(1)",
  "//evil",
  "data:foo",
  "file:///a",
  "vbscript:abc",
  "java\tscript:x",
])
  assert.equal(safe(url), false);
console.log("Blog editor checks passed");
root.unmount();
