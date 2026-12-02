'use client';

import type { AuthenticatedUserDto, TenantWithRoleDto } from '@qrew/contracts';
import {
  Activity,
  ArrowUpRight,
  Building2,
  Globe2,
  KeyRound,
  LayoutDashboard,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type MouseEvent, useState } from 'react';
import { AppShell, type AppShellNavItem } from '@/components/ui/app-shell';
import { StatCard } from '@/components/ui/stat-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';
import { getInitials, readApiErrorMessage, toSlugSuggestion } from '@/lib/ui-utils';

type HubTab = 'hub' | 'tenants';

interface UniversalHubProps {
  readonly initialUser: AuthenticatedUserDto;
  readonly initialTenants: TenantWithRoleDto[];
}

export function UniversalHub({ initialUser, initialTenants }: UniversalHubProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<HubTab>('hub');
  const [tenants, setTenants] = useState<TenantWithRoleDto[]>(initialTenants);
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [tenantSlugTouched, setTenantSlugTouched] = useState(false);
  const [submittingTenant, setSubmittingTenant] = useState(false);
  const [openingSlug, setOpeningSlug] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const filteredTenants = tenants.filter((tenant) => {
    const q = tenantSearch.trim().toLowerCase();
    if (!q) return true;
    return tenant.name.toLowerCase().includes(q) || tenant.slug.toLowerCase().includes(q);
  });

  const ownedTenantsCount = tenants.filter((t) => t.roleKey === 'tenant_owner').length;
  const activeTenantsCount = tenants.filter((t) => t.status === 'active').length;

  async function handleSignOut() {
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  }

  async function handleNavigateToTenant(
    event: MouseEvent<HTMLAnchorElement>,
    slug: string,
    targetPath: string,
    trackOpeningState: boolean,
  ) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    event.preventDefault();
    if (trackOpeningState) {
      setOpeningSlug(slug);
    }
    setErrorMessage(null);

    try {
      // Clear any previous tenant-local cookie so the universal account session takes effect cleanly.
      await fetch(`/api/v1/t/${encodeURIComponent(slug)}/auth/logout`, {
        method: 'POST',
        credentials: 'same-origin',
        signal: AbortSignal.timeout(1500),
      });
    } catch {
      // Safe to continue; full navigation renders the server-side access check directly.
    } finally {
      if (trackOpeningState) {
        setOpeningSlug(null);
      }
    }

    window.location.assign(targetPath);
  }

  async function handleCreateTenant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingTenant(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch('/api/v1/tenants', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          name: tenantName.trim(),
          slug: tenantSlug.trim().toLowerCase(),
        }),
      });

      if (!res.ok) {
        setErrorMessage(await readApiErrorMessage(res, 'Failed to create tenant'));
        return;
      }

      const created = (await res.json()) as TenantWithRoleDto;
      setTenants((prev) => [...prev, created]);
      setTenantName('');
      setTenantSlug('');
      setTenantSlugTouched(false);
      setSuccessMessage(`Organization "${created.name}" created at /t/${created.slug}.`);
    } catch {
      setErrorMessage('Network error while creating tenant');
    } finally {
      setSubmittingTenant(false);
    }
  }

  const navItems: AppShellNavItem[] = [
    {
      key: 'hub',
      label: 'Universal Hub',
      testId: 'nav-tab-hub',
      icon: <LayoutDashboard className="h-[18px] w-[18px]" aria-hidden="true" />,
      active: activeTab === 'hub',
      onClick: () => setActiveTab('hub'),
    },
    {
      key: 'organizations',
      label: 'My Tenants',
      testId: 'nav-tab-tenants',
      icon: <Building2 className="h-[18px] w-[18px]" aria-hidden="true" />,
      active: activeTab === 'tenants',
      badge: `${tenants.length}`,
      dividerBefore: true,
      onClick: () => setActiveTab('tenants'),
    },
  ];

  function renderOrganizationsCard(colClassName: string) {
    return (
      <div className={`qrew-card-surface flex flex-col ${colClassName}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--qrew-border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-4 w-4 text-[var(--panel-accent)]" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-[var(--qrew-text)]">
              Your Organizations ({filteredTenants.length})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {tenants.length > 3 || activeTab === 'tenants' ? (
              <div className="relative w-full sm:w-56">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--qrew-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Filter tenants"
                  placeholder="Filter organizations..."
                  value={tenantSearch}
                  onChange={(e) => setTenantSearch(e.target.value)}
                  className="qrew-input pl-8 text-xs"
                />
              </div>
            ) : null}
            {activeTab === 'tenants' ? (
              <button
                type="button"
                onClick={() => setActiveTab('hub')}
                className="qrew-btn-compact"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create tenant</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex-1 p-5">
          {tenants.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--qrew-border-strong)] bg-[var(--qrew-surface-nested)] p-8 text-center text-sm text-[var(--qrew-muted)]">
              No tenants yet. Create your first organization{' '}
              {activeTab === 'tenants' ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('hub')}
                  className="font-semibold text-[var(--panel-accent)] hover:underline"
                >
                  from Universal Hub
                </button>
              ) : (
                'using the form on the right'
              )}
              .
            </div>
          ) : filteredTenants.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--qrew-border-strong)] bg-[var(--qrew-surface-nested)] p-8 text-center text-sm text-[var(--qrew-muted)]">
              No organizations match &ldquo;{tenantSearch}&rdquo;.
            </div>
          ) : (
            <ul data-testid="tenant-list" className="space-y-3">
              {filteredTenants.map((tenant) => {
                const workspacePath = `/t/${tenant.slug}/dashboard`;
                const monitoringPath = `/t/${tenant.slug}/monitoring`;
                return (
                  <li
                    key={tenant.id}
                    data-testid={`tenant-item-${tenant.slug}`}
                    data-tenant-id={tenant.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--qrew-border)] bg-[var(--qrew-surface)] px-4 py-3.5 transition-all hover:border-[var(--panel-accent)]"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={workspacePath}
                          onClick={(e) =>
                            void handleNavigateToTenant(e, tenant.slug, workspacePath, true)
                          }
                          className="truncate text-sm font-semibold text-[var(--qrew-text)] transition-colors hover:text-[var(--panel-accent)] hover:underline"
                        >
                          {tenant.name}
                        </a>
                        <StatusBadge value={tenant.roleKey} />
                        <StatusBadge value={tenant.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--qrew-muted)]">
                        <span>Sub-platform:</span>
                        <a
                          href={workspacePath}
                          onClick={(e) =>
                            void handleNavigateToTenant(e, tenant.slug, workspacePath, true)
                          }
                          className="rounded-[4px] border border-[var(--qrew-border-subtle)] bg-[var(--qrew-surface-muted)] px-1.5 py-0.5 font-mono text-[11px] transition-colors hover:border-[var(--panel-accent)] hover:text-[var(--panel-accent)]"
                        >
                          /t/{tenant.slug}
                        </a>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={monitoringPath}
                        onClick={(e) =>
                          void handleNavigateToTenant(e, tenant.slug, monitoringPath, false)
                        }
                        data-testid={`open-tenant-monitoring-${tenant.slug}`}
                        className="qrew-btn-compact"
                      >
                        <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Monitoring</span>
                      </a>
                      <a
                        href={workspacePath}
                        onClick={(e) =>
                          void handleNavigateToTenant(e, tenant.slug, workspacePath, true)
                        }
                        data-testid={`open-tenant-workspace-${tenant.slug}`}
                        className="qrew-btn-primary py-1.5 text-xs"
                      >
                        <span>{openingSlug === tenant.slug ? 'Opening...' : 'Open workspace'}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    );
  }

  return (
    <AppShell
      testId="universal-account-hub"
      workspace="tenant"
      scopeLabel="Main Platform"
      brandName="Qrew"
      brandMonogram="Q"
      domainBadgeText="qrew.org/hub"
      title={activeTab === 'tenants' ? 'My Tenants' : 'Universal Account Hub'}
      subtitle={
        <div className="flex flex-wrap items-center gap-2">
          <span>Signed in as</span>
          <strong className="text-[var(--qrew-text)]">{initialUser.name}</strong>
          <span className="rounded-[4px] border border-[#bfdbfe] bg-[#eff6ff] px-1.5 py-0.5 text-[10px] font-semibold text-[#1d4ed8] dark:border-[rgba(37,99,235,0.4)] dark:bg-[rgba(37,99,235,0.2)] dark:text-[#93c5fd]">
            Universal Account
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span>· 2FA:</span>
            <span
              data-testid="dashboard-mfa-status"
              className="rounded-[4px] border border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--qrew-text)]"
            >
              {initialUser.mfaEnabled ? 'Enabled' : 'Off'}
            </span>
          </span>
        </div>
      }
      headerActions={
        <Link
          href="/settings/security"
          data-testid="account-security-link"
          className="qrew-btn-secondary"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>Account &amp; Security</span>
        </Link>
      }
      navItems={navItems}
      onSignOut={handleSignOut}
      sidebarTopSlot={
        <div className="space-y-1.5 rounded-md border border-[var(--panel-accent-hover)] bg-[var(--panel-accent-light)] p-2.5">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--panel-accent)] uppercase">
            Platform Identity
          </div>
          <div className="truncate text-[13px] font-semibold text-[var(--qrew-text)]">
            {initialUser.name}
          </div>
          <div className="text-[11px] text-[var(--qrew-muted)]">
            Create organizations here, then open each dedicated tenant sub-platform.
          </div>
        </div>
      }
      sidebarFooterSlot={
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--panel-btn)] text-xs font-bold text-white">
            {getInitials(initialUser.name || initialUser.email)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-[var(--qrew-text)]">
              {initialUser.name}
            </div>
            <div data-testid="user-email" className="truncate text-[11px] text-[var(--qrew-muted)]">
              Signed in as <strong>{initialUser.email}</strong>
            </div>
          </div>
        </div>
      }
    >
      {errorMessage ? (
        <AlertBanner tone="error" message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      ) : null}

      {successMessage ? (
        <AlertBanner
          tone="success"
          testId="workspace-success"
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
        />
      ) : null}

      {activeTab === 'hub' ? (
        <>
          <section aria-label="Universal account summary" className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Organizations"
              value={tenants.length}
              caption="Tenants accessible from your universal ID"
              icon={<Building2 className="h-[18px] w-[18px]" aria-hidden="true" />}
              accent="panel"
            />
            <StatCard
              label="Owned Tenants"
              value={ownedTenantsCount}
              caption="Organizations where you hold owner control"
              icon={<ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />}
              accent="emerald"
            />
            <StatCard
              label="Active Sub-Platforms"
              value={activeTenantsCount}
              caption="Isolated tenant portals on /t/:slug"
              icon={<Globe2 className="h-[18px] w-[18px]" aria-hidden="true" />}
              accent="sky"
            />
          </section>

          <section
            className="grid gap-6 xl:grid-cols-12"
            data-testid="tenant-view-tenants"
            id="organizations"
          >
            {renderOrganizationsCard('xl:col-span-7')}

            <div className="qrew-card-surface flex flex-col xl:col-span-5">
              <div className="flex items-center gap-2 border-b border-[var(--qrew-border-subtle)] px-5 py-4">
                <Plus className="h-4 w-4 text-[var(--panel-accent)]" aria-hidden="true" />
                <h2 className="text-[15px] font-semibold text-[var(--qrew-text)]">Create tenant</h2>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-xs leading-relaxed text-[var(--qrew-muted)]">
                  Creating a tenant sets up an isolated workspace at{' '}
                  <code className="font-mono">/t/&lt;slug&gt;</code> with you as{' '}
                  <code className="font-mono">tenant_owner</code>. Invited team members get
                  tenant-local accounts scoped strictly inside that organization.
                </p>
                <form onSubmit={handleCreateTenant} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="tenant-name" className="qrew-label">
                      Tenant name
                    </label>
                    <input
                      id="tenant-name"
                      name="tenantName"
                      type="text"
                      required
                      minLength={2}
                      value={tenantName}
                      onChange={(e) => {
                        const next = e.target.value;
                        setTenantName(next);
                        if (!tenantSlugTouched) {
                          setTenantSlug(toSlugSuggestion(next));
                        }
                      }}
                      placeholder="Acme Global"
                      className="qrew-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="tenant-slug" className="qrew-label">
                      Tenant slug
                    </label>
                    <input
                      id="tenant-slug"
                      name="tenantSlug"
                      type="text"
                      required
                      minLength={2}
                      value={tenantSlug}
                      onChange={(e) => {
                        setTenantSlugTouched(true);
                        setTenantSlug(e.target.value);
                      }}
                      placeholder="acme-global"
                      className="qrew-input font-mono text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="qrew-btn-primary w-full"
                    disabled={submittingTenant}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{submittingTenant ? 'Creating tenant...' : 'Create tenant'}</span>
                  </button>
                </form>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section data-testid="tenant-view-tenants" id="organizations">
          {renderOrganizationsCard('')}
        </section>
      )}
    </AppShell>
  );
}
