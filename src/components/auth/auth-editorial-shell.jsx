'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { CAMPUS_CONTACT } from '@/lib/constants';
import { cn } from '@/lib/utils';

export const AUTH_EDITORIAL_CSS = `
.auth-ttl-scope {
  --auth-page: hsl(210 33% 98%);
  --auth-paper: hsl(0 0% 100%);
  --auth-sunken: hsl(210 36% 96%);
  --auth-lilac: hsl(212 36% 93%);
  --auth-lilac-ink: hsl(215 35% 16%);
  --auth-rule: hsl(214 24% 88%);
  --auth-ink: hsl(215 32% 12%);
  --auth-body: hsl(215 20% 28%);
  --auth-muted: hsl(215 16% 38%);
  --auth-accent: hsl(213 45% 22%);
  --auth-accent-hover: hsl(213 48% 17%);
  --auth-accent-ink: hsl(0 0% 100%);
  --auth-link: hsl(213 65% 34%);
  --auth-good: hsl(158 52% 28%);
  --auth-good-soft: hsl(158 45% 93%);
  --auth-danger: hsl(4 68% 38%);
  --auth-deep: hsl(215 38% 14%);
  --auth-deep-card: hsl(215 35% 18%);
  --auth-deep-rule: hsl(214 28% 25%);
  --auth-deep-ink: hsl(210 40% 98%);
  --auth-deep-muted: hsl(214 24% 78%);
  --auth-sky-bright: hsl(204 82% 74%);
  --auth-sky-soft: hsl(204 82% 74% / 0.14);
  --auth-pulse: hsl(152 55% 52%);
  --surface-page: var(--auth-page);
  --surface-raised: var(--auth-paper);
  --surface-sunken: var(--auth-sunken);
  --line: var(--auth-rule);
  --text-strong: var(--auth-ink);
  --text-body: var(--auth-body);
  --text-muted: var(--auth-muted);
  background-color: var(--auth-page);
  color: var(--auth-ink);
}

.dark .auth-ttl-scope {
  --auth-page: hsl(216 26% 9%);
  --auth-paper: hsl(216 24% 13%);
  --auth-sunken: hsl(215 22% 17%);
  --auth-lilac: hsl(214 26% 20%);
  --auth-lilac-ink: hsl(210 35% 92%);
  --auth-rule: hsl(214 18% 24%);
  --auth-ink: hsl(210 33% 95%);
  --auth-body: hsl(214 18% 78%);
  --auth-muted: hsl(214 15% 66%);
  --auth-accent: hsl(204 80% 74%);
  --auth-accent-hover: hsl(204 85% 80%);
  --auth-accent-ink: hsl(216 38% 10%);
  --auth-link: hsl(204 82% 74%);
  --auth-good: hsl(152 50% 64%);
  --auth-good-soft: hsl(158 35% 18%);
  --auth-danger: hsl(5 72% 68%);
  --auth-deep: hsl(216 32% 11%);
  --auth-deep-card: hsl(216 28% 15%);
  --auth-deep-rule: hsl(214 22% 23%);
  --auth-deep-ink: hsl(210 40% 98%);
  --auth-deep-muted: hsl(214 20% 76%);
  --auth-sky-bright: hsl(204 82% 74%);
  --auth-sky-soft: hsl(204 82% 74% / 0.14);
  --auth-pulse: hsl(152 55% 58%);
  --surface-page: var(--auth-page);
  --surface-raised: var(--auth-paper);
  --surface-sunken: var(--auth-sunken);
  --line: var(--auth-rule);
  --text-strong: var(--auth-ink);
  --text-body: var(--auth-body);
  --text-muted: var(--auth-muted);
}

.auth-ttl-grid {
  background-image:
    linear-gradient(var(--auth-rule) 1px, transparent 1px),
    linear-gradient(90deg, var(--auth-rule) 1px, transparent 1px);
  background-size: 64px 64px;
  background-position: center -1px;
  -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 0%, rgb(0 0 0) 20%, transparent 75%);
  mask-image: radial-gradient(ellipse 70% 60% at 50% 0%, rgb(0 0 0) 20%, transparent 75%);
}
`;

export const authInputClass =
  'h-11 rounded-lg border border-[var(--auth-rule)] bg-[var(--auth-sunken)] px-3.5 text-sm text-[var(--auth-ink)] placeholder:text-[var(--auth-muted)] transition-colors focus-visible:border-[var(--auth-link)] focus-visible:bg-[var(--auth-paper)] focus-visible:ring-1 focus-visible:ring-[var(--auth-link)]';

export const authInputErrorClass =
  'border-[var(--auth-danger)] focus-visible:border-[var(--auth-danger)] focus-visible:ring-[var(--auth-danger)]';

export const authPrimaryPillButtonClass =
  'h-11 w-full rounded-full bg-[var(--auth-accent)] px-6 text-sm font-semibold text-[var(--auth-accent-ink)] shadow-none transition-colors hover:bg-[var(--auth-accent-hover)] disabled:opacity-55';

export function AuthEditorialShell({
  backHref = '/',
  backLabel = 'Kembali ke Beranda',
  eyebrow = 'Portal Akademik D4 Teknik Informatika ULBI',
  showcaseTitleLead = 'Satu alur terukur untuk',
  showcaseTitleHighlight = 'proposal, 8 sesi bimbingan, sidang, & revisi.',
  showcaseDescription = 'Seluruh proses administrasi proyek dan internship mahasiswa, dosen pembimbing, koordinator, serta penguji terhubung dalam satu sistem resmi program studi.',
  showcaseItems = [],
  formMaxWidthClass = 'max-w-[430px]',
  gridColsClass = 'lg:grid-cols-[1.08fr_430px]',
  hideShowcase = false,
  children,
}) {
  return (
    <div className="auth-ttl-scope relative flex min-h-screen min-h-[100svh] flex-col overflow-x-clip">
      <style>{AUTH_EDITORIAL_CSS}</style>
      <span
        aria-hidden="true"
        className="auth-ttl-grid pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-45"
      />

      {/* Editorial Top Bar — Matches Landing Page TtlNav */}
      <header className="sticky top-0 z-30 border-b border-[var(--auth-rule)] bg-[var(--auth-page)]/95">
        <div className="mx-auto flex h-[60px] w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-[68px] sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--auth-link)]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--auth-rule)] bg-[var(--auth-paper)]">
              <Image
                src="/D4TI.png"
                alt="Logo D4 Teknik Informatika ULBI"
                width={24}
                height={24}
                className="h-6 w-6 object-contain"
                priority
              />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-bold leading-tight tracking-tight text-[var(--auth-ink)] sm:text-base">
                Kavana
              </span>
              <span className="block truncate text-[10.5px] font-medium text-[var(--auth-muted)] sm:text-[11px]">
                Sistem Bimbingan Online
              </span>
            </span>
          </Link>

          <Link
            href={backHref}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[var(--auth-rule)] bg-[var(--auth-paper)] px-3.5 text-xs font-semibold text-[var(--auth-ink)] transition-colors hover:bg-[var(--auth-lilac)] sm:px-4 sm:text-[13px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex flex-1 items-center py-6 sm:py-10 lg:py-12">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          {hideShowcase ? (
            <div className={cn('mx-auto w-full', formMaxWidthClass)}>{children}</div>
          ) : (
            <div
              className={cn(
                'mx-auto grid w-full max-w-[1080px] items-start gap-8 lg:items-center lg:gap-12',
                gridColsClass
              )}
            >
              {/* Left Editorial Showcase Panel (ULBI Deep Navy — Matches #luaran & Dial on Landing Page) */}
              <section
                aria-label="Informasi Portal Akademik Kavana"
                className="hidden rounded-xl border border-[var(--auth-deep-rule)] bg-[var(--auth-deep)] p-8 text-[var(--auth-deep-ink)] lg:flex lg:flex-col lg:justify-between xl:p-10"
              >
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[var(--auth-deep-rule)] bg-[var(--auth-deep-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--auth-deep-ink)]">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-[var(--auth-pulse)]"
                    />
                    <span>{eyebrow}</span>
                  </div>

                  <h2 className="mt-6 text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-[var(--auth-deep-ink)] xl:text-[36px]">
                    {showcaseTitleLead}{' '}
                    <span className="text-[var(--auth-sky-bright)]">{showcaseTitleHighlight}</span>
                  </h2>

                  <p className="mt-4 max-w-[50ch] text-sm leading-relaxed text-[var(--auth-deep-muted)]">
                    {showcaseDescription}
                  </p>

                  {/* Mini Academic Stage Strip (8 Tahap & 8 Sesi QR) */}
                  <div className="mt-7 grid grid-cols-3 gap-2.5 rounded-xl border border-[var(--auth-deep-rule)] bg-[var(--auth-deep-card)] p-3.5">
                    <div>
                      <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[var(--auth-deep-muted)]">
                        Alur Kurikulum
                      </span>
                      <strong className="mt-0.5 block font-mono text-lg font-semibold tabular-nums text-[var(--auth-deep-ink)]">
                        8 Tahap
                      </strong>
                    </div>
                    <div className="border-l border-[var(--auth-deep-rule)] pl-3">
                      <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[var(--auth-deep-muted)]">
                        Syarat Sidang
                      </span>
                      <strong className="mt-0.5 block font-mono text-lg font-semibold tabular-nums text-[var(--auth-sky-bright)]">
                        8 Sesi ACC
                      </strong>
                    </div>
                    <div className="border-l border-[var(--auth-deep-rule)] pl-3">
                      <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[var(--auth-deep-muted)]">
                        Jalur Studi
                      </span>
                      <strong className="mt-0.5 block font-mono text-lg font-semibold tabular-nums text-[var(--auth-deep-ink)]">
                        5 Track
                      </strong>
                    </div>
                  </div>

                  {showcaseItems.length > 0 && (
                    <ul className="mt-6 space-y-2.5">
                      {showcaseItems.map((item) => (
                        <li
                          key={typeof item === 'string' ? item : item.title}
                          className="flex items-start gap-3 rounded-lg border border-[var(--auth-deep-rule)] bg-[var(--auth-deep-card)] p-3.5"
                        >
                          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--auth-sky-soft)] text-[var(--auth-sky-bright)]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </span>
                          {typeof item === 'string' ? (
                            <span className="text-xs leading-relaxed text-[var(--auth-deep-muted)]">
                              {item}
                            </span>
                          ) : (
                            <div className="min-w-0">
                              <span className="block text-xs font-semibold text-[var(--auth-deep-ink)]">
                                {item.title}
                              </span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-[var(--auth-deep-muted)]">
                                {item.description}
                              </span>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--auth-deep-rule)] pt-4 text-[11.5px] text-[var(--auth-deep-muted)]">
                  <span>Program Studi D4 Teknik Informatika ULBI</span>
                  <span>{CAMPUS_CONTACT.email}</span>
                </div>
              </section>

              {/* Right Form Column */}
              <div className={cn('mx-auto w-full', formMaxWidthClass)}>{children}</div>
            </div>
          )}
        </div>
      </main>

      {/* Compact Mobile-First Footer */}
      <footer className="relative z-10 border-t border-[var(--auth-rule)] py-4">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center justify-between gap-1.5 px-4 text-center text-[11.5px] text-[var(--auth-muted)] sm:flex-row sm:px-6 sm:text-left">
          <span>&copy; {new Date().getFullYear()} Kavana — Program Studi D4 Teknik Informatika ULBI</span>
          <span>Bandung · Waktu Indonesia Barat (WIB)</span>
        </div>
      </footer>
    </div>
  );
}
