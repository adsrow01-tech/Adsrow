import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS = ["a", "br", "em", "h2", "h3", "h4", "li", "ol", "p", "s", "span", "strong", "u", "ul"];
const ALLOWED_ATTR = ["href", "rel", "target", "style"];
const SAFE_URL = /^(?:(?:https?|mailto):|(?:\/|\.\.?\/|#))/i;
const HTML_TAG = /<(?:a|br|em|h[2-4]|li|ol|p|s|span|strong|u|ul)(?:\s|\/?>)/i;

export function isSafeBlogUrl(value) {
  const url = String(value || "").trim();
  return Boolean(url && SAFE_URL.test(url) && !/^javascript:|^data:/i.test(url));
}

export function sanitizeBlogHtml(value) {
  if (!value) return "";
  return DOMPurify.sanitize(String(value), {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: SAFE_URL,
  });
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
