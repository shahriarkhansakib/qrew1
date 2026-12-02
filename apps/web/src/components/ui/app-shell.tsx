'use client';

import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useState } from 'react';
import { ThemeToggleButton } from '@/components/theme-provider';
import { BrandMark } from './brand-mark';

export type WorkspaceIdentity = 'platform' | 'tenant' | 'office';

export interface AppShellNavItem {
  readonly key: string;
  readonly label: string;
  readonly href?: string;
  readonly onClick?: () => void;
  readonly icon: ReactNode;
  readonly active?: boolean;
  readonly testId?: string;
  readonly badge?: string;
  readonly dividerBefore?: boolean;
}

interface AppShellProps {
  readonly workspace?: WorkspaceIdentity;
  readonly scopeLabel: string;
  readonly brandName?: string;
  readonly brandMonogram?: string;
  readonly domainBadgeText?: string;
  readonly title: string;
  readonly subtitle?: ReactNode;
  readonly navItems: readonly AppShellNavItem[];
  readonly sidebarTopSlot?: ReactNode;
  readonly sidebarFooterSlot?: ReactNode;
  readonly topbarLeftActions?: ReactNode;
  readonly headerActions?: ReactNode;
  readonly onSignOut: () => void;
  readonly testId?: string;
  readonly children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'qrew_sidebar_collapsed';

export function AppShell({
  workspace = 'office',
  scopeLabel,
  brandName = 'Qrew',
  brandMonogram,
  domainBadgeText,
  title,
  subtitle,
  navItems,
  sidebarTopSlot,
  sidebarFooterSlot,
  topbarLeftActions,
  headerActions,
  onSignOut,
  testId,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true') {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage failures.
    }
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setCollapsed((prev) => {
          const next = !prev;
          try {
            window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
          } catch {
            // Ignore storage failures.
          }
          return next;
        });
      } else if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  }

  function renderNavList(isMobile: boolean) {
    const isCompact = !isMobile && collapsed;

    return (
      <nav
        aria-label="Primary navigation"
        className={
          isCompact
            ? 'flex flex-col items-center gap-1.5 px-2 py-4'
            : 'flex flex-col gap-1 px-3 py-4'
        }
      >
        {navItems.map((item) => {
          const baseClasses = isCompact
            ? 'group relative mx-auto flex h-11 w-11 items-center justify-center rounded-lg border transition-all'
            : 'group flex w-full items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left text-[13.5px] transition-all';

          const stateClasses = item.active
            ? 'border-[var(--panel-accent-hover)] border-l-[3.5px] border-l-[var(--panel-accent)] bg-[var(--panel-accent-light)] font-semibold text-[var(--panel-accent)] shadow-xs'
            : 'border-transparent font-medium text-[var(--qrew-muted)] hover:bg-[var(--panel-accent-light)] hover:text-[var(--qrew-text)]';

          const resolvedTestId = isMobile && item.testId ? `${item.testId}-mobile` : item.testId;
          const content = isCompact ? (
            <span
              className={
                item.active
                  ? 'text-[var(--panel-accent)]'
                  : 'group-hover:text-[var(--panel-accent)]'
              }
            >
              {item.icon}
            </span>
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={
                    item.active
                      ? 'shrink-0 text-[var(--panel-accent)]'
                      : 'shrink-0 text-[var(--qrew-muted)] group-hover:text-[var(--panel-accent)]'
                  }
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge ? (
                <span className="rounded-full border border-[var(--qrew-border)] bg-[var(--qrew-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--qrew-muted)]">
                  {item.badge}
                </span>
              ) : null}
            </>
          );

          const node = item.onClick ? (
            <button
              key={item.key}
              type="button"
              title={isCompact ? item.label : undefined}
              aria-label={item.label}
              aria-current={item.active ? 'page' : undefined}
              data-testid={resolvedTestId}
              className={`${baseClasses} ${stateClasses}`}
              onClick={() => {
                item.onClick?.();
                if (isMobile) setMobileOpen(false);
              }}
            >
              {content}
            </button>
          ) : item.href?.startsWith('#') ? (
            <a
              key={item.key}
              href={item.href}
              title={isCompact ? item.label : undefined}
              aria-label={item.label}
              aria-current={item.active ? 'page' : undefined}
              data-testid={resolvedTestId}
              className={`${baseClasses} ${stateClasses}`}
              onClick={() => {
                if (isMobile) setMobileOpen(false);
              }}
            >
              {content}
            </a>
          ) : (
            <Link
              key={item.key}
              href={item.href ?? '/'}
              title={isCompact ? item.label : undefined}
              aria-label={item.label}
              aria-current={item.active ? 'page' : undefined}
              data-testid={resolvedTestId}
              className={`${baseClasses} ${stateClasses}`}
              onClick={() => {
                if (isMobile) setMobileOpen(false);
              }}
            >
              {content}
            </Link>
          );

          return (
            <div key={item.key} className={isCompact ? 'flex w-full flex-col items-center' : ''}>
              {item.dividerBefore ? (
                <div
                  aria-hidden="true"
                  className={
                    isCompact
                      ? 'my-1.5 h-px w-6 bg-[var(--qrew-border)]'
                      : 'mx-1 my-1.5 h-px bg-[var(--qrew-border)]'
                  }
                />
              ) : null}
              {node}
            </div>
          );
        })}
      </nav>
    );
  }

  return (
    <div
      data-testid={testId}
      data-workspace={workspace}
      className="flex min-h-screen bg-[var(--qrew-bg)] text-[var(--qrew-text)]"
    >
      {/* Desktop Collapsible Sidebar (wiring.qrew shell) */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
          collapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        <div
          className={`flex h-[60px] shrink-0 items-center border-b border-[var(--qrew-border)] ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand sidebar (Ctrl+B)"
              aria-label="Expand sidebar"
              className="flex items-center justify-center rounded-md p-1 transition-colors hover:bg-[var(--panel-accent-light)]"
            >
              <BrandMark brandName={brandName} monogram={brandMonogram} compact />
            </button>
          ) : (
            <>
              <BrandMark brandName={brandName} subtitle={scopeLabel} monogram={brandMonogram} />
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Collapse sidebar (Ctrl+B)"
                aria-label="Collapse sidebar"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-transparent text-[var(--qrew-muted)] transition-colors hover:border-[var(--panel-accent-hover)] hover:bg-[var(--panel-accent-light)] hover:text-[var(--panel-accent)]"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {!collapsed && sidebarTopSlot ? (
          <div className="border-b border-[var(--qrew-border)] px-3 py-2.5">{sidebarTopSlot}</div>
        ) : null}

        <div className="flex-1 overflow-y-auto">{renderNavList(false)}</div>

        {!collapsed && sidebarFooterSlot ? (
          <div className="border-t border-[var(--qrew-border)] p-3">{sidebarFooterSlot}</div>
        ) : collapsed ? (
          <div className="flex justify-center border-t border-[var(--qrew-border)] py-3">
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand sidebar (Ctrl+B)"
              aria-label="Expand sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[var(--qrew-muted)] hover:bg-[var(--panel-accent-light)] hover:text-[var(--panel-accent)]"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-[#090d16]/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] text-[var(--qrew-text)] shadow-xl">
            <div className="flex h-[60px] items-center justify-between border-b border-[var(--qrew-border)] px-4">
              <BrandMark brandName={brandName} subtitle={scopeLabel} monogram={brandMonogram} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-md p-1.5 text-[var(--qrew-muted)] hover:bg-[var(--qrew-surface-hover)] hover:text-[var(--qrew-text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarTopSlot ? (
              <div className="border-b border-[var(--qrew-border)] px-3 py-2.5">
                {sidebarTopSlot}
              </div>
            ) : null}
            <div className="flex-1 overflow-y-auto">{renderNavList(true)}</div>
            {sidebarFooterSlot ? (
              <div className="border-t border-[var(--qrew-border)] p-3">{sidebarFooterSlot}</div>
            ) : null}
          </aside>
        </div>
      ) : null}

      {/* Main Wrapper & Sticky Topbar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--qrew-border)] bg-[var(--qrew-bg)]/90 backdrop-blur-md">
          <div className="mx-auto flex min-h-[60px] max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--qrew-border)] bg-[var(--qrew-surface)] text-[var(--qrew-text)] hover:bg-[var(--qrew-surface-muted)] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              {topbarLeftActions}
            </div>

            {domainBadgeText ? (
              <div className="hidden min-w-0 flex-1 items-center justify-center overflow-hidden lg:flex">
                <div className="qrew-domain-badge max-w-full">
                  <span className="qrew-domain-dot" aria-hidden="true" />
                  <span className="truncate">url: {domainBadgeText}</span>
                </div>
              </div>
            ) : null}

            <div className="flex shrink-0 items-center justify-end gap-2">
              {headerActions}
              <ThemeToggleButton variant="topbar" />
              <button type="button" className="qrew-btn-secondary" onClick={onSignOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-[-0.5px] text-[var(--qrew-text)]">
              {title}
            </h1>
            {subtitle ? (
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--qrew-muted)]">
                {subtitle}
              </div>
            ) : null}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
