import { redirect } from 'next/navigation';
import { getServerAccessContext } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function AuthLandingPage() {
  const access = await getServerAccessContext();
  if (!access) {
    redirect('/login');
  }

  redirect(access.defaultRedirectPath);
}
