import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  const expectedKey = process.env.ADMIN_API_KEY;
  const backendURL = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  if (!expectedKey || !backendURL) {
    return Response.json(
      { error: "Set ADMIN_API_KEY and BACKEND_API_URL in the panel server environment." },
      { status: 503 }
    );
  }

  let submittedKey = "";
  try {
    const body = (await request.json()) as { apiKey?: string };
    if (typeof body.apiKey !== "string") {
      return Response.json({ error: "Admin key is required." }, { status: 400 });
    }
    submittedKey = body.apiKey;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const supplied = Buffer.from(submittedKey);
  const expected = Buffer.from(expectedKey);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return Response.json({ error: "Invalid admin key." }, { status: 401 });
  }

  try {
    const backendResponse = await fetch(`${backendURL}/v1/admin/reports`, {
      headers: { Authorization: `Bearer ${expectedKey}` },
      cache: "no-store",
    });
    if (!backendResponse.ok) {
      return Response.json({ error: "The backend rejected the admin key." }, { status: 502 });
    }
  } catch {
    return Response.json({ error: "Could not reach the backend API." }, { status: 502 });
  }

  const cookieStore = await cookies();
  cookieStore.set("adblocker_admin", expectedKey, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 2 * 60 * 60,
  });
  return Response.json({ ok: true });
}

