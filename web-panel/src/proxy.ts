import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/session";

const SESSION_COOKIE = "adblocker_admin";

export function proxy(request: NextRequest) {
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  const adminKey = process.env.ADMIN_API_KEY;
  const signedIn = verifyAdminSession(session, adminKey);
  const onLoginPage = request.nextUrl.pathname === "/login";

  if (!signedIn && !onLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (signedIn && onLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
