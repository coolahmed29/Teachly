/** AES-256-GCM encryption for sensitive values such as bank details. */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { getEnv } from "@/lib/env";

function key() {
  return Buffer.from(getEnv().ENCRYPTION_KEY, "hex");
}

function encode(value: Buffer) {
  return value.toString("base64").replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function decode(value: string) {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (value.length % 4)) % 4);
  return Buffer.from(padded, "base64");
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [encode(iv), encode(tag), encode(data)].join(".");
}

export function decrypt(payload: string): string {
  const [iv, tag, data] = payload.split(".");
  if (iv === undefined || tag === undefined || data === undefined || !iv || !tag) {
    throw new Error("INVALID_CIPHERTEXT");
  }
  const decipher = createDecipheriv("aes-256-gcm", key(), decode(iv));
  decipher.setAuthTag(decode(tag));
  return Buffer.concat([decipher.update(decode(data)), decipher.final()]).toString("utf8");
}
