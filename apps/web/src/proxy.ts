import { type NextRequest, NextResponse } from 'next/server';

const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'app', 'admin', 'mail', 'smtp']);
const SUBDOMAIN_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;

function extractTenantSubdomain(hostHeader: string): string | null {
  const hostname = hostHeader.split(':')[0]?.trim().toLowerCase() ?? '';
  if (!hostname) {
    return null;
  }

  let candidate: string | null = null;
  if (hostname.endsWith('.localhost')) {
    candidate = hostname.slice(0, -'.localhost'.length);
  } else {
    const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? '').trim().toLowerCase();
    if (rootDomain && hostname.endsWith(`.${rootDomain}`)) {
      candidate = hostname.slice(0, -(rootDomain.length + 1));
    }
  }

  if (!candidate || RESERVED_SUBDOMAINS.has(candidate) || !SUBDOMAIN_SLUG_PATTERN.test(candidate)) {
    return null;
  }

  return candidate;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/t/')
  ) {
    return NextResponse.next();
  }

  const hostHeader =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host;

  const tenantSlug = extractTenantSubdomain(hostHeader);
  if (!tenantSlug) {
    return NextResponse.next();
  }

  const rewrittenUrl = request.nextUrl.clone();
  rewrittenUrl.pathname = pathname === '/' ? `/t/${tenantSlug}` : `/t/${tenantSlug}${pathname}`;
  return NextResponse.rewrite(rewrittenUrl);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
