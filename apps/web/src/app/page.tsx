import { ArrowRight, Building2, CheckCircle2, LockKeyhole, ShieldCheck, Users } from 'lucide-react';
import Link from 'next/link';
import { ThemeToggleButton } from '@/components/theme-provider';
import { BrandMark } from '@/components/ui/brand-mark';
import { getServerAccessContext } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

const RIBBON_METRICS = [
  {
    value: '3 Isolated Scopes',
    label: 'Platform -> Tenant -> Office',
  },
  {
    value: 'Server-Enforced',
    label: 'Per-request PostgreSQL authz checks',
  },
  {
    value: 'Tamper-Evident',
    label: 'Chronological audit activity trail',
  },
  {
    value: 'Contextual RBAC',
    label: 'Custom tenant & office role policies',
  },
] as const;

const CAPABILITIES = [
  {
    icon: (
      <Building2
        className="h-[18px] w-[18px] text-[#7c3aed] dark:text-[#a78bfa]"
        aria-hidden="true"
      />
    ),
    title: 'Multi-Tenant & Multi-Office Structure',
    description:
      'Isolate organizations at every data boundary while managing regional offices, memberships, and scoped office roles from one workspace.',
  },
  {
    icon: (
      <Users className="h-[18px] w-[18px] text-[#0f766e] dark:text-[#2dd4bf]" aria-hidden="true" />
    ),
    title: 'Enterprise RBAC & Email Invitations',
    description:
      'Compose custom tenant or office roles across granular module permissions and onboard teammates via verified email invitations.',
  },
  {
    icon: (
      <ShieldCheck
        className="h-[18px] w-[18px] text-[#2563eb] dark:text-[#60a5fa]"
        aria-hidden="true"
      />
    ),
    title: 'Platform Governance & Audit Telemetry',
    description:
      'Enforce TOTP two-factor authentication policies across operators and trace sensitive tenant, office, and membership events in real time.',
  },
] as const;

export default async function HomePage() {
  const access = await getServerAccessContext();
  const workspaceHref = access?.defaultRedirectPath ?? '/dashboard';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--qrew-bg)] text-[var(--qrew-text)]">
      {/* Sticky Navbar matching wiring.qrew/interfaces/landing */}
      <header className="sticky top-0 z-30 border-b border-[var(--qrew-border)] bg-[var(--qrew-bg)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center">
              <BrandMark />
            </Link>
          </div>

          <div className="hidden sm:flex">
            <div className="qrew-domain-badge">
              <span className="qrew-domain-dot" aria-hidden="true" />
              <span>url: qrew.com</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {access ? (
              <span className="hidden rounded-full border border-[var(--color-success-border)] bg-[var(--color-success-bg)] px-3 py-1 text-xs font-medium text-[var(--color-success)] md:inline-flex">
                Signed in as {access.user.email}
              </span>
            ) : null}

            <ThemeToggleButton variant="landing" />

            {access ? (
              <Link
                href={workspaceHref}
                className="qrew-btn-primary h-8 px-3.5 text-[13px] font-semibold"
              >
                <span>Continue to workspace</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <nav aria-label="Header authentication" className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="qrew-btn-secondary h-8 px-3.5 text-[13px] font-semibold"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="qrew-btn-primary h-8 px-3.5 text-[13px] font-semibold"
                >
                  Create account
                </Link>
              </nav>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        className="border-b border-[var(--qrew-border)] py-14 text-center sm:py-20"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, var(--qrew-surface-muted) 0%, var(--qrew-bg) 70%)',
        }}
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] px-3.5 py-1.5 text-xs font-semibold text-[var(--panel-accent)]">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Multi-Tenant B2B Office Management Platform</span>
          </div>

          <h1 className="mx-auto mb-5 max-w-[860px] text-3xl leading-[1.15] font-extrabold tracking-[-1px] text-[var(--qrew-text)] sm:text-[44px]">
            Qrew — Hierarchical Multi-Tenant Access Control &amp; Operations
          </h1>

          <p className="mx-auto mb-9 max-w-[680px] text-base leading-relaxed text-[var(--qrew-muted)] sm:text-[17px]">
            Run multi-office operations with server-enforced tenant isolation, granular custom
            roles, auditable team access, and dedicated platform oversight.
          </p>

          <nav
            aria-label="Account entry"
            className="mb-12 flex flex-wrap items-center justify-center gap-3.5"
          >
            {access ? (
              <Link
                href={workspaceHref}
                className="qrew-btn-primary h-11 px-6 text-[14.5px] font-semibold"
              >
                <span>Continue to workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="qrew-btn-primary h-11 px-6 text-[14.5px] font-semibold"
                >
                  <span>Access workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/register"
                  className="qrew-btn-secondary h-11 px-6 text-[14.5px] font-semibold"
                >
                  Get started free
                </Link>
              </>
            )}
          </nav>

          {/* Hero Metrics Ribbon */}
          <div className="mx-auto grid max-w-[960px] grid-cols-1 gap-4 rounded-lg border border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] px-6 py-5 text-left sm:grid-cols-2 lg:grid-cols-4">
            {RIBBON_METRICS.map((item) => (
              <div key={item.value} className="flex flex-col gap-1">
                <div className="text-[17px] font-bold text-[var(--qrew-text)]">{item.value}</div>
                <div className="text-xs text-[var(--qrew-muted)]">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities & Guarantees */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 space-y-8 px-4 py-12 sm:px-6">
        <section aria-label="Platform capabilities" className="grid gap-5 md:grid-cols-3">
          {CAPABILITIES.map((item) => (
            <article
              key={item.title}
              className="flex flex-col gap-3 rounded-lg border border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] p-6 transition-all hover:-translate-y-0.5 hover:border-[var(--panel-accent)] hover:shadow-sm"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--qrew-border-subtle)] bg-[var(--qrew-surface)]">
                {item.icon}
              </div>
              <h2 className="text-[15px] font-bold text-[var(--qrew-text)]">{item.title}</h2>
              <p className="text-[13px] leading-relaxed text-[var(--qrew-muted)]">
                {item.description}
              </p>
            </article>
          ))}
        </section>

        <section className="qrew-card-surface p-6">
          <h2 className="text-xs font-bold tracking-[0.8px] text-[var(--panel-accent)] uppercase">
            Security &amp; Operations Guarantee
          </h2>
          <ul className="mt-4 grid gap-3 text-[13.5px] text-[var(--qrew-text)] md:grid-cols-3">
            <li className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]"
                aria-hidden="true"
              />
              <span>Strict tenant and office access boundaries validated per request</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]"
                aria-hidden="true"
              />
              <span>Immediate revocation of member and office permissions</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]"
                aria-hidden="true"
              />
              <span>Live tenant telemetry and global platform audit stream</span>
            </li>
          </ul>
        </section>
      </main>

      <footer className="border-t border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] py-6">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-3 px-4 text-xs text-[var(--qrew-muted)] sm:flex-row sm:px-6">
          <span>Qrew — Enterprise Multi-Tenant Access Control Platform</span>
          <span>Same-origin session security &amp; PostgreSQL row isolation</span>
        </div>
      </footer>
    </div>
  );
}
