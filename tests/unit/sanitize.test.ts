/** Sanitizer strips active content and keeps the allowlist. */
import { describe, expect, it } from "vitest";
import { sanitize } from "@/lib/sanitize";

describe("sanitize", () => {
  it("removes svg, script, style, event handlers, and unsafe URLs", () => {
    expect(sanitize("<script>alert(1)</script><p>Hi</p>")).toBe("<p>Hi</p>");
    expect(sanitize("<style>body{color:red}</style><p>Hi</p>")).toBe("<p>Hi</p>");
    expect(sanitize('<svg><a><animate attributeName="href" values="javascript:alert(1)"></animate></a></svg>')).not.toMatch(
      /svg|animate|javascript/i,
    );
    expect(sanitize('<img src="x" onerror="alert(1)">')).not.toMatch(/onerror|img|alert/i);
    expect(sanitize('<a href="javascript:alert(1)">x</a>')).not.toMatch(/javascript/i);
    expect(sanitize('<a href="data:text/html,hi">x</a>')).not.toMatch(/data:/i);
    expect(sanitize('<p style="color:red" onclick="alert(1)">x</p>')).not.toMatch(/style|onclick/i);
  });

  it("keeps allowed tags and safe links", () => {
    const html = '<h3>Title</h3><p><strong>Bold</strong> and <em>em</em></p><ul><li>One</li></ul><blockquote>Q</blockquote><a href="https://teachly.ac">site</a><a href="mailto:a@b.co">mail</a>';
    const clean = sanitize(html);
    expect(clean).toContain("<h3>Title</h3>");
    expect(clean).toContain("<strong>Bold</strong>");
    expect(clean).toContain("<em>em</em>");
    expect(clean).toContain("<li>One</li>");
    expect(clean).toContain("<blockquote>Q</blockquote>");
    expect(clean).toContain("https://teachly.ac");
    expect(clean).toContain("mailto:a@b.co");
  });
});
