
import { NextResponse } from "next/server";
import { normalizeRoutePath } from "@/lib/seo/routeRules";

/**
 * Middleware Configuration
 *
 * Supported domains:
 * - premindustries.in
 * - www.premindustries.in
 * - premindustries.net
 * - www.premindustries.net
 *
 * Both domains serve the same application.
 * No cross-domain redirects are performed.
 */

// Detect static file paths
const FILE_EXTENSION_REGEX = /\/[^/]+\.[^/]+$/;

// Detect multiple consecutive slashes
const MULTIPLE_SLASHES_REGEX = /\/{2,}/g;

/**
 * Check whether the request originates from
 * a local development or preview environment.
 */
function isLocalEnvironment(hostname) {
  const host = hostname.toLowerCase();

  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.includes(".devtunnels.") ||
    host.includes(".ngrok.")
  );
}

/**
 * Normalize request pathname.
 *
 * - Preserve paths containing file extensions
 * - Remove duplicate slashes
 * - Apply existing SEO route normalization
 */
function getNormalizedPathname(pathname) {
  if (FILE_EXTENSION_REGEX.test(pathname)) {
    return pathname.replace(
      MULTIPLE_SLASHES_REGEX,
      "/"
    );
  }

  return normalizeRoutePath(pathname);
}

/**
 * Main Next.js Middleware
 */
export function middleware(request) {
  const { nextUrl } = request;

  const hostname = nextUrl.hostname;
  const pathname = nextUrl.pathname;

  // 1. Skip local development environments
  if (isLocalEnvironment(hostname)) {
    return NextResponse.next();
  }

  // 2. Normalize URL pathname
  const normalizedPathname =
    getNormalizedPathname(pathname);

  // 3. Continue if no normalization is needed
  if (normalizedPathname === pathname) {
    return NextResponse.next();
  }

  // 4. Clone original URL
  // Preserves:
  // - Original hostname
  // - Original protocol
  // - Query parameters
  const redirectUrl = nextUrl.clone();

  // 5. Update only the pathname
  redirectUrl.pathname = normalizedPathname;

  // 6. Redirect only for path normalization
  // Never redirect between .in and .net
  return NextResponse.redirect(
    redirectUrl,
    308
  );
}

/**
 * Middleware Matcher
 *
 * Exclude Next.js static assets and favicon.
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
