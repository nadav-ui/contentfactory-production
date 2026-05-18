import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = "cf-access";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const granted =
    request.cookies.get(COOKIE_NAME)?.value === process.env.SHARED_PASSWORD;

  if (pathname.startsWith("/login")) {
    if (granted) return NextResponse.redirect(new URL("/dashboard", request.url));
    return NextResponse.next();
  }

  if (!granted) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
