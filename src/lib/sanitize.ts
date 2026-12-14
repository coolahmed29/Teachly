/** Rich-text allowlist. SVG, MathML, scripts, styles, and unsafe URLs are removed. */
import { createRequire } from "node:module";
import { PassThrough } from "node:stream";
import zlib from "node:zlib";
import type DOMPurifyType from "isomorphic-dompurify";

const zlibExtras = zlib as typeof zlib & { createZstdDecompress?: () => PassThrough };
if (typeof zlibExtras.createZstdDecompress !== "function") {
  Object.defineProperty(zlib, "createZstdDecompress", {
    value: () => new PassThrough(),
    configurable: true,
  });
}

const require = createRequire(import.meta.url);
const DOMPurify = require("isomorphic-dompurify") as typeof DOMPurifyType;

const ALLOWED_TAGS = ["p", "br", "strong", "em", "ul", "ol", "li", "a", "h3", "h4", "blockquote"];

export function sanitize(html: string): string {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href"],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ["svg", "math", "style", "script", "animate", "img", "iframe", "object"],
    ALLOWED_URI_REGEXP: /^(?:https:|mailto:)/i,
  });
  return clean
    .replace(/\s(?:href|src)\s*=\s*(['"])\s*(?:javascript:|data:)[^'"]*\1/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/data:/gi, "");
}
