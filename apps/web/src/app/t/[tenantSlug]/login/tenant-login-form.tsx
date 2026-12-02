'use client';

import type { TenantPortalAccessContextDto, TenantPortalSummaryDto } from '@qrew/contracts';
import { Building2, MapPin, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { AuthShell } from '@/components/ui/auth-shell';
import { AlertBanner } from '@/components/ui/toast-banner';
import { readApiErrorMessage } from '@/lib/ui-utils';

const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_USER_PASSWORD ?? 'QrewDemo#2026!';

const PORTAL_DEMO_MEMBERS: Record<
  string,
  ReadonlyArray<{
    readonly id: string;
    readonly role: string;
    readonly email: string;
    readonly layer: 'tenant' | 'office';
  }>
> = {
  'acme-global': [
    {
      id: 'tenant-admin',
      role: 'tenant_admin · Acme Global',
      email: 'tenant.admin.demo@qrew.local',
      layer: 'tenant',
    },
    {
      id: 'office',
      role: 'office_manager · Dhaka HQ',
      email: 'office.demo@qrew.local',
      layer: 'office',
    },
    {
      id: 'office-member',
      role: 'office_member · Dhaka HQ',
      email: 'office.member.demo@qrew.local',
      layer: 'office',
    },
    {
      id: 'office-ctg',
      role: 'office_manager · Chattogram Hub',
      email: 'office.ctg.demo@qrew.local',
      layer: 'office',
    },
  ],
  'beta-ventures': [
    {
      id: 'office-beta',
      role: 'office_manager · Sylhet Branch',
      email: 'office.beta.demo@qrew.local',
      layer: 'office',
    },
  ],
};

interface TenantLoginFormProps {
  readonly tenant: TenantPortalSummaryDto;
  readonly showDemoCredentials: boolean;
}

export function TenantLoginForm({ tenant, showDemoCredentials }: TenantLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const demoMembers = showDemoCredentials ? (PORTAL_DEMO_MEMBERS[tenant.slug] ?? []) : [];

  async function performLogin(targetEmail: string, targetPassword: string) {
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/v1/t/${encodeURIComponent(tenant.slug)}/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: targetEmail.trim(),
          password: targetPassword,
        }),
      });

      if (!res.ok) {
        setErrorMessage(await readApiErrorMessage(res, 'Sign in failed'));
        return;
      }

      const context = (await res.json()) as TenantPortalAccessContextDto;
      router.push(context.defaultRedirectPath);
      router.refresh();
    } catch {
      setErrorMessage('Network error while signing in to tenant workspace');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await performLogin(email, password);
  }

  return (
    <AuthShell
      title={`Sign in to ${tenant.name}`}
      subtitle={`Access your team workspace at /t/${tenant.slug} using your organization member credentials.`}
      asideBadge={`${tenant.name} · Sub-Platform`}
      asideHeadline="Dedicated Tenant Member Portal"
      asideCopy="Member accounts on this sub-platform are scoped strictly to this organization and its assigned regional offices."
      domainBadge={`url: qrew.org/t/${tenant.slug}`}
    >
      <div className="space-y-5">
        {tenant.status === 'suspended' ? (
          <AlertBanner
            tone="warning"
            message={`${tenant.name} is currently suspended by platform administration.`}
          />
        ) : null}

        {errorMessage ? (
          <AlertBanner
            tone="error"
            testId="tenant-login-error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="tenant-login-email" className="qrew-label">
              Member email
            </label>
            <input
              id="tenant-login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              data-testid="tenant-login-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member@company.com"
              className="qrew-input"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tenant-login-password" className="qrew-label">
                Password
              </label>
              <Link
                href={`/t/${tenant.slug}/forgot-password`}
                data-testid="tenant-forgot-password-link"
                className="text-xs font-medium text-[var(--panel-accent)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="tenant-login-password"
              name="password"
              required
              autoComplete="current-password"
              testId="tenant-login-password"
              value={password}
              onChange={setPassword}
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            data-testid="tenant-login-submit"
            className="qrew-btn-primary w-full"
          >
            {submitting ? 'Signing in...' : `Sign in to ${tenant.name}`}
          </button>
        </form>

        {demoMembers.length > 0 ? (
          <div className="qrew-nested-surface space-y-2.5 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--qrew-text)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--panel-accent)]" aria-hidden="true" />
              <span>Demo members in {tenant.name}</span>
            </div>
            <div className="space-y-2">
              {demoMembers.map((demo) => (
                <div
                  key={demo.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--qrew-border)] bg-[var(--qrew-surface)] px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--qrew-text)]">
                      {demo.layer === 'tenant' ? (
                        <Building2 className="h-3 w-3 text-[#7c3aed]" aria-hidden="true" />
                      ) : (
                        <MapPin className="h-3 w-3 text-[#0f766e]" aria-hidden="true" />
                      )}
                      <span>{demo.role}</span>
                    </div>
                    <div className="truncate font-mono text-[11px] text-[var(--qrew-muted)]">
                      {demo.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid={`fill-portal-demo-${demo.id}`}
                      onClick={() => {
                        setEmail(demo.email);
                        setPassword(DEMO_PASSWORD);
                      }}
                      className="qrew-btn-compact"
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      data-testid={`launch-portal-demo-${demo.id}`}
                      onClick={() => {
                        setEmail(demo.email);
                        setPassword(DEMO_PASSWORD);
                        void performLogin(demo.email, DEMO_PASSWORD);
                      }}
                      className="qrew-btn-compact border-[var(--panel-accent-hover)] bg-[var(--panel-accent-light)] text-[var(--panel-accent)]"
                    >
                      Launch
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="border-t border-[var(--qrew-border-subtle)] pt-4 text-center text-xs text-[var(--qrew-muted)]">
          Tenant owner or universal platform user?{' '}
          <Link href="/login" className="font-semibold text-[var(--panel-accent)] hover:underline">
            Sign in on Qrew Main Platform
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
