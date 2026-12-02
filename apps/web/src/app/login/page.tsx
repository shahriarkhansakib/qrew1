import { Suspense } from 'react';
import { LoginForm } from './login-form';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const showDemoCredentials =
    process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true';

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--qrew-bg)] p-6 text-sm text-[var(--qrew-muted)]">
          Loading sign-in...
        </div>
      }
    >
      <LoginForm showDemoCredentials={showDemoCredentials} />
    </Suspense>
  );
}
