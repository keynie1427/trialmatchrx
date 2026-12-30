'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Target,
  Bell,
  Shield,
  ArrowRight,
  MapPin,
  Users,
  CheckCircle2,
  Database,
  Stethoscope,
  Lock,
  HeartHandshake,
  FileText,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SearchForm from '@/components/SearchForm';
import { useT, type TranslationKey } from '@/lib/i18n';
import { CANCER_TYPE_PAGES } from '@/lib/cancerTypes';

const features: { icon: any; title: TranslationKey; desc: TranslationKey }[] = [
  { icon: FileText, title: 'f1.title', desc: 'f1.desc' },
  { icon: Target, title: 'f2.title', desc: 'f2.desc' },
  { icon: MapPin, title: 'f3.title', desc: 'f3.desc' },
  { icon: Bell, title: 'f4.title', desc: 'f4.desc' },
];

const steps: { title: TranslationKey; desc: TranslationKey }[] = [
  { title: 'how.s1.title', desc: 'how.s1.desc' },
  { title: 'how.s2.title', desc: 'how.s2.desc' },
  { title: 'how.s3.title', desc: 'how.s3.desc' },
];

interface LiveStats {
  recruitingWorld: number | null;
  recruitingUS: number | null;
  newLast30Days: number | null;
  cancerTypes: number;
  asOf: string;
}

function fmt(n: number | null | undefined) {
  return typeof n === 'number' ? n.toLocaleString() : '—';
}

export default function HomePage() {
  const { t, lang } = useT();
  const [stats, setStats] = useState<LiveStats | null>(null);

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setStats(d))
      .catch(() => {});
  }, []);

  const statItems: { value: string; label: TranslationKey }[] = [
    { value: fmt(stats?.recruitingWorld), label: 'stats.recruitingWorld' },
    { value: fmt(stats?.recruitingUS), label: 'stats.recruitingUS' },
    { value: fmt(stats?.newLast30Days), label: 'stats.new30' },
    { value: stats ? String(stats.cancerTypes) : '—', label: 'stats.cancerTypes' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero: deep teal, so the white search box is the clearest thing on the page */}
        <section className="bg-primary-950 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 lg:py-12">
            <div className="grid md:grid-cols-[1fr_1.15fr] lg:grid-cols-[1fr_1.05fr] gap-5 md:gap-8 lg:gap-14 items-start">
              <motion.div className="md:pt-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <p className="hidden md:block text-sm font-medium text-primary-300 mb-3">{t('hero.badge')}</p>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-6xl font-bold leading-[1.05] mb-3">
                  {t('hero.title1')} <span className="text-primary-300">{t('hero.title2')}</span>
                </h1>

                <p className="lg:text-lg text-primary-50/90 max-w-lg">{t('hero.subtitle')}</p>

                <ul className="hidden md:block mt-6 space-y-2 text-primary-50/90">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-primary-300 flex-shrink-0" />
                    {t('hero.free')}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Shield className="w-5 h-5 text-primary-300 flex-shrink-0" />
                    <Link href="/legal/hipaa" className="underline decoration-primary-300/50 underline-offset-4 hover:decoration-primary-300">
                      {t('hero.privacy')}
                    </Link>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <HeartHandshake className="w-5 h-5 text-primary-300 flex-shrink-0" />
                    {t('hero.caregiver')}
                  </li>
                </ul>

                <Link
                  href="#how-it-works"
                  className="hidden lg:inline-flex items-center gap-2 mt-7 font-medium text-primary-300 hover:text-white transition-colors"
                >
                  {t('hero.learn')}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="card p-5 lg:p-7 shadow-2xl text-surface-900 dark:text-surface-50"
              >
                <h2 className="font-display text-xl font-semibold mb-4">{t('hero.startSearch')}</h2>
                <SearchForm compact />
              </motion.div>
            </div>
          </div>

          {/* Live counts */}
          <div className="border-t border-white/15">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5">
                {statItems.map((stat) => (
                  <div key={stat.label} className="flex flex-col-reverse justify-end">
                    <dt className="text-sm text-primary-50/80">{t(stat.label)}</dt>
                    <dd className="font-display text-2xl sm:text-3xl font-bold text-primary-300 tabular-nums">{stat.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-primary-50/70">
                {t('stats.source')}
                {stats?.asOf && (
                  <>
                    {' · '}
                    {t('stats.updated')}{' '}
                    {new Date(stats.asOf).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </>
                )}
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="scroll-mt-16 py-10 lg:py-14 bg-white dark:bg-surface-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold mb-6 lg:mb-8">{t('how.title')}</h2>
            <ol className="grid md:grid-cols-3 gap-6 lg:gap-10">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex-shrink-0 w-10 h-10 rounded-full bg-primary-700 text-white font-display font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-display font-semibold text-lg leading-10">{t(step.title)}</h3>
                    <p className="text-surface-700 dark:text-surface-300">{t(step.desc)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section className="py-10 lg:py-14 bg-[#e3f1ee] dark:bg-surface-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold mb-6 lg:mb-8">{t('features.title')}</h2>
            <div className="card grid sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden bg-surface-300 dark:bg-surface-700">
              {features.map((feature) => (
                <div key={feature.title} className="bg-white dark:bg-surface-900 p-5 lg:p-6">
                  <h3 className="font-display font-semibold text-lg mb-1.5 flex items-center gap-2.5">
                    <feature.icon className="w-5 h-5 text-primary-700 dark:text-primary-400 flex-shrink-0" />
                    {t(feature.title)}
                  </h3>
                  <p className="text-surface-700 dark:text-surface-300 text-sm">{t(feature.desc)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Browse by cancer type */}
        <section className="py-10 lg:py-14 bg-white dark:bg-surface-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold mb-5">{t('nav.cancerTypes')}</h2>
            <div className="flex flex-wrap gap-2">
              {CANCER_TYPE_PAGES.map((c) => (
                <Link
                  key={c.slug}
                  href={`/trials/${c.slug}`}
                  data-umami-event="home_cancer_type_click"
                  data-umami-event-cancer={c.slug}
                  className="choice px-3.5 py-2 rounded-full text-sm font-medium"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Trust */}
        <section className="py-10 lg:py-12 bg-[#e3f1ee] dark:bg-surface-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold mb-5">{t('trust.title')}</h2>
            <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-4 text-surface-800 dark:text-surface-200">
              <li className="flex gap-3">
                <Database className="w-5 h-5 text-primary-700 dark:text-primary-400 flex-shrink-0 mt-0.5" />
                <span>{t('trust.source')}</span>
              </li>
              <li className="flex gap-3">
                <Stethoscope className="w-5 h-5 text-primary-700 dark:text-primary-400 flex-shrink-0 mt-0.5" />
                <Link href="/legal/disclaimer" className="underline decoration-primary-700/40 underline-offset-4 hover:decoration-primary-700">
                  {t('trust.doctor')}
                </Link>
              </li>
              <li className="flex gap-3">
                <Lock className="w-5 h-5 text-primary-700 dark:text-primary-400 flex-shrink-0 mt-0.5" />
                <Link href="/legal/hipaa" className="underline decoration-primary-700/40 underline-offset-4 hover:decoration-primary-700">
                  {t('trust.privacy')}
                </Link>
              </li>
              <li className="flex gap-3">
                <Users className="w-5 h-5 text-primary-700 dark:text-primary-400 flex-shrink-0 mt-0.5" />
                <Link href="/about" className="underline decoration-primary-700/40 underline-offset-4 hover:decoration-primary-700">
                  {t('trust.team')}
                </Link>
              </li>
            </ul>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-primary-800 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold mb-1">{t('cta.title')}</h2>
              <p className="text-primary-50/90 max-w-2xl">{t('cta.desc')}</p>
            </div>
            <Link
              href="/search"
              data-umami-event="home_cta_search"
              data-umami-event-position="bottom"
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-white text-primary-800 font-semibold text-lg hover:bg-primary-50 transition-colors flex-shrink-0"
            >
              {t('cta.button')}
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
