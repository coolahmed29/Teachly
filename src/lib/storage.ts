/** Private-bucket uploads: presign, confirm, and short-lived downloads. */
import { randomUUID } from "node:crypto";
import { HeadObjectCommand, PutObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/api/errors";
import { errors, fill } from "@/lib/messages";
import { assertOwner } from "@/lib/api/handler";
import type { FileKind } from "@/generated/prisma/client";

const MB = 1024 * 1024;

export const FILE_RULES: Record<FileKind, { mimes: string[]; maxBytes: number }> = {
  AVATAR: { mimes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 5 * MB },
  ID_DOCUMENT: { mimes: ["application/pdf", "image/jpeg", "image/png"], maxBytes: 10 * MB },
  CERTIFICATE: { mimes: ["application/pdf", "image/jpeg", "image/png"], maxBytes: 10 * MB },
  DEMO_VIDEO: { mimes: ["video/mp4", "video/quicktime", "video/webm"], maxBytes: 300 * MB },
  LESSON_MATERIAL: { mimes: ["application/pdf", "image/jpeg", "image/png", "image/webp"], maxBytes: 10 * MB },
};

export type ObjectStore = {
  presignPut: (key: string, mime: string) => Promise<string>;
  presignGet: (key: string, ttlSeconds: number) => Promise<string>;
  head: (key: string) => Promise<{ contentLength: number; contentType: string } | null>;
};

export function createMemoryStore(): ObjectStore & { put: (key: string, mime: string, size: number) => void } {
  const objects = new Map<string, { mime: string; size: number }>();
  return {
    put(key, mime, size) {
      objects.set(key, { mime, size });
    },
    async presignPut(key) {
      return `https://upload.test/${encodeURIComponent(key)}`;
    },
    async presignGet(key) {
      return `https://download.test/${encodeURIComponent(key)}`;
    },
    async head(key) {
      const found = objects.get(key);
      if (!found) return null;
      return { contentLength: found.size, contentType: found.mime };
    },
  };
}

export function createS3Store(): ObjectStore {
  const env = getEnv();
  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: true,
    credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
  });
  return {
    async presignPut(key, mime) {
      return getSignedUrl(client, new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, ContentType: mime }), { expiresIn: 900 });
    },
    async presignGet(key, ttlSeconds) {
      return getSignedUrl(client, new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), { expiresIn: ttlSeconds });
    },
    async head(key) {
      try {
        const found = await client.send(new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
        return { contentLength: found.ContentLength ?? 0, contentType: found.ContentType ?? "" };
      } catch {
        return null;
      }
    },
  };
}

let defaultStore: ObjectStore | undefined;
function storeOrDefault(store?: ObjectStore) {
  if (store) return store;
  defaultStore ??= createS3Store();
  return defaultStore;
}

function assertFileAllowed(kind: FileKind, mime: string, size: number) {
  const rule = FILE_RULES[kind];
  if (!rule.mimes.includes(mime)) throw new AppError("VALIDATION", fill(errors.FILE_TYPE, { kind }));
  if (size > rule.maxBytes) {
    throw new AppError("VALIDATION", fill(errors.FILE_SIZE, { kind, limit: `${Math.round(rule.maxBytes / MB)} MB` }));
  }
}

export async function presignUpload(
  ownerId: string,
  input: { kind: FileKind; mime: string; size: number },
  store?: ObjectStore,
) {
  assertFileAllowed(input.kind, input.mime, input.size);
  const storageKey = `${input.kind.toLowerCase()}/${ownerId}/${randomUUID()}`;
  const file = await prisma.file.create({
    data: { ownerId, kind: input.kind, storageKey, mime: input.mime, sizeBytes: input.size, status: "PENDING" },
  });
  const uploadUrl = await storeOrDefault(store).presignPut(storageKey, input.mime);
  return { fileId: file.id, uploadUrl, storageKey };
}

export async function confirmUpload(actorId: string, fileId: string, store?: ObjectStore, bypassOwner = false) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (!bypassOwner) assertOwner(actorId, file.ownerId);
  const head = await storeOrDefault(store).head(file.storageKey);
  if (!head) throw new AppError("VALIDATION", errors.FILE_MISSING);
  if (head.contentType && head.contentType !== file.mime) throw new AppError("VALIDATION", fill(errors.FILE_TYPE, { kind: file.kind }));
  if (head.contentLength > file.sizeBytes) throw new AppError("VALIDATION", fill(errors.FILE_SIZE, { kind: file.kind, limit: `${file.sizeBytes}` }));
  return prisma.file.update({ where: { id: file.id }, data: { status: "READY" } });
}

export async function signedGet(actorId: string, fileId: string, store?: ObjectStore, bypassOwner = false) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file || file.status !== "READY") throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (!bypassOwner) assertOwner(actorId, file.ownerId);
  const url = await storeOrDefault(store).presignGet(file.storageKey, 300);
  return { url, expiresIn: 300 };
}
