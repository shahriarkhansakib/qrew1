import { ArrowLeft, Building2, LockKeyhole, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ThemeToggleButton } from '@/components/theme-provider';
import { BrandMark } from './brand-mark';

interface AuthShellProps {
  readonly title: string;
  readonly subtitle: string;
  readonly asideBadge: string;
  readonly asideHeadline: string;
  readonly asideCopy: string;
  readonly domainBadge?: string;
  readonly children: ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  asideBadge,
  asideHeadline,
  asideCopy,
  domainBadge = 'url: qrew.com',
  children,
}: AuthShellProps) {
  return (
    <div className="grid min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:grid-cols-[1.02fr_1fr]">
      {/* Left Enterprise Showcase matching wiring.qrew color-coded tier language */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-[var(--border-default)] bg-[var(--bg-subtle)] p-10 lg:flex">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <BrandMark subtitle="Multi-Tenant SaaS Platform" />
          <div className="qrew-domain-badge">
            <span className="qrew-domain-dot" aria-hidden="true" />
            <span>{domainBadge}</span>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-link)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-default)]" />
            <span>{asideBadge}</span>
          </span>
          <h2 className="text-3xl font-extrabold tracking-[-0.6px] text-[var(--text-primary)]">
            {asideHeadline}
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[var(--text-muted)]">{asideCopy}</p>

          <div className="grid gap-3 pt-2">
            <div className="qrew-card-surface flex items-start gap-3 p-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#eff6ff] text-[#2563eb] dark:bg-[rgba(37,99,235,0.2)] dark:text-[#60a5fa]">
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                  Platform Scope · Governance
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Dedicated operator plane with TOTP 2FA enforcement and cross-platform audit logs.
                </div>
              </div>
            </div>

            <div className="qrew-card-surface flex items-start gap-3 p-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#f5f3ff] text-[#7c3aed] dark:bg-[rgba(124,58,237,0.2)] dark:text-[#a78bfa]">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                  Tenant Scope · Organization Isolation
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Manage organizations, regional offices, email invitations, and custom RBAC roles.
                </div>
              </div>
            </div>

            <div className="qrew-card-surface flex items-start gap-3 p-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#f0fdfa] text-[#0f766e] dark:bg-[rgba(13,148,136,0.2)] dark:text-[#2dd4bf]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                  Office Scope · Branch Operations
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Office-specific permissions, member assignments, and immediate revocation checks.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[var(--text-muted)]">
          Qrew Office Operations · Secure by default
        </div>
      </aside>

      {/* Right Interactive Form Column */}
      <div className="flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3">
          <Link href="/" className="qrew-topbar-dashed-btn">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          <ThemeToggleButton variant="landing" />
        </div>

        <main className="mx-auto my-8 w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <BrandMark subtitle="Multi-Tenant Office Management" />
          </div>

          <section className="qrew-card-surface p-6 sm:p-8">
            <div className="mb-6 space-y-1.5">
              <h1 className="text-2xl font-bold tracking-[-0.4px] text-[var(--text-primary)]">
                {title}
              </h1>
              <p className="text-[13px] text-[var(--text-muted)]">{subtitle}</p>
            </div>
            {children}
          </section>
        </main>

        <footer className="mx-auto w-full max-w-md text-center text-xs text-[var(--text-muted)]">
          Protected by Qrew same-origin session security
        </footer>
      </div>
    </div>
  );
}
