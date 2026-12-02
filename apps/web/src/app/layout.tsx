import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeSyncEffect } from '@/components/theme-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Qrew — Multi-Tenant Access Control Platform',
  description:
    'Enterprise multi-tenant B2B office management and hierarchical access-control SaaS.',
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-[var(--panel-accent-light)] selection:text-[var(--qrew-text)]">
        <ThemeSyncEffect />
        {children}
      </body>
    </html>
  );
}
