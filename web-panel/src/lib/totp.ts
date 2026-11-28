import { createHmac, timingSafeEqual } from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function decodeBase32(value: string): Buffer | null {
  const normalized = value.toUpperCase().replace(/[\s=-]/g, "");
  if (!normalized || !/^[A-Z2-7]+$/.test(normalized)) return null;

  let bits = 0;
  let accumulator = 0;
  const output: number[] = [];
  for (const char of normalized) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index < 0) return null;
    accumulator = (accumulator << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      output.push((accumulator >> bits) & 0xff);
    }
  }
  return Buffer.from(output);
}

function codeAt(secret: Buffer, counter: bigint): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", secret).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

export function verifyTotp(base32Secret: string, submittedCode: string, now = Date.now()): boolean {
  const secret = decodeBase32(base32Secret);
  if (!secret || secret.length < 16 || !/^\d{6}$/.test(submittedCode)) return false;

  const counter = BigInt(Math.floor(now / 30_000));
  for (const offset of [-1n, 0n, 1n]) {
    const expected = Buffer.from(codeAt(secret, counter + offset));
    const supplied = Buffer.from(submittedCode);
    if (timingSafeEqual(expected, supplied)) return true;
  }
  return false;
}
