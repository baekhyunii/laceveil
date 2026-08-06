import { NextResponse, type NextRequest } from "next/server";

const publicPaths = ["/account/login", "/account/register"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  const session = request.cookies.get("__session")?.value;

  if (pathname.startsWith("/account")) {
    if (!session) {
      const loginUrl = new URL("/account/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // /secure-admin-panel routes are protected client-side by AdminLayout
  // (checks userProfile.admin === true and redirects non-admins)
  if (pathname.startsWith("/secure-admin-panel")) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/secure-admin-panel/:path*"],
};
