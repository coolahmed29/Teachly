/** AES-GCM round trip using the configured key. */
import { describe, expect, it } from "vitest";
import { decrypt, encrypt } from "@/lib/crypto";

describe("crypto", () => {
  it("decrypts back to the original text", () => {
    const secret = "IBAN PK00 TEACHLY 0001";
    const cipher = encrypt(secret);
    expect(cipher).not.toContain(secret);
    expect(decrypt(cipher)).toBe(secret);
    expect(decrypt(encrypt(""))).toBe("");
  });
});
