import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS =
  "a br em h2 h3 h4 li ol p s span strong u ul sub sup blockquote hr img table tbody thead tr th td".split(
    " ",
  );
const HTML_TAG = new RegExp("<(?:" + ALLOWED_TAGS.join("|") + ")(?:\\s|/?>)", "i");
export const BLOG_FONTS = ["Arial", "Georgia", "Times New Roman", "Verdana", "Courier New", "Tahoma"];
export const BLOG_SIZES = [10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 64, 72];

export function isSafeBlogUrl(value) {
  const url = String(value || "").trim();
  if (!url || /[\\\x00-\x1f\x7f]/.test(url) || url.startsWith("//")) return false;
  if (/^mailto:.+/i.test(url)) return true;
  if (/^https?:\/\/[^/]/i.test(url)) {
    try {
      const parsed = new URL(url);
      return !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }
  return !/^[^/?#]*:/.test(url);
}

const color = /^(?:#[a-f0-9]{3,8}|rgba?\([\d,. %]+\))$/i;
const styles = {
  color,
  "background-color": color,
  "text-align": /^(left|right|center|justify)$/,
  "line-height": /^(1|1\.15|1\.5|1\.75|2|2\.5)$/,
  "margin-left": /^(0|24|48|72|96|120)px$/,
  "margin-bottom": /^(0|6|12|18|24|36)px$/,
  "font-size": new RegExp("^(" + BLOG_SIZES.join("|") + ")px$"),
  "font-family": new RegExp("^['\"]?(" + BLOG_FONTS.join("|") + ")['\"]?$", "i"),
};

export function sanitizeBlogHtml(value) {
  if (!value) return "";
  const fragment = DOMPurify.sanitize(String(value), {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "target", "style", "src", "alt", "rowspan", "colspan", "start"],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    RETURN_DOM_FRAGMENT: true,
  });
  const container = fragment.ownerDocument.createElement("div");
  container.append(fragment);
  for (const node of container.querySelectorAll("*")) {
    if (node.hasAttribute("href") && (node.localName !== "a" || !isSafeBlogUrl(node.getAttribute("href"))))
      node.removeAttribute("href");
    if (node.hasAttribute("target")) {
      if (node.hasAttribute("href") && node.getAttribute("target") === "_blank")
        node.setAttribute("rel", "noopener noreferrer");
      else node.removeAttribute("target");
    }
    if (node.localName === "img") {
      const src = node.getAttribute("src");
      if (!isSafeBlogUrl(src) || /^mailto:/i.test(src.trim())) node.remove();
    } else node.removeAttribute("src");
    if (node.hasAttribute("style")) {
      const clean = [];
      for (const [key, pattern] of Object.entries(styles)) {
        const val = node.style.getPropertyValue(key);
        if (pattern.test(val)) clean.push(key + ": " + val);
      }
      if (clean.length) node.setAttribute("style", clean.join("; "));
      else node.removeAttribute("style");
    }
  }
  return container.innerHTML;
}
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function plainTextToBlogHtml(value) {
  return String(value || "")
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function normalizeBlogContent(value) {
  const content = String(value || "");
  return sanitizeBlogHtml(HTML_TAG.test(content) ? content : plainTextToBlogHtml(content));
}

export function blogTextContent(value) {
  return String(value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}
