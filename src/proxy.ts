import { NextResponse, type NextRequest } from "next/server";
import { ONBOARDED_COOKIE } from "@/lib/onboarded";

/** Phones open the app screens instead of the landing page: the introduction first, then home. */
export function proxy(request: NextRequest) {
  // Tablets don't send "Mobi", so they keep the landing page.
  if (!/Mobi/i.test(request.headers.get("user-agent") ?? "")) return NextResponse.next();
  const path = request.cookies.has(ONBOARDED_COOKIE) ? "/app" : "/onboarding";
  return NextResponse.redirect(new URL(path, request.url));
}

export const config = { matcher: "/" };
