import { timingSafeEqual } from "node:crypto";

export async function POST(request: Request) {
  const adminKey = process.env.ADMIN_API_KEY;
  const secret = process.env.ADMIN_TOTP_SECRET;
  const backendURL = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  if (!adminKey || !secret || !backendURL) {
    return Response.json({ error: "Admin TOTP is not configured on the server." }, { status: 503 });
  }

  let submittedKey: unknown;
  try {
    submittedKey = (await request.json() as { apiKey?: unknown }).apiKey;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (typeof submittedKey !== "string") {
    return Response.json({ error: "Admin key is required." }, { status: 400 });
  }

  const supplied = Buffer.from(submittedKey);
  const expected = Buffer.from(adminKey);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return Response.json({ error: "Invalid admin key." }, { status: 401 });
  }

  try {
    const response = await fetch(`${backendURL}/v1/admin/reports`, {
      headers: { Authorization: `Bearer ${adminKey}` },
      cache: "no-store",
    });
    if (!response.ok) {
      return Response.json({ error: "The backend rejected the admin key." }, { status: 502 });
    }
  } catch {
    return Response.json({ error: "Could not reach the backend API." }, { status: 502 });
  }

  const label = encodeURIComponent("Ad Blocker:admin");
  const issuer = encodeURIComponent("Ad Blocker");
  const otpauth = `otpauth://totp/${label}?secret=${encodeURIComponent(secret)}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
  return Response.json(
    { secret, otpauth },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
