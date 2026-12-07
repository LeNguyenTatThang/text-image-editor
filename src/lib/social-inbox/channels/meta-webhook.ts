import { Buffer } from "node:buffer";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { WebhookVerificationInput } from "./types";

const SIGNATURE_PREFIX = "sha256=";

function getHeader(
  headers: Record<string, string | undefined>,
  name: string
): string | undefined {
  const target = name.toLowerCase();

  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) return value;
  }

  return undefined;
}

function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");

  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function safeEqualText(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");

  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function verifyMetaSignature(
  input: WebhookVerificationInput,
  appSecret: string
): boolean {
  const signature = getHeader(input.headers, "x-hub-signature-256");
  if (!signature?.startsWith(SIGNATURE_PREFIX)) return false;

  const provided = signature.slice(SIGNATURE_PREFIX.length).trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(provided)) return false;

  const expected = createHmac("sha256", appSecret)
    .update(input.rawBody, "utf8")
    .digest("hex");

  return safeEqualHex(provided, expected);
}

export function verifyMetaSubscription(
  query: Record<string, string | undefined>,
  verifyToken: string
): string | null {
  const mode = query["hub.mode"];
  const token = query["hub.verify_token"];
  const challenge = query["hub.challenge"];

  if (mode !== "subscribe" || !token || !challenge) return null;
  return safeEqualText(token, verifyToken) ? challenge : null;
}
