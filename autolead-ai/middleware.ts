import { NextResponse, type NextRequest } from "next/server";

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (
    path === "/"
    || path.startsWith("/services/")
    || path === "/privacy"
    || path === "/api/leads/ingest"
    || path === "/api/reporting/sync"
    || path === "/api/cron/run-agents"
  ) return NextResponse.next();

  const username = process.env.APP_AUTH_USERNAME;
  const password = process.env.APP_AUTH_PASSWORD;
  if (!username || !password) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return NextResponse.json({ error: "APP_AUTH_USERNAME and APP_AUTH_PASSWORD must be configured." }, { status: 503 });
  }

  const authorization = request.headers.get("authorization") ?? "";
  const encoded = authorization.startsWith("Basic ") ? authorization.slice(6) : "";
  let supplied = "";
  try {
    supplied = atob(encoded);
  } catch {
    supplied = "";
  }
  const separator = supplied.indexOf(":");
  const suppliedUsername = separator >= 0 ? supplied.slice(0, separator) : "";
  const suppliedPassword = separator >= 0 ? supplied.slice(separator + 1) : "";
  if (!constantTimeEqual(suppliedUsername, username) || !constantTimeEqual(suppliedPassword, password)) {
    return new Response("Authentication required.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="AutoLead AI", charset="UTF-8"', "Cache-Control": "no-store" },
    });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};