import Link from 'next/link';
import type { Metadata } from 'next';
import { Lock } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Access needed | TrialMatchRX',
  robots: { index: false },
};

export default function AccessDeniedPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="card p-8 max-w-md w-full text-center">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
            <Lock className="w-6 h-6 text-primary-600 dark:text-primary-400" />
          </div>
          <h1 className="font-display text-2xl font-bold mb-3">Trial Matcher is invitation-only</h1>
          <p className="text-surface-600 dark:text-surface-400 mb-6">
            This tool is for research teams, and the account you signed in with isn’t on the access list.
            If you’re looking for trials for yourself or someone you care for, use the public search. No account needed.
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/search" className="btn-primary justify-center">Search trials</Link>
            <Link href="/for-research-sites" className="btn-secondary justify-center">Request access for a research site</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
