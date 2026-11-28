import { cookies } from "next/headers";
import { verifyAdminSession } from "@/lib/session";

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxy(request: Request, context: RouteContext) {
  const session = (await cookies()).get("adblocker_admin")?.value;
  const adminKey = process.env.ADMIN_API_KEY;
  if (!verifyAdminSession(session, adminKey)) {
    return Response.json({ error: "Sign in to continue." }, { status: 401 });
  }

  const backendURL = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  if (!backendURL) return Response.json({ error: "BACKEND_API_URL is not configured." }, { status: 503 });

  const { path } = await context.params;
  const key = path.join("/");
  let backendPath: string;
  if (key === "blocklist" && request.method === "GET") backendPath = "/v1/blocklist";
  else if (key === "blocklist" && request.method === "POST") backendPath = "/v1/admin/blocklist";
  else if (key.startsWith("blocklist/") && request.method === "DELETE") {
    backendPath = `/v1/admin/blocklist/${encodeURIComponent(key.slice("blocklist/".length))}`;
  } else if (key === "reports" && request.method === "GET") backendPath = "/v1/admin/reports";
  else if (/^reports\/\d+$/.test(key) && request.method === "PATCH") {
    backendPath = `/v1/admin/reports/${key.slice("reports/".length)}`;
  } else if (key === "audit" && request.method === "GET") backendPath = "/v1/admin/audit";
  else if (key === "summary" && request.method === "GET") backendPath = "/v1/admin/summary";
  else if (key === "settings" && request.method === "GET") backendPath = "/v1/admin/settings";
  else if (key === "settings" && request.method === "PUT") backendPath = "/v1/admin/settings";
  else if (key === "rules" && request.method === "GET") backendPath = "/v1/rules";
  else if (key === "protected-senders" && request.method === "POST") backendPath = "/v1/admin/protected-senders";
  else if (key.startsWith("protected-senders/") && request.method === "DELETE") {
    backendPath = `/v1/admin/protected-senders/${encodeURIComponent(key.slice("protected-senders/".length))}`;
  } else {
    return Response.json({ error: "Unknown admin API endpoint." }, { status: 404 });
  }

  try {
    const response = await fetch(`${backendURL}${backendPath}`, {
      method: request.method,
      headers: {
        Authorization: `Bearer ${adminKey}`,
        ...(request.headers.get("content-type")
          ? { "Content-Type": request.headers.get("content-type")! }
          : {}),
      },
      ...(request.method === "POST" || request.method === "PATCH" || request.method === "PUT"
        ? { body: await request.text() }
        : {}),
      cache: "no-store",
    });
    const body = await response.text();
    return new Response(body || null, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
    });
  } catch {
    return Response.json({ error: "Could not reach the backend API." }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
