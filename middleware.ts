import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
    // Explicitly check for both secure and insecure cookies if needed, but getToken usually handles it.
  });

  const path = req.nextUrl.pathname;

  console.log(
    `[Middleware] Path: ${path}, Token found: ${!!token}, Role: ${token?.role}`,
  );

  // Public paths that might be matched but don't require auth (e.g. static assets if matched)
  if (path.startsWith("/_next") || path.startsWith("/static")) {
    return NextResponse.next();
  }

  // -----------------------------------------------------------------------------
  // Role-Based Access Control
  // -----------------------------------------------------------------------------

  // Common redirect login
  const loginUrl = new URL("/login", req.url);
  loginUrl.searchParams.set("callbackUrl", path);

  // 1. Dashboard Routes
  if (path.startsWith("/dashboard")) {
    if (!token) {
      return NextResponse.redirect(loginUrl);
    }

    const role = token.role as string;
    const roles = (token.roles as string[]) || [];

    if (
      path.startsWith("/dashboard/admin") &&
      role !== "ADMIN" &&
      !roles.includes("ADMIN")
    ) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    if (
      path.startsWith("/dashboard/artisan") &&
      role !== "ARTISAN" &&
      !roles.includes("ARTISAN")
    ) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  }

  // 2. Admin Routes
  if (path.startsWith("/admin")) {
    if (!token) {
      return NextResponse.redirect(loginUrl);
    }
    const role = token.role as string;
    const roles = (token.roles as string[]) || [];

    if (role !== "ADMIN" && !roles.includes("ADMIN")) {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  // 3. Artisan Routes
  if (path.startsWith("/artisan")) {
    if (!token) {
      // Log headers for debugging
      console.log(
        "[Middleware] Missing token for /artisan. Cookies:",
        req.cookies.getAll().map((c) => c.name),
      );
      return NextResponse.redirect(loginUrl);
    }
    const role = token.role as string;
    const roles = (token.roles as string[]) || [];

    if (role !== "ARTISAN" && !roles.includes("ARTISAN")) {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  // 4. Buyer Routes
  if (path.startsWith("/buyer")) {
    if (!token) {
      return NextResponse.redirect(loginUrl);
    }
    // No strict role check for buyer as it's the base role, but could add if needed
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*", "/artisan/:path*", "/buyer/:path*"],
};
