import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { QrewThemeProvider } from '@/components/theme-provider';
import { QREW_THEME_CONFIG } from '@/lib/theme-config';
import { getBlockingThemeInitScript } from '@/theme';
import './globals.css';

export const metadata: Metadata = {
  title: 'Qrew — Multi-Tenant Access Control Platform',
  description:
    'Enterprise multi-tenant B2B office management and hierarchical access-control SaaS.',
};

const BLOCKING_THEME_SCRIPT = getBlockingThemeInitScript(QREW_THEME_CONFIG);

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#F8FAFC" />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Required synchronous pre-paint theme initialization */}
        <script dangerouslySetInnerHTML={{ __html: BLOCKING_THEME_SCRIPT }} />
      </head>
      <body
        className="min-h-screen antialiased selection:bg-[var(--accent-subtle)] selection:text-[var(--text-primary)]"
        suppressHydrationWarning
      >
        <QrewThemeProvider>{children}</QrewThemeProvider>
      </body>
    </html>
  );
}
